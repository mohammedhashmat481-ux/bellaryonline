import { Router } from 'express';
import { BookingStatus, Prisma, ReturnStatus, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { asyncHandler, HttpError, paramStr } from '../../lib/http';
import { requireRole } from '../../lib/auth';
import { serializeDecimals } from '../../lib/serialize';
import { getSettings, updateSettings } from '../settings/settings.service';
import { logAudit } from './audit';

export const adminOpsRouter = Router();

/* ---------------- BOOKINGS ---------------- */
adminOpsRouter.get(
  '/bookings',
  asyncHandler(async (req, res) => {
    const status = typeof req.query.status === 'string' ? req.query.status : 'ALL';
    const date = typeof req.query.date === 'string' ? req.query.date : '';
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));

    const where: Prisma.BookingWhereInput = {
      ...(status !== 'ALL' && Object.values(BookingStatus).includes(status as BookingStatus)
        ? { status: status as BookingStatus }
        : {}),
      ...(date
        ? {
            slotStart: {
              gte: new Date(`${date}T00:00:00.000Z`),
              lte: new Date(`${date}T23:59:59.999Z`),
            },
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.booking.count({ where }),
      prisma.booking.findMany({
        where,
        orderBy: { slotStart: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    res.json({
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      items: serializeDecimals(items),
    });
  })
);

adminOpsRouter.patch(
  '/bookings/:id',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        status: z.nativeEnum(BookingStatus).optional(),
        adminNote: z.string().nullable().optional(),
        slotStart: z.string().optional(),
        slotEnd: z.string().optional(),
      })
      .parse(req.body);

    const updated = await prisma.booking.update({
      where: { id: paramStr(req.params.id) },
      data: {
        ...(body.status !== undefined ? { status: body.status } : {}),
        ...(body.adminNote !== undefined ? { adminNote: body.adminNote } : {}),
        ...(body.slotStart ? { slotStart: new Date(body.slotStart) } : {}),
        ...(body.slotEnd ? { slotEnd: new Date(body.slotEnd) } : {}),
      },
    });
    await logAudit(prisma, req, 'BOOKING_UPDATED', 'Booking', updated.id, body);
    res.json({ booking: serializeDecimals(updated) });
  })
);

/* ---------------- BOOKABLE SERVICES ---------------- */
const serviceSchema = z.object({
  slug: z.string().min(2).optional(),
  name: z.string().min(2),
  description: z.string().nullable().optional(),
  priceInr: z.number().nonnegative(),
  durationMins: z.number().int().positive().default(60),
  dailyCapacityPerSlot: z.number().int().positive().default(2),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

adminOpsRouter.get(
  '/services',
  asyncHandler(async (_req, res) => {
    const services = await prisma.bookableService.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    res.json({ services: serializeDecimals(services) });
  })
);

adminOpsRouter.post(
  '/services',
  asyncHandler(async (req, res) => {
    const data = serviceSchema.parse(req.body);
    const slug =
      data.slug?.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-') ||
      data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const created = await prisma.bookableService.create({
      data: {
        slug,
        name: data.name.trim(),
        description: data.description?.trim() || null,
        priceInr: data.priceInr,
        durationMins: data.durationMins,
        dailyCapacityPerSlot: data.dailyCapacityPerSlot,
        isActive: data.isActive,
        sortOrder: data.sortOrder,
      },
    });
    await logAudit(prisma, req, 'SERVICE_CREATED', 'BookableService', created.id);
    res.status(201).json({ service: serializeDecimals(created) });
  })
);

adminOpsRouter.put(
  '/services/:id',
  asyncHandler(async (req, res) => {
    const data = serviceSchema.parse(req.body);
    const updated = await prisma.bookableService.update({
      where: { id: paramStr(req.params.id) },
      data: {
        ...(data.slug ? { slug: data.slug.trim() } : {}),
        name: data.name.trim(),
        description: data.description?.trim() || null,
        priceInr: data.priceInr,
        durationMins: data.durationMins,
        dailyCapacityPerSlot: data.dailyCapacityPerSlot,
        isActive: data.isActive,
        sortOrder: data.sortOrder,
      },
    });
    await logAudit(prisma, req, 'SERVICE_UPDATED', 'BookableService', updated.id);
    res.json({ service: serializeDecimals(updated) });
  })
);

adminOpsRouter.delete(
  '/services/:id',
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const id = paramStr(req.params.id);
    await prisma.bookableService.delete({ where: { id } });
    await logAudit(prisma, req, 'SERVICE_DELETED', 'BookableService', id);
    res.json({ deleted: true });
  })
);

/* ---------------- RETURNS ---------------- */
adminOpsRouter.get(
  '/returns',
  asyncHandler(async (req, res) => {
    const status = typeof req.query.status === 'string' ? req.query.status : 'ALL';
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));

    const where: Prisma.ReturnRequestWhereInput =
      status !== 'ALL' && Object.values(ReturnStatus).includes(status as ReturnStatus)
        ? { status: status as ReturnStatus }
        : {};

    const [total, items] = await Promise.all([
      prisma.returnRequest.count({ where }),
      prisma.returnRequest.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          order: { select: { orderNumber: true, customerName: true, guestPhone: true, grandTotal: true } },
        },
      }),
    ]);

    res.json({
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      items: serializeDecimals(items),
    });
  })
);

