import { Router } from 'express';
import { OrderStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { asyncHandler, HttpError } from '../../lib/http';
import { toNumber, toOptionalNumber } from '../../lib/serialize';
import { calculateLineGst, isIntraStateKarnataka, round2 } from '../../lib/gst';
import { defaultNotificationProvider } from '../../providers/freeDefaults';
import { getSettings } from '../settings/settings.service';
import { computeDeliveryFee, formatEtaText, resolveDeliveryZone } from './delivery.service';

export const ordersRouter = Router();

const deliveryCheckSchema = z.object({
  pinCode: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code'),
  subtotalInr: z.number().min(0).default(0),
});

ordersRouter.post(
  '/delivery/check',
  asyncHandler(async (req, res) => {
    const { pinCode, subtotalInr } = deliveryCheckSchema.parse(req.body);
    const settings = await getSettings();
    const zone = await resolveDeliveryZone(pinCode, settings);
    const freeAbove = zone.freeAbove > 0 ? zone.freeAbove : settings.globalFreeDeliveryAbove;
    const feeInr = subtotalInr >= freeAbove ? 0 : zone.fee;

    res.json({
      serviceable: true,
      pinCode,
      areaName: zone.name,
      city: zone.name,
      feeInr,
      baseFeeInr: zone.fee,
      freeAboveInr: freeAbove,
      estimatedDaysMin: zone.etaMinDays,
      estimatedDaysMax: zone.etaMaxDays,
      estimateText: formatEtaText(zone.etaMinDays, zone.etaMaxDays),
      codAvailable: settings.codEnabled && zone.codAvailable,
    });
  })
);

const quoteSchema = z.object({
  pinCode: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code'),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().optional(),
        quantity: z.number().int().positive(),
      })
    )
    .min(1),
});

ordersRouter.post(
  '/delivery/quote',
  asyncHandler(async (req, res) => {
    const { pinCode, items } = quoteSchema.parse(req.body);
    const settings = await getSettings();
    const zone = await resolveDeliveryZone(pinCode, settings);

    const productIds = Array.from(new Set(items.map((i) => i.productId)));
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true, archivedAt: null },
      include: { variants: { where: { isActive: true } } },
    });
    const productMap = new Map(products.map((p) => [p.id, p]));

    let subtotal = 0;
    let includedGst = 0;
    let addedGst = 0;
    const intraState = isIntraStateKarnataka(undefined, pinCode);
    const quoteInputs: { freeDelivery: boolean; deliveryCharge: number | null; codAvailable: boolean }[] = [];
    const now = Date.now();

    for (const item of items) {
      const product = productMap.get(item.productId);
      if (!product) {
        throw new HttpError(400, 'PRODUCT_NOT_FOUND', `Product ${item.productId} is unavailable.`);
      }
      const saleActive =
        (!product.saleStartsAt || product.saleStartsAt.getTime() <= now) &&
        (!product.saleEndsAt || product.saleEndsAt.getTime() > now);

      let unitPrice =
        product.salePrice !== null && saleActive
          ? toNumber(product.salePrice)
          : toNumber(product.basePrice);

      if (item.variantId) {
        const variant = product.variants.find((v) => v.id === item.variantId);
        if (!variant) {
          throw new HttpError(400, 'VARIANT_NOT_FOUND', 'Selected option is no longer available.');
        }
        unitPrice =
          variant.salePrice !== null && saleActive
            ? toNumber(variant.salePrice)
            : toNumber(variant.price);
      }

      const lineAmt = unitPrice * item.quantity;
      subtotal += lineAmt;
      const lineGst = calculateLineGst(
        lineAmt,
        toNumber(product.gstRate),
        product.taxInclusive,
        intraState
      );
      if (product.taxInclusive) includedGst += lineGst.gstAmount;
      else addedGst += lineGst.extraTaxToAdd;

      quoteInputs.push({
        freeDelivery: product.freeDelivery,
        deliveryCharge: toOptionalNumber(product.deliveryCharge),
        codAvailable: product.codAvailable,
      });
    }

    const totalGst = round2(includedGst + addedGst);
    const cgstTotal = intraState ? round2(totalGst / 2) : 0;
    const sgstTotal = intraState ? round2(totalGst - cgstTotal) : 0;
    const igstTotal = intraState ? 0 : totalGst;

    const quote = computeDeliveryFee(quoteInputs, subtotal, zone, settings);
    res.json({
      pinCode,
      areaName: zone.name,
      estimateText: formatEtaText(zone.etaMinDays, zone.etaMaxDays),
      subtotal,
      taxTotal: totalGst,
      includedGst: round2(includedGst),
      addedGst: round2(addedGst),
      cgstTotal,
      sgstTotal,
      igstTotal,
      ...quote,
    });
  })
);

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
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().optional(),
        quantity: z.number().int().positive(),
      })
    )
    .min(1),
});

