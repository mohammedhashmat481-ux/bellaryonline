import { Router } from 'express';
import { BookingStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { asyncHandler, HttpError, paramStr } from '../../lib/http';
import { toNumber } from '../../lib/serialize';
import { defaultNotificationProvider } from '../../providers/freeDefaults';

export const bookingsRouter = Router();

const FIXED_SLOTS = [
  { start: '09:30', end: '11:00', label: '09:30 AM – 11:00 AM' },
  { start: '11:30', end: '13:00', label: '11:30 AM – 01:00 PM' },
  { start: '14:30', end: '16:00', label: '02:30 PM – 04:00 PM' },
  { start: '16:30', end: '18:00', label: '04:30 PM – 06:00 PM' },
];

function parseSlotBounds(dateIso: string, slotStart: string): { start: Date; end: Date } {
  const slot = FIXED_SLOTS.find((s) => s.start === slotStart || s.label === slotStart);
  if (!slot) {
    throw new HttpError(400, 'INVALID_SLOT', 'Selected time slot is invalid.');
  }
  const start = new Date(`${dateIso}T${slot.start}:00.000Z`);
  const end = new Date(`${dateIso}T${slot.end}:00.000Z`);
  if (Number.isNaN(start.getTime())) {
    throw new HttpError(400, 'INVALID_DATE', 'Provide a valid YYYY-MM-DD date.');
  }
  return { start, end };
}

bookingsRouter.get(
  '/bookings/slots',
  asyncHandler(async (req, res) => {
    const serviceId = String(req.query.serviceId || 'ac-service');
    const date = String(req.query.date || new Date().toISOString().slice(0, 10));
    const parsedDate = new Date(`${date}T00:00:00.000Z`);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new HttpError(400, 'INVALID_DATE', 'Provide a valid YYYY-MM-DD date.');
    }

    if (parsedDate.getUTCDay() === 0) {
      res.json({ serviceId, date, closed: true, slots: [] });
      return;
    }

    const service = await prisma.bookableService.findFirst({
      where: {
        isActive: true,
        OR: [{ id: serviceId }, { slug: serviceId }],
      },
    });
    const maxCap = service?.dailyCapacityPerSlot ?? 2;

    const dayStart = new Date(`${date}T00:00:00.000Z`);
    const dayEnd = new Date(`${date}T23:59:59.999Z`);

    const existing = await prisma.booking.findMany({
      where: {
        slotStart: { gte: dayStart, lte: dayEnd },
        status: { not: BookingStatus.CANCELLED },
        ...(service ? { serviceId: service.id } : {}),
      },
      select: { slotStart: true },
    });

    const slots = FIXED_SLOTS.map((s) => {
      const slotDate = new Date(`${date}T${s.start}:00.000Z`).getTime();
      const taken = existing.filter((b) => b.slotStart.getTime() === slotDate).length;
      return {
        start: s.start,
        end: s.end,
        label: s.label,
        capacityLeft: Math.max(0, maxCap - taken),
      };
    });

    res.json({ serviceId, date, closed: false, slots });
  })
);

const createBookingSchema = z.object({
  serviceId: z.string().min(1),
  serviceName: z.string().min(2).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format'),
  slotStart: z.string().min(4),
  customerName: z.string().min(2),
  phone: z.string().regex(/^\d{10}$/, 'Enter a valid 10-digit mobile number'),
  address: z.string().min(5),
  notes: z.string().optional(),
});