adminOpsRouter.patch(
  '/returns/:id',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        status: z.nativeEnum(ReturnStatus).optional(),
        adminNote: z.string().nullable().optional(),
        refundAmount: z.number().nonnegative().nullable().optional(),
      })
      .parse(req.body);

    const updated = await prisma.returnRequest.update({
      where: { id: paramStr(req.params.id) },
      data: {
        ...(body.status !== undefined ? { status: body.status } : {}),
        ...(body.adminNote !== undefined ? { adminNote: body.adminNote } : {}),
        ...(body.refundAmount !== undefined ? { refundAmount: body.refundAmount } : {}),
      },
      include: {
        order: { select: { orderNumber: true, customerName: true, guestPhone: true, grandTotal: true } },
      },
    });
    await logAudit(prisma, req, 'RETURN_UPDATED', 'ReturnRequest', updated.id, body);
    res.json({ returnRequest: serializeDecimals(updated) });
  })
);

/* ---------------- OFFERS & COUPONS ---------------- */
const offerSchema = z.object({
  code: z.string().min(2).nullable().optional(),
  title: z.string().min(2),
  description: z.string().default(''),
  bannerUrl: z.string().nullable().optional(),
  discountType: z.enum(['PERCENT', 'FLAT']),
  discountVal: z.number().positive(),
  minOrderValue: z.number().nonnegative().nullable().optional(),
  usageLimit: z.number().int().positive().nullable().optional(),
  categorySlug: z.string().nullable().optional(),
  isUpcomingVisible: z.boolean().default(true),
  startsAt: z.string(),
  endsAt: z.string(),
  terms: z.string().nullable().optional(),
  isActive: z.boolean().default(true),
});

adminOpsRouter.get(
  '/offers',
  asyncHandler(async (_req, res) => {
    const offers = await prisma.offer.findMany({ orderBy: { startsAt: 'desc' } });
    res.json({ offers: serializeDecimals(offers) });
  })
);

adminOpsRouter.post(
  '/offers',
  asyncHandler(async (req, res) => {
    const data = offerSchema.parse(req.body);
    const created = await prisma.offer.create({
      data: {
        code: data.code ? data.code.trim().toUpperCase() : null,
        title: data.title.trim(),
        description: data.description.trim(),
        bannerUrl: data.bannerUrl || null,
        discountType: data.discountType,
        discountVal: data.discountVal,
        minOrderValue: data.minOrderValue ?? null,
        usageLimit: data.usageLimit ?? null,
        categorySlug: data.categorySlug || null,
        isUpcomingVisible: data.isUpcomingVisible,
        startsAt: new Date(data.startsAt),
        endsAt: new Date(data.endsAt),
        terms: data.terms || null,
        isActive: data.isActive,
      },
    });
    await logAudit(prisma, req, 'OFFER_CREATED', 'Offer', created.id, { code: created.code });
    res.status(201).json({ offer: serializeDecimals(created) });
  })
);

adminOpsRouter.put(
  '/offers/:id',
  asyncHandler(async (req, res) => {
    const data = offerSchema.parse(req.body);
    const updated = await prisma.offer.update({
      where: { id: paramStr(req.params.id) },
      data: {
        code: data.code ? data.code.trim().toUpperCase() : null,
        title: data.title.trim(),
        description: data.description.trim(),
        bannerUrl: data.bannerUrl || null,
        discountType: data.discountType,
        discountVal: data.discountVal,
        minOrderValue: data.minOrderValue ?? null,
        usageLimit: data.usageLimit ?? null,
        categorySlug: data.categorySlug || null,
        isUpcomingVisible: data.isUpcomingVisible,
        startsAt: new Date(data.startsAt),
        endsAt: new Date(data.endsAt),
        terms: data.terms || null,
        isActive: data.isActive,
      },
    });
    await logAudit(prisma, req, 'OFFER_UPDATED', 'Offer', updated.id, { code: updated.code });
    res.json({ offer: serializeDecimals(updated) });
  })
);

adminOpsRouter.delete(
  '/offers/:id',
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const id = paramStr(req.params.id);
    await prisma.offer.delete({ where: { id } });
    await logAudit(prisma, req, 'OFFER_DELETED', 'Offer', id);
    res.json({ deleted: true });
  })
);

