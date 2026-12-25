import { Router } from 'express';
import { BookingStatus, OrderStatus, ReturnStatus } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { asyncHandler } from '../../lib/http';
import { toNumber } from '../../lib/serialize';

export const adminReportsRouter = Router();

type ReportPeriod = 'daily' | 'monthly' | 'annual';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAILY_SLOTS = [
  { label: '12 AM – 4 AM', startHour: 0, endHour: 4 },
  { label: '4 AM – 8 AM', startHour: 4, endHour: 8 },
  { label: '8 AM – 12 PM', startHour: 8, endHour: 12 },
  { label: '12 PM – 4 PM', startHour: 12, endHour: 16 },
  { label: '4 PM – 8 PM', startHour: 16, endHour: 20 },
  { label: '8 PM – 12 AM', startHour: 20, endHour: 24 },
];

function resolvePeriodRange(period: ReportPeriod, dateParam?: string) {
  const now = new Date();
  let start: Date;
  let end: Date;
  let label: string;
  let normalizedDate: string;

  if (period === 'daily') {
    const match = dateParam?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const year = match ? Number(match[1]) : now.getFullYear();
    const month = match ? Number(match[2]) - 1 : now.getMonth();
    const day = match ? Number(match[3]) : now.getDate();
    start = new Date(year, month, day, 0, 0, 0, 0);
    end = new Date(year, month, day + 1, 0, 0, 0, 0);
    normalizedDate = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(
      start.getDate()
    ).padStart(2, '0')}`;
    label = start.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } else if (period === 'monthly') {
    const match = dateParam?.match(/^(\d{4})-(\d{2})/);
    const year = match ? Number(match[1]) : now.getFullYear();
    const month = match ? Number(match[2]) - 1 : now.getMonth();
    start = new Date(year, month, 1, 0, 0, 0, 0);
    end = new Date(year, month + 1, 1, 0, 0, 0, 0);
    normalizedDate = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`;
    label = start.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  } else {
    const match = dateParam?.match(/^(\d{4})/);
    const year = match ? Number(match[1]) : now.getFullYear();
    start = new Date(year, 0, 1, 0, 0, 0, 0);
    end = new Date(year + 1, 0, 1, 0, 0, 0, 0);
    normalizedDate = String(year);
    label = `FY ${year}`;
  }

  return { start, end, label, normalizedDate };
}