ordersRouter.post(
  '/orders',
  asyncHandler(async (req, res) => {
    const input = createOrderSchema.parse(req.body);

    // Check idempotency outside transaction first for fast retry return
    const existing = await prisma.order.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      include: { items: true },
    });
    if (existing) {
      res.status(200).json({
        orderNumber: existing.orderNumber,
        status: existing.status,
        subtotal: toNumber(existing.subtotal),
        discountTotal: toNumber(existing.discountTotal),
        deliveryFee: toNumber(existing.deliveryFee),
        grandTotal: toNumber(existing.grandTotal),
        duplicatePrevented: true,
      });
      return;
    }

    const settings = await getSettings();
    const zone = await resolveDeliveryZone(input.pinCode, settings);

    const created = await prisma.$transaction(async (tx) => {
      // Re-check idempotency inside transaction
      const txExisting = await tx.order.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
      });
      if (txExisting) {
        return { existing: txExisting };
      }

      const productIds = Array.from(new Set(input.items.map((i) => i.productId)));
      const products = await tx.product.findMany({
        where: { id: { in: productIds }, isActive: true, archivedAt: null },
        include: { variants: { where: { isActive: true } } },
      });
      const productMap = new Map(products.map((p) => [p.id, p]));

      const now = Date.now();
      let subtotal = 0;
      const quoteInputs: { freeDelivery: boolean; deliveryCharge: number | null; codAvailable: boolean }[] = [];
      const orderItemsData: {
        productId: string;
        variantId: string | null;
        title: string;
        unitPrice: number;
        unitCost: number | null;
        quantity: number;
        lineTotal: number;
        gstRate: number;
        taxInclusive: boolean;
        taxableAmount: number;
        gstAmount: number;
        hsnCode: string | null;
      }[] = [];

      for (const item of input.items) {
        const product = productMap.get(item.productId);
        if (!product) {
          throw new HttpError(400, 'PRODUCT_UNAVAILABLE', 'One of your cart items is no longer available.');
        }

        const saleActive =
          (!product.saleStartsAt || product.saleStartsAt.getTime() <= now) &&
          (!product.saleEndsAt || product.saleEndsAt.getTime() > now);

        let unitPrice =
          product.salePrice !== null && saleActive
            ? toNumber(product.salePrice)
            : toNumber(product.basePrice);
        let unitCost: number | null =
          product.costPrice !== null ? toNumber(product.costPrice) : null;
        let itemTitle = product.name;

        if (item.variantId) {
          const variant = product.variants.find((v) => v.id === item.variantId);
          if (!variant) {
            throw new HttpError(400, 'VARIANT_UNAVAILABLE', `Selected option for "${product.name}" is unavailable.`);
          }
          if (variant.stockQty < item.quantity) {
            throw new HttpError(
              409,
              'INSUFFICIENT_STOCK',
              `Only ${variant.stockQty} left for "${product.name} (${variant.title})".`
            );
          }
          unitPrice =
            variant.salePrice !== null && saleActive
              ? toNumber(variant.salePrice)
              : toNumber(variant.price);
          unitCost =
            variant.costPrice !== null
              ? toNumber(variant.costPrice)
              : product.costPrice !== null
              ? toNumber(product.costPrice)
              : null;
          itemTitle = `${product.name} (${variant.title})`;

          const updatedVar = await tx.productVariant.updateMany({
            where: { id: variant.id, stockQty: { gte: item.quantity } },
            data: { stockQty: { decrement: item.quantity } },
          });
          if (updatedVar.count === 0) {
            throw new HttpError(409, 'INSUFFICIENT_STOCK', `Not enough stock for "${itemTitle}".`);
          }
        } else {
          if (product.variants.length === 0) {
            if (product.stockQty < item.quantity) {
              throw new HttpError(
                409,
                'INSUFFICIENT_STOCK',
                `Only ${product.stockQty} left for "${product.name}".`
              );
            }
            const updatedProd = await tx.product.updateMany({
              where: { id: product.id, stockQty: { gte: item.quantity } },
              data: { stockQty: { decrement: item.quantity } },
            });
            if (updatedProd.count === 0) {
              throw new HttpError(409, 'INSUFFICIENT_STOCK', `Not enough stock for "${product.name}".`);
            }
          }
        }

        const lineTotal = unitPrice * item.quantity;
        subtotal += lineTotal;
        quoteInputs.push({
          freeDelivery: product.freeDelivery,
          deliveryCharge: toOptionalNumber(product.deliveryCharge),
          codAvailable: product.codAvailable,
        });
        orderItemsData.push({
          productId: product.id,
          variantId: item.variantId ?? null,
          title: itemTitle,
          unitPrice,
          unitCost,
          quantity: item.quantity,
          lineTotal,
          gstRate: toNumber(product.gstRate),
          taxInclusive: product.taxInclusive,
          taxableAmount: lineTotal,
          gstAmount: 0,
          hsnCode: product.hsnCode ?? null,
        });
      }

      // Coupon validation
      let discountTotal = 0;
      let appliedCode: string | null = null;
      if (input.couponCode && input.couponCode.trim()) {
        const cleanCode = input.couponCode.trim().toUpperCase();
        const nowDate = new Date();
        const offer = await tx.offer.findUnique({ where: { code: cleanCode } });
        if (!offer || !offer.isActive || offer.startsAt > nowDate || offer.endsAt < nowDate) {
          throw new HttpError(400, 'INVALID_COUPON', `Coupon "${cleanCode}" is invalid or expired.`);
        }
        if (offer.usageLimit !== null && offer.usedCount >= offer.usageLimit) {
          throw new HttpError(400, 'COUPON_EXHAUSTED', `Coupon "${cleanCode}" usage limit has been reached.`);
        }
        const minOrder = toOptionalNumber(offer.minOrderValue);
        if (minOrder !== null && subtotal < minOrder) {
          throw new HttpError(
            400,
            'COUPON_MIN_ORDER',
            `Coupon "${cleanCode}" requires a minimum order of ₹${minOrder}.`
          );
        }
        const val = toNumber(offer.discountVal);
        discountTotal =
          offer.discountType === 'PERCENT'
            ? Math.min(subtotal, Math.round((subtotal * val) / 100))
            : Math.min(subtotal, Math.round(val));
        appliedCode = cleanCode;

        await tx.offer.update({
          where: { id: offer.id },
          data: { usedCount: { increment: 1 } },
        });
      }

      const quote = computeDeliveryFee(quoteInputs, subtotal, zone, settings);
      if (input.paymentMethod === 'COD' && !quote.codAvailable) {
        throw new HttpError(
          400,
          'COD_UNAVAILABLE',
          'Cash on Delivery is not available for this order or PIN code.'
        );
      }

      const intraState = isIntraStateKarnataka(input.state, input.pinCode);
      const discountRatio = subtotal > 0 ? Math.max(0, subtotal - discountTotal) / subtotal : 1;
      let taxTotal = 0;
      let extraTaxToAdd = 0;
      let cgstTotal = 0;
      let sgstTotal = 0;
      let igstTotal = 0;

      for (const oi of orderItemsData) {
        const netLine = oi.lineTotal * discountRatio;
        const calc = calculateLineGst(netLine, oi.gstRate, oi.taxInclusive, intraState);
        oi.taxableAmount = calc.taxableAmount;
        oi.gstAmount = calc.gstAmount;
        taxTotal += calc.gstAmount;
        extraTaxToAdd += calc.extraTaxToAdd;
        cgstTotal += calc.cgst;
        sgstTotal += calc.sgst;
        igstTotal += calc.igst;
      }
      taxTotal = round2(taxTotal);
      extraTaxToAdd = round2(extraTaxToAdd);
      cgstTotal = round2(cgstTotal);
      sgstTotal = round2(sgstTotal);
      igstTotal = round2(igstTotal);

      const grandTotal = round2(Math.max(0, subtotal - discountTotal + extraTaxToAdd + quote.deliveryFee));

      // Unique orderNumber with retry
      let orderNumber = '';
      for (let attempt = 0; attempt < 5; attempt++) {
        const candidate = `BO-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
        const clash = await tx.order.findUnique({ where: { orderNumber: candidate }, select: { id: true } });
        if (!clash) {
          orderNumber = candidate;
          break;
        }
      }
      if (!orderNumber) {
        orderNumber = `BO-${Date.now()}`;
      }

      const isCod = input.paymentMethod === 'COD';
      const order = await tx.order.create({
        data: {
          orderNumber,
          idempotencyKey: input.idempotencyKey,
          customerName: input.customerName.trim(),
          guestPhone: input.phone.trim(),
          guestEmail: input.email ? input.email.trim() : null,
          status: isCod ? OrderStatus.PLACED : OrderStatus.PAYMENT_CONFIRMED,
          paymentMethod: input.paymentMethod,
          paymentStatus: isCod ? 'PENDING' : 'PAID',
          couponCode: appliedCode,
          subtotal,
          discountTotal,
          taxTotal,
          cgstTotal,
          sgstTotal,
          igstTotal,
          deliveryFee: quote.deliveryFee,
          grandTotal,
          shippingAddress: {
            fullName: input.customerName.trim(),
            phone: input.phone.trim(),
            addressLine1: input.addressLine1.trim(),
            city: input.city.trim(),
            state: input.state.trim(),
            pinCode: input.pinCode.trim(),
          },
          courierName: 'Bellary Express Courier',
          items: {
            create: orderItemsData,
          },
        },
      });

      return { created: order };
    });

    if ('existing' in created && created.existing) {
      res.status(200).json({
        orderNumber: created.existing.orderNumber,
        status: created.existing.status,
        subtotal: toNumber(created.existing.subtotal),
        discountTotal: toNumber(created.existing.discountTotal),
        deliveryFee: toNumber(created.existing.deliveryFee),
        grandTotal: toNumber(created.existing.grandTotal),
        duplicatePrevented: true,
      });
      return;
    }

    const order = created.created!;
    await defaultNotificationProvider.send({
      channel: 'EMAIL',
      to: input.email || input.phone,
      templateKey: 'ORDER_PLACED',
      variables: {
        orderNumber: order.orderNumber,
        amountInr: toNumber(order.grandTotal),
        paymentMethod: order.paymentMethod,
      },
    });

    res.status(201).json({
      orderNumber: order.orderNumber,
      status: order.status,
      subtotal: toNumber(order.subtotal),
      discountTotal: toNumber(order.discountTotal),
      deliveryFee: toNumber(order.deliveryFee),
      grandTotal: toNumber(order.grandTotal),
    });
  })
);

const STAGE_INDEX_MAP: Record<OrderStatus, number> = {
  PLACED: 0,
  PAYMENT_CONFIRMED: 1,
  PROCESSING: 2,
  PACKED: 3,
  SHIPPED: 4,
  OUT_FOR_DELIVERY: 5,
  DELIVERED: 6,
  CANCELLED: 0,
};

ordersRouter.get(
  '/orders/track',
  asyncHandler(async (req, res) => {
    const orderNumber = String(req.query.orderNumber || '').trim();
    const phone = String(req.query.phone || '').trim();

    if (!orderNumber || !/^\d{10}$/.test(phone)) {
      throw new HttpError(400, 'INVALID_LOOKUP', 'Provide a valid Order Number and 10-digit Mobile Number.');
    }

    const order = await prisma.order.findFirst({
      where: {
        orderNumber: { equals: orderNumber, mode: 'insensitive' },
        guestPhone: phone,
      },
      include: {
        items: {
          select: {
            productId: true,
            variantId: true,
            title: true,
            unitPrice: true,
            quantity: true,
            lineTotal: true,
          },
        },
      },
    });

    if (!order) {
      throw new HttpError(
        404,
        'ORDER_NOT_FOUND',
        'No matching order found for this Order Number and Mobile Number.'
      );
    }

    const addr = (order.shippingAddress || {}) as Record<string, unknown>;
    const addressSummary = [addr.addressLine1, addr.city, addr.state, addr.pinCode]
      .filter(Boolean)
      .join(', ');

    res.json({
      order: {
        orderNumber: order.orderNumber,
        createdAt: order.createdAt.toISOString().slice(0, 10),
        customerName: order.customerName || String(addr.fullName || 'Shopper'),
        addressSummary,
        status: order.status,
        currentStageIndex: STAGE_INDEX_MAP[order.status] ?? 0,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        subtotal: toNumber(order.subtotal),
        discountTotal: toNumber(order.discountTotal),
        deliveryFee: toNumber(order.deliveryFee),
        grandTotal: toNumber(order.grandTotal),
        trackingNumber: order.trackingNumber || undefined,
        courierName: order.courierName || undefined,
        courierUrl: order.courierUrl || undefined,
        items: order.items.map((i) => ({
          productId: i.productId,
          variantId: i.variantId,
          title: i.title,
          unitPrice: toNumber(i.unitPrice),
          quantity: i.quantity,
          lineTotal: toNumber(i.lineTotal),
        })),
      },
    });
  })
);