/* ---------------- HOME ADS ---------------- */
const homeAdSchema = z.object({
  slot: z.enum(['spotlight', 'side', 'mini']),
  tag: z.string().min(1),
  title: z.string().min(2),
  subtitle: z.string().nullable().optional(),
  imageUrl: z.string().min(1),
  price: z.number().nonnegative().nullable().optional(),
  compareAtPrice: z.number().nonnegative().nullable().optional(),
  pricePrefix: z.string().nullable().optional(),
  discountBadge: z.string().nullable().optional(),
  ctaText: z.string().default('Shop Now'),
  linkType: z.enum(['product', 'category', 'booking', 'url']),
  linkValue: z.string().nullable().optional(),
  isSponsored: z.boolean().default(false),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
  startsAt: z.string().nullable().optional(),
  endsAt: z.string().nullable().optional(),
});

adminOpsRouter.get(
  '/home-ads',
  asyncHandler(async (_req, res) => {
    const ads = await prisma.homeAd.findMany({
      orderBy: [{ slot: 'asc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    res.json({ ads: serializeDecimals(ads) });
  })
);

adminOpsRouter.post(
  '/home-ads',
  asyncHandler(async (req, res) => {
    const data = homeAdSchema.parse(req.body);
    const created = await prisma.homeAd.create({
      data: {
        slot: data.slot,
        tag: data.tag.trim(),
        title: data.title.trim(),
        subtitle: data.subtitle?.trim() || null,
        imageUrl: data.imageUrl.trim(),
        price: data.price ?? null,
        compareAtPrice: data.compareAtPrice ?? null,
        pricePrefix: data.pricePrefix?.trim() || null,
        discountBadge: data.discountBadge?.trim() || null,
        ctaText: data.ctaText.trim(),
        linkType: data.linkType,
        linkValue: data.linkValue?.trim() || null,
        isSponsored: data.isSponsored,
        isActive: data.isActive,
        sortOrder: data.sortOrder,
        startsAt: data.startsAt ? new Date(data.startsAt) : null,
        endsAt: data.endsAt ? new Date(data.endsAt) : null,
      },
    });
    await logAudit(prisma, req, 'HOME_AD_CREATED', 'HomeAd', created.id, { title: created.title });
    res.status(201).json({ ad: serializeDecimals(created) });
  })
);

adminOpsRouter.put(
  '/home-ads/:id',
  asyncHandler(async (req, res) => {
    const data = homeAdSchema.parse(req.body);
    const updated = await prisma.homeAd.update({
      where: { id: paramStr(req.params.id) },
      data: {
        slot: data.slot,
        tag: data.tag.trim(),
        title: data.title.trim(),
        subtitle: data.subtitle?.trim() || null,
        imageUrl: data.imageUrl.trim(),
        price: data.price ?? null,
        compareAtPrice: data.compareAtPrice ?? null,
        pricePrefix: data.pricePrefix?.trim() || null,
        discountBadge: data.discountBadge?.trim() || null,
        ctaText: data.ctaText.trim(),
        linkType: data.linkType,
        linkValue: data.linkValue?.trim() || null,
        isSponsored: data.isSponsored,
        isActive: data.isActive,
        sortOrder: data.sortOrder,
        startsAt: data.startsAt ? new Date(data.startsAt) : null,
        endsAt: data.endsAt ? new Date(data.endsAt) : null,
      },
    });
    await logAudit(prisma, req, 'HOME_AD_UPDATED', 'HomeAd', updated.id, { title: updated.title });
    res.json({ ad: serializeDecimals(updated) });
  })
);

adminOpsRouter.post(
  '/home-ads/reorder',
  asyncHandler(async (req, res) => {
    const { orderedIds } = z.object({ orderedIds: z.array(z.string().min(1)) }).parse(req.body);
    await prisma.$transaction(
      orderedIds.map((id, idx) => prisma.homeAd.update({ where: { id }, data: { sortOrder: idx } }))
    );
    res.json({ ok: true });
  })
);

adminOpsRouter.delete(
  '/home-ads/:id',
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const id = paramStr(req.params.id);
    await prisma.homeAd.delete({ where: { id } });
    await logAudit(prisma, req, 'HOME_AD_DELETED', 'HomeAd', id);
    res.json({ deleted: true });
  })
);

/* ---------------- DELIVERY ZONES ---------------- */
const zoneSchema = z.object({
  name: z.string().min(2),
  pinPrefix: z.string().min(1).max(6),
  fee: z.number().min(0),
  freeAbove: z.number().min(0),
  etaMinDays: z.number().int().min(0),
  etaMaxDays: z.number().int().min(0),
  codAvailable: z.boolean().default(true),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

adminOpsRouter.get(
  '/delivery-zones',
  asyncHandler(async (_req, res) => {
    const zones = await prisma.deliveryZone.findMany({
      orderBy: [{ sortOrder: 'asc' }, { pinPrefix: 'asc' }],
    });
    res.json({ zones: serializeDecimals(zones) });
  })
);

adminOpsRouter.post(
  '/delivery-zones',
  asyncHandler(async (req, res) => {
    const data = zoneSchema.parse(req.body);
    const created = await prisma.deliveryZone.create({
      data: {
        name: data.name.trim(),
        pinPrefix: data.pinPrefix.trim(),
        fee: data.fee,
        freeAbove: data.freeAbove,
        etaMinDays: data.etaMinDays,
        etaMaxDays: data.etaMaxDays,
        codAvailable: data.codAvailable,
        isActive: data.isActive,
        sortOrder: data.sortOrder,
      },
    });
    await logAudit(prisma, req, 'DELIVERY_ZONE_CREATED', 'DeliveryZone', created.id);
    res.status(201).json({ zone: serializeDecimals(created) });
  })
);

adminOpsRouter.put(
  '/delivery-zones/:id',
  asyncHandler(async (req, res) => {
    const data = zoneSchema.parse(req.body);
    const updated = await prisma.deliveryZone.update({
      where: { id: paramStr(req.params.id) },
      data: {
        name: data.name.trim(),
        pinPrefix: data.pinPrefix.trim(),
        fee: data.fee,
        freeAbove: data.freeAbove,
        etaMinDays: data.etaMinDays,
        etaMaxDays: data.etaMaxDays,
        codAvailable: data.codAvailable,
        isActive: data.isActive,
        sortOrder: data.sortOrder,
      },
    });
    await logAudit(prisma, req, 'DELIVERY_ZONE_UPDATED', 'DeliveryZone', updated.id);
    res.json({ zone: serializeDecimals(updated) });
  })
);

adminOpsRouter.delete(
  '/delivery-zones/:id',
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const id = paramStr(req.params.id);
    await prisma.deliveryZone.delete({ where: { id } });
    await logAudit(prisma, req, 'DELIVERY_ZONE_DELETED', 'DeliveryZone', id);
    res.json({ deleted: true });
  })
);

/* ---------------- STORE SETTINGS (ADMIN ONLY) ---------------- */
adminOpsRouter.get(
  '/settings',
  requireRole('ADMIN'),
  asyncHandler(async (_req, res) => {
    const settings = await getSettings();
    res.json({ settings });
  })
);

adminOpsRouter.put(
  '/settings',
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const settings = await updateSettings(req.body ?? {});
    await logAudit(prisma, req, 'SETTINGS_UPDATED', 'StoreSetting', 'global');
    res.json({ settings });
  })
);

