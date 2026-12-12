import { Router } from 'express';
import { ReturnStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { asyncHandler, HttpError } from '../../lib/http';
import { defaultNotificationProvider } from '../../providers/freeDefaults';

export const returnsRouter = Router();

const returnSchema = z.object({
  orderNumber: z.string().min(4),
  phone: z.string().regex(/^\d{10}$/, 'Enter the 10-digit mobile number used on the order'),
  productId: z.string().min(1),
  quantity: z.number().int().positive(),
  reason: z.string().min(3),
  description: z.string().min(5),
  photoUrls: z.array(z.string()).max(5).optional(),
});

returnsRouter.post(
  '/returns',
  asyncHandler(async (req, res) => {
    const data = returnSchema.parse(req.body);

    const order = await prisma.order.findFirst({
      where: {
        orderNumber: { equals: data.orderNumber.trim(), mode: 'insensitive' },
        guestPhone: data.phone.trim(),
      },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, returnable: true, returnWindowDays: true } },
          },
        },
        returns: {
          where: { status: { not: ReturnStatus.REJECTED } },
          select: { productId: true, quantity: true },
        },
      },
    });

    if (!order) {
      throw new HttpError(
        404,
        'ORDER_NOT_FOUND',
        'No order found matching that Order Number and Mobile Number.'
      );
    }

    const orderItem = order.items.find((i) => i.productId === data.productId);
    if (!orderItem) {
      throw new HttpError(404, 'ITEM_NOT_IN_ORDER', 'This product is not part of the selected order.');
    }

    if (!orderItem.product.returnable) {
      throw new HttpError(400, 'NOT_RETURNABLE', 'This item is marked as non-returnable.');
    }

    const daysSinceOrder = (Date.now() - order.createdAt.getTime()) / (24 * 60 * 60 * 1000);
    if (daysSinceOrder > orderItem.product.returnWindowDays + 7) {
      throw new HttpError(
        400,
        'RETURN_WINDOW_EXPIRED',
        `The ${orderItem.product.returnWindowDays}-day return window for this item has closed.`
      );
    }

    const alreadyRequested = order.returns
      .filter((r) => r.productId === data.productId)
      .reduce((sum, r) => sum + r.quantity, 0);

    if (alreadyRequested + data.quantity > orderItem.quantity) {
      throw new HttpError(
        409,
        'DUPLICATE_RETURN',
        `You already requested a return for ${alreadyRequested} of ${orderItem.quantity} ordered unit(s).`
      );
    }

    const referenceNo = `RET-${Math.floor(100000 + Math.random() * 900000)}`;
    const created = await prisma.returnRequest.create({
      data: {
        referenceNo,
        orderId: order.id,
        productId: orderItem.productId,
        productName: orderItem.title,
        quantity: data.quantity,
        phone: data.phone.trim(),
        reason: data.reason.trim(),
        description: data.description.trim(),
        photoUrls: data.photoUrls ?? [],
        status: ReturnStatus.SUBMITTED,
      },
    });

    await defaultNotificationProvider.send({
      channel: 'SMS',
      to: data.phone,
      templateKey: 'RETURN_SUBMITTED',
      variables: { referenceNo, orderNumber: order.orderNumber },
    });

    res.status(201).json({
      referenceNo: created.referenceNo,
      orderNumber: order.orderNumber,
      productName: created.productName,
      quantity: created.quantity,
      reason: created.reason,
      status: created.status,
      createdAt: created.createdAt.toISOString().slice(0, 10),
      message: 'Your return request has been submitted for review.',
    });
  })
);