bookingsRouter.post(
  '/bookings',
  asyncHandler(async (req, res) => {
    const data = createBookingSchema.parse(req.body);
    const { start, end } = parseSlotBounds(data.date, data.slotStart);
    if (start.getUTCDay() === 0) {
      throw new HttpError(400, 'CLOSED_DAY', 'Sundays are closed for technician visits.');
    }

    const booking = await prisma.$transaction(async (tx) => {
      const service = await tx.bookableService.findFirst({
        where: {
          isActive: true,
          OR: [{ id: data.serviceId }, { slug: data.serviceId }],
        },
      });
      const capacity = service?.dailyCapacityPerSlot ?? 2;

      const count = await tx.booking.count({
        where: {
          slotStart: start,
          status: { not: BookingStatus.CANCELLED },
          ...(service ? { serviceId: service.id } : {}),
        },
      });

      if (count >= capacity) {
        throw new HttpError(
          409,
          'SLOT_FULL',
          'This time slot is now fully booked. Please pick another slot.'
        );
      }

      const referenceNo = `BK-${Math.floor(100000 + Math.random() * 900000)}`;
      return tx.booking.create({
        data: {
          referenceNo,
          serviceId: service?.id ?? data.serviceId,
          serviceName: service?.name ?? data.serviceName ?? 'Home Service',
          priceInr: service ? toNumber(service.priceInr) : null,
          customerName: data.customerName.trim(),
          phone: data.phone.trim(),
          address: data.address.trim(),
          notes: data.notes?.trim() || null,
          slotStart: start,
          slotEnd: end,
          status: BookingStatus.CONFIRMED,
        },
      });
    });

    await defaultNotificationProvider.send({
      channel: 'SMS',
      to: data.phone,
      templateKey: 'BOOKING_CONFIRMED',
      variables: {
        referenceNo: booking.referenceNo,
        serviceName: booking.serviceName,
        date: data.date,
        slotStart: data.slotStart,
      },
    });

    res.status(201).json({
      referenceNo: booking.referenceNo,
      status: booking.status,
      serviceId: booking.serviceId,
      serviceName: booking.serviceName,
      priceInr: booking.priceInr ? toNumber(booking.priceInr) : null,
      date: data.date,
      slotStart: data.slotStart,
      customerName: booking.customerName,
      phone: booking.phone,
      address: booking.address,
    });
  })
);

const patchBookingSchema = z.object({
  phone: z.string().regex(/^\d{10}$/),
  action: z.enum(['cancel', 'reschedule']),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  slotStart: z.string().min(4).optional(),
});

bookingsRouter.patch(
  '/bookings/:referenceNo',
  asyncHandler(async (req, res) => {
    const body = patchBookingSchema.parse(req.body);
    const existing = await prisma.booking.findUnique({
      where: { referenceNo: paramStr(req.params.referenceNo) },
    });

    if (!existing || existing.phone !== body.phone) {
      throw new HttpError(404, 'BOOKING_NOT_FOUND', 'Booking not found for this reference and mobile number.');
    }

    if (body.action === 'cancel') {
      const updated = await prisma.booking.update({
        where: { id: existing.id },
        data: { status: BookingStatus.CANCELLED },
      });
      res.json({ referenceNo: updated.referenceNo, status: updated.status });
      return;
    }

    if (!body.date || !body.slotStart) {
      throw new HttpError(400, 'MISSING_SLOT', 'Provide a new date and time slot to reschedule.');
    }

    const { start, end } = parseSlotBounds(body.date, body.slotStart);
    if (start.getUTCDay() === 0) {
      throw new HttpError(400, 'CLOSED_DAY', 'Sundays are closed for technician visits.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const service = existing.serviceId
        ? await tx.bookableService.findUnique({ where: { id: existing.serviceId } })
        : null;
      const cap = service?.dailyCapacityPerSlot ?? 2;

      const taken = await tx.booking.count({
        where: {
          id: { not: existing.id },
          slotStart: start,
          status: { not: BookingStatus.CANCELLED },
          ...(existing.serviceId ? { serviceId: existing.serviceId } : {}),
        },
      });
      if (taken >= cap) {
        throw new HttpError(409, 'SLOT_FULL', 'Selected reschedule slot is full.');
      }

      return tx.booking.update({
        where: { id: existing.id },
        data: {
          slotStart: start,
          slotEnd: end,
          status: BookingStatus.RESCHEDULED,
        },
      });
    });

    res.json({
      referenceNo: updated.referenceNo,
      status: updated.status,
      date: body.date,
      slotStart: body.slotStart,
    });
  })
);