/* ---------------- STAFF USERS & PASSWORD ---------------- */
adminOpsRouter.get(
  '/users',
  requireRole('ADMIN'),
  asyncHandler(async (_req, res) => {
    const users = await prisma.user.findMany({
      where: { role: { in: [UserRole.ADMIN, UserRole.STAFF] } },
      orderBy: { createdAt: 'desc' },
      select: { id: true, email: true, fullName: true, phone: true, role: true, createdAt: true },
    });
    res.json({ users });
  })
);

adminOpsRouter.post(
  '/users',
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const data = z
      .object({
        email: z.string().email(),
        fullName: z.string().min(2),
        password: z.string().min(8, 'Password must be at least 8 characters'),
        role: z.enum(['STAFF', 'ADMIN']).default('STAFF'),
      })
      .parse(req.body);

    const passwordHash = await bcrypt.hash(data.password, 12);
    const created = await prisma.user.create({
      data: {
        email: data.email.trim().toLowerCase(),
        fullName: data.fullName.trim(),
        passwordHash,
        role: data.role as UserRole,
      },
      select: { id: true, email: true, fullName: true, role: true, createdAt: true },
    });
    await logAudit(prisma, req, 'STAFF_USER_CREATED', 'User', created.id, { role: created.role });
    res.status(201).json({ user: created });
  })
);

adminOpsRouter.patch(
  '/me/password',
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = z
      .object({
        currentPassword: z.string().min(1),
        newPassword: z.string().min(8, 'New password must be at least 8 characters'),
      })
      .parse(req.body);

    const user = await prisma.user.findUnique({ where: { id: req.user!.sub } });
    if (!user) throw new HttpError(404, 'NOT_FOUND', 'User not found.');
    const ok = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!ok) throw new HttpError(400, 'WRONG_PASSWORD', 'Current password is incorrect.');

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
    await logAudit(prisma, req, 'PASSWORD_CHANGED', 'User', user.id);
    res.json({ updated: true });
  })
);
