import { Router } from 'express';
import { z } from 'zod';
import { defaultBookingProvider, defaultNotificationProvider } from '../../providers/freeDefaults';

export const bookingsRouter = Router();

bookingsRouter.get('/bookings/slots', async (req, res) => {
  const serviceId = String(req.query.serviceId || 'ac-service');
  const date = String(req.query.date || new Date().toISOString().slice(0, 10));
  const slots = await defaultBookingProvider.getAvailableSlots(serviceId, date);
  res.json({ serviceId, date, slots });
});

const createBookingSchema = z.object({
  serviceId: z.string().min(1),
  serviceName: z.string().min(2),
  date: z.string().min(10),
  slotStart: z.string().min(4),
  customerName: z.string().min(2),
  phone: z.string().regex(/^\d{10}$/),
  address: z.string().min(5),
});

bookingsRouter.post('/bookings', async (req, res) => {
  const parsed = createBookingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', issues: parsed.error.issues });
    return;
  }

  const referenceNo = `BK-${Math.floor(100000 + Math.random() * 900000)}`;
  await defaultNotificationProvider.send({
    channel: 'SMS',
    to: parsed.data.phone,
    templateKey: 'BOOKING_CONFIRMED',
    variables: {
      referenceNo,
      serviceName: parsed.data.serviceName,
      date: parsed.data.date,
      slotStart: parsed.data.slotStart,
    },
  });

  res.status(201).json({
    referenceNo,
    status: 'CONFIRMED',
    ...parsed.data,
  });
});
