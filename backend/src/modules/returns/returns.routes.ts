import { Router } from 'express';
import { z } from 'zod';
import { defaultNotificationProvider } from '../../providers/freeDefaults';

export const returnsRouter = Router();

const returnSchema = z.object({
  orderNumber: z.string().min(4),
  productId: z.string().min(1),
  quantity: z.number().int().positive(),
  reason: z.string().min(3),
  description: z.string().min(5),
  phone: z.string().regex(/^\d{10}$/).optional(),
});

returnsRouter.post('/returns', async (req, res) => {
  const parsed = returnSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', issues: parsed.error.issues });
    return;
  }

  const referenceNo = `RET-${Math.floor(100000 + Math.random() * 900000)}`;
  if (parsed.data.phone) {
    await defaultNotificationProvider.send({
      channel: 'SMS',
      to: parsed.data.phone,
      templateKey: 'RETURN_SUBMITTED',
      variables: { referenceNo, orderNumber: parsed.data.orderNumber },
    });
  }

  res.status(201).json({
    referenceNo,
    status: 'SUBMITTED',
    message: 'Your return request has been submitted for review.',
  });
});
