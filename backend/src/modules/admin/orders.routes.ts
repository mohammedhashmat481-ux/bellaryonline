import { Router } from 'express';
import { OrderStatus, Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { asyncHandler, HttpError, paramStr } from '../../lib/http';
import { serializeDecimals } from '../../lib/serialize';
import { logAudit } from './audit';

export const adminOrdersRouter = Router();

adminOrdersRouter.get(
  '/orders',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));
    const status = typeof req.query.status === 'string' ? req.query.status : 'ALL';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const from = typeof req.query.from === 'string' && req.query.from ? new Date(req.query.from) : null;
    const to = typeof req.query.to === 'string' && req.query.to ? new Date(req.query.to) : null;

    const where: Prisma.OrderWhereInput = {
      ...(status !== 'ALL' && Object.values(OrderStatus).includes(status as OrderStatus)
        ? { status: status as OrderStatus }
        : {}),
      ...(from || to
        ? {
            createdAt: {
              ...(from ? { gte: from } : {}),
              ...(to ? { lte: new Date(to.getTime() + 86400000 - 1) } : {}),
            },
          }
        : {}),
      ...(q
        ? {
            OR: [
              { orderNumber: { contains: q, mode: 'insensitive' } },
              { guestPhone: { contains: q } },
              { customerName: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          _count: { select: { items: true } },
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

adminOrdersRouter.get(
  '/orders/:id',
  asyncHandler(async (req, res) => {
    const order = await prisma.order.findUnique({
      where: { id: paramStr(req.params.id) },
      include: {
        items: true,
        returns: true,
      },
    });
    if (!order) {
      throw new HttpError(404, 'NOT_FOUND', 'Order not found.');
    }
    res.json({ order: serializeDecimals(order) });
  })
);

const patchOrderSchema = z.object({
  status: z.nativeEnum(OrderStatus).optional(),
  trackingNumber: z.string().nullable().optional(),
  courierName: z.string().nullable().optional(),
  courierUrl: z.string().nullable().optional(),
  adminNote: z.string().nullable().optional(),
  paymentStatus: z.enum(['PENDING', 'PAID', 'FAILED', 'REFUNDED']).optional(),
});

adminOrdersRouter.patch(
  '/orders/:id',
  asyncHandler(async (req, res) => {
    const patch = patchOrderSchema.parse(req.body);
    const existing = await prisma.order.findUnique({
      where: { id: paramStr(req.params.id) },
      include: { items: true },
    });
    if (!existing) {
      throw new HttpError(404, 'NOT_FOUND', 'Order not found.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      // Restore stock if cancelling an active order
      if (
        patch.status === OrderStatus.CANCELLED &&
        existing.status !== OrderStatus.CANCELLED
      ) {
        for (const item of existing.items) {
          if (item.variantId) {
            await tx.productVariant.updateMany({
              where: { id: item.variantId },
              data: { stockQty: { increment: item.quantity } },
            });
          } else {
            await tx.product.updateMany({
              where: { id: item.productId },
              data: { stockQty: { increment: item.quantity } },
            });
          }
        }
      }

      const order = await tx.order.update({
        where: { id: existing.id },
        data: {
          ...(patch.status !== undefined ? { status: patch.status } : {}),
          ...(patch.trackingNumber !== undefined ? { trackingNumber: patch.trackingNumber } : {}),
          ...(patch.courierName !== undefined ? { courierName: patch.courierName } : {}),
          ...(patch.courierUrl !== undefined ? { courierUrl: patch.courierUrl } : {}),
          ...(patch.adminNote !== undefined ? { adminNote: patch.adminNote } : {}),
          ...(patch.paymentStatus !== undefined ? { paymentStatus: patch.paymentStatus } : {}),
        },
        include: { items: true, returns: true },
      });

      await logAudit(tx, req, 'ORDER_UPDATED', 'Order', order.id, patch);
      return order;
    });

    res.json({ order: serializeDecimals(updated) });
  })
);
