import { Router } from 'express';
import { z } from 'zod';
import { defaultDeliveryProvider, defaultPaymentGateway, defaultNotificationProvider } from '../../providers/freeDefaults';

export const ordersRouter = Router();

const deliveryCheckSchema = z.object({
  pinCode: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code'),
  subtotalInr: z.number().min(0).default(0),
});

ordersRouter.post('/delivery/check', async (req, res) => {
  const parsed = deliveryCheckSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'INVALID_PIN', message: parsed.error.issues[0]?.message });
    return;
  }
  const result = await defaultDeliveryProvider.checkPinCode(parsed.data.pinCode, parsed.data.subtotalInr);
  res.json(result);
});

const createOrderSchema = z.object({
  idempotencyKey: z.string().min(8),
  customerName: z.string().min(2),
  phone: z.string().regex(/^\d{10}$/, 'Enter a valid 10-digit mobile number'),
  email: z.string().email().optional().or(z.literal('')),
  addressLine1: z.string().min(5),
  city: z.string().min(2),
  state: z.string().min(2),
  pinCode: z.string().regex(/^\d{6}$/),
  paymentMethod: z.enum(['UPI', 'CARD', 'NETBANKING', 'WALLET', 'COD']),
  couponCode: z.string().optional(),
  items: z.array(
    z.object({
      productId: z.string(),
      title: z.string(),
      unitPrice: z.number().positive(),
      quantity: z.number().int().positive(),
    })
  ).min(1),
});

// In-memory idempotency guard for preview/initial phase (backed by PostgreSQL in production)
const processedKeys = new Map<string, string>();

ordersRouter.post('/orders', async (req, res) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', issues: parsed.error.issues });
    return;
  }

  const { idempotencyKey, items, pinCode, paymentMethod, phone, email } = parsed.data;
  if (processedKeys.has(idempotencyKey)) {
    res.status(200).json({
      orderNumber: processedKeys.get(idempotencyKey),
      duplicatePrevented: true,
    });
    return;
  }

  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const delivery = await defaultDeliveryProvider.checkPinCode(pinCode, subtotal);
  const orderNumber = `BO-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

  const payment = await defaultPaymentGateway.createIntent({
    orderNumber,
    amountInr: subtotal + delivery.feeInr,
    customerPhone: phone,
    customerEmail: email || undefined,
  });

  processedKeys.set(idempotencyKey, orderNumber);

  await defaultNotificationProvider.send({
    channel: 'EMAIL',
    to: email || phone,
    templateKey: 'ORDER_PLACED',
    variables: { orderNumber, amountInr: subtotal + delivery.feeInr, paymentMethod },
  });

  res.status(201).json({
    orderNumber,
    status: paymentMethod === 'COD' ? 'PLACED' : 'PAYMENT_CONFIRMED',
    subtotal,
    deliveryFee: delivery.feeInr,
    grandTotal: subtotal + delivery.feeInr,
    payment,
  });
});