adminReportsRouter.get(
  '/reports/profit-loss',
  asyncHandler(async (req, res) => {
    const rawPeriod = typeof req.query.period === 'string' ? req.query.period : 'monthly';
    const period: ReportPeriod =
      rawPeriod === 'daily' || rawPeriod === 'annual' ? rawPeriod : 'monthly';
    const dateParam = typeof req.query.date === 'string' ? req.query.date : undefined;

    const { start, end, label, normalizedDate } = resolvePeriodRange(period, dateParam);

    const [orders, bookings, returns] = await Promise.all([
      prisma.order.findMany({
        where: {
          createdAt: { gte: start, lt: end },
          status: { not: OrderStatus.CANCELLED },
        },
        select: {
          id: true,
          orderNumber: true,
          subtotal: true,
          discountTotal: true,
          deliveryFee: true,
          grandTotal: true,
          createdAt: true,
          items: {
            select: {
              productId: true,
              variantId: true,
              title: true,
              unitPrice: true,
              unitCost: true,
              quantity: true,
              lineTotal: true,
              product: {
                select: {
                  id: true,
                  name: true,
                  sku: true,
                  costPrice: true,
                  variants: {
                    select: { id: true, costPrice: true },
                  },
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.booking.findMany({
        where: {
          createdAt: { gte: start, lt: end },
          status: { in: [BookingStatus.CONFIRMED, BookingStatus.COMPLETED] },
        },
        select: {
          id: true,
          priceInr: true,
          createdAt: true,
        },
      }),
      prisma.returnRequest.findMany({
        where: {
          updatedAt: { gte: start, lt: end },
          status: { in: [ReturnStatus.APPROVED, ReturnStatus.REFUND_COMPLETED] },
        },
        select: {
          id: true,
          refundAmount: true,
          updatedAt: true,
        },
      }),
    ]);

    // Build buckets
    interface Bucket {
      key: string;
      label: string;
      ordersCount: number;
      bookingsCount: number;
      productRevenue: number;
      deliveryCollected: number;
      serviceRevenue: number;
      cogs: number;
      refunds: number;
    }

    const buckets: Bucket[] = [];
    if (period === 'daily') {
      DAILY_SLOTS.forEach((slot, idx) => {
        buckets.push({
          key: `slot-${idx}`,
          label: slot.label,
          ordersCount: 0,
          bookingsCount: 0,
          productRevenue: 0,
          deliveryCollected: 0,
          serviceRevenue: 0,
          cogs: 0,
          refunds: 0,
        });
      });
    } else if (period === 'monthly') {
      const daysInMonth = Math.round((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));
      for (let d = 1; d <= daysInMonth; d += 1) {
        buckets.push({
          key: `day-${d}`,
          label: `${String(d).padStart(2, '0')} ${MONTH_NAMES[start.getMonth()]}`,
          ordersCount: 0,
          bookingsCount: 0,
          productRevenue: 0,
          deliveryCollected: 0,
          serviceRevenue: 0,
          cogs: 0,
          refunds: 0,
        });
      }
    } else {
      for (let m = 0; m < 12; m += 1) {
        buckets.push({
          key: `month-${m}`,
          label: MONTH_NAMES[m],
          ordersCount: 0,
          bookingsCount: 0,
          productRevenue: 0,
          deliveryCollected: 0,
          serviceRevenue: 0,
          cogs: 0,
          refunds: 0,
        });
      }
    }

    const getBucket = (dt: Date): Bucket => {
      if (period === 'daily') {
        const h = dt.getHours();
        const idx = Math.min(DAILY_SLOTS.length - 1, Math.floor(h / 4));
        return buckets[idx];
      }
      if (period === 'monthly') {
        const idx = Math.max(0, Math.min(buckets.length - 1, dt.getDate() - 1));
        return buckets[idx];
      }
      return buckets[dt.getMonth()];
    };

    let totalUnitsSold = 0;
    let itemsWithCost = 0;

    const productMap = new Map<
      string,
      {
        productId: string;
        name: string;
        sku: string;
        unitsSold: number;
        revenue: number;
        cogs: number;
        hasCost: boolean;
      }
    >();

    for (const order of orders) {
      const b = getBucket(order.createdAt);
      const orderProductRev = Math.max(0, toNumber(order.subtotal) - toNumber(order.discountTotal));
      const orderDelivery = toNumber(order.deliveryFee);

      b.ordersCount += 1;
      b.productRevenue += orderProductRev;
      b.deliveryCollected += orderDelivery;

      // Distribute order-level discount proportionally across items for accurate per-product net revenue
      const orderSubtotal = toNumber(order.subtotal);
      const discountRatio = orderSubtotal > 0 ? orderProductRev / orderSubtotal : 1;

      for (const item of order.items) {
        const variantCost = item.variantId
          ? item.product.variants.find((v) => v.id === item.variantId)?.costPrice
          : null;
        const resolvedUnitCost =
          item.unitCost !== null
            ? toNumber(item.unitCost)
            : variantCost !== null && variantCost !== undefined
            ? toNumber(variantCost)
            : item.product.costPrice !== null
            ? toNumber(item.product.costPrice)
            : null;

        const itemCostTotal = (resolvedUnitCost ?? 0) * item.quantity;
        const itemNetRev = toNumber(item.lineTotal) * discountRatio;

        b.cogs += itemCostTotal;
        totalUnitsSold += item.quantity;
        if (resolvedUnitCost !== null) {
          itemsWithCost += item.quantity;
        }

        const existingProd = productMap.get(item.productId) ?? {
          productId: item.productId,
          name: item.product.name,
          sku: item.product.sku,
          unitsSold: 0,
          revenue: 0,
          cogs: 0,
          hasCost: resolvedUnitCost !== null,
        };
        existingProd.unitsSold += item.quantity;
        existingProd.revenue += itemNetRev;
        existingProd.cogs += itemCostTotal;
        existingProd.hasCost = existingProd.hasCost || resolvedUnitCost !== null;
        productMap.set(item.productId, existingProd);
      }
    }

    for (const bk of bookings) {
      const b = getBucket(bk.createdAt);
      b.bookingsCount += 1;
      b.serviceRevenue += toNumber(bk.priceInr);
    }

    for (const ret of returns) {
      const b = getBucket(ret.updatedAt);
      b.refunds += toNumber(ret.refundAmount);
    }

    const breakdown = buckets.map((b) => {
      const grossRevenue = b.productRevenue + b.deliveryCollected + b.serviceRevenue;
      const netProfit = grossRevenue - b.cogs - b.refunds;
      const marginPct = grossRevenue > 0 ? Number(((netProfit / grossRevenue) * 100).toFixed(1)) : 0;
      return {
        ...b,
        grossRevenue: Number(grossRevenue.toFixed(2)),
        cogs: Number(b.cogs.toFixed(2)),
        refunds: Number(b.refunds.toFixed(2)),
        netProfit: Number(netProfit.toFixed(2)),
        marginPct,
      };
    });

    const totals = breakdown.reduce(
      (acc, row) => ({
        ordersCount: acc.ordersCount + row.ordersCount,
        bookingsCount: acc.bookingsCount + row.bookingsCount,
        productRevenue: acc.productRevenue + row.productRevenue,
        deliveryCollected: acc.deliveryCollected + row.deliveryCollected,
        serviceRevenue: acc.serviceRevenue + row.serviceRevenue,
        grossRevenue: acc.grossRevenue + row.grossRevenue,
        cogs: acc.cogs + row.cogs,
        refunds: acc.refunds + row.refunds,
        netProfit: acc.netProfit + row.netProfit,
      }),
      {
        ordersCount: 0,
        bookingsCount: 0,
        productRevenue: 0,
        deliveryCollected: 0,
        serviceRevenue: 0,
        grossRevenue: 0,
        cogs: 0,
        refunds: 0,
        netProfit: 0,
      }
    );

    const marginPct =
      totals.grossRevenue > 0
        ? Number(((totals.netProfit / totals.grossRevenue) * 100).toFixed(1))
        : 0;
    const costCoveragePct =
      totalUnitsSold > 0 ? Math.round((itemsWithCost / totalUnitsSold) * 100) : 100;

    const productBreakdown = Array.from(productMap.values())
      .map((p) => {
        const profit = p.revenue - p.cogs;
        const prodMargin = p.revenue > 0 ? Number(((profit / p.revenue) * 100).toFixed(1)) : 0;
        return {
          ...p,
          revenue: Number(p.revenue.toFixed(2)),
          cogs: Number(p.cogs.toFixed(2)),
          profit: Number(profit.toFixed(2)),
          marginPct: prodMargin,
        };
      })
      .sort((a, b) => b.profit - a.profit);

    res.json({
      period,
      date: normalizedDate,
      label,
      summary: {
        ...totals,
        grossRevenue: Number(totals.grossRevenue.toFixed(2)),
        productRevenue: Number(totals.productRevenue.toFixed(2)),
        deliveryCollected: Number(totals.deliveryCollected.toFixed(2)),
        serviceRevenue: Number(totals.serviceRevenue.toFixed(2)),
        cogs: Number(totals.cogs.toFixed(2)),
        refunds: Number(totals.refunds.toFixed(2)),
        netProfit: Number(totals.netProfit.toFixed(2)),
        marginPct,
        isProfit: totals.netProfit >= 0,
        totalUnitsSold,
        itemsWithCost,
        costCoveragePct,
      },
      breakdown,
      productBreakdown,
    });
  })
);
