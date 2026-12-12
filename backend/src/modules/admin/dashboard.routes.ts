import { Router } from 'express';
import { BookingStatus, OrderStatus, ReturnStatus } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { asyncHandler } from '../../lib/http';
import { toNumber } from '../../lib/serialize';

export const adminDashboardRouter = Router();

adminDashboardRouter.get(
  '/dashboard',
  asyncHandler(async (_req, res) => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [
      activeProducts,
      lowStockCandidates,
      todaysOrders,
      revenueAgg,
      pendingReturns,
      upcomingBookings,
      recentOrders,
    ] = await Promise.all([
      prisma.product.count({ where: { isActive: true, archivedAt: null } }),
      prisma.product.findMany({
        where: { archivedAt: null },
        select: {
          id: true,
          stockQty: true,
          lowStockThreshold: true,
          variants: { where: { isActive: true }, select: { stockQty: true } },
        },
      }),
      prisma.order.count({ where: { createdAt: { gte: startOfToday } } }),
      prisma.order.aggregate({
        where: {
          createdAt: { gte: thirtyDaysAgo },
          status: { not: OrderStatus.CANCELLED },
        },
        _sum: { grandTotal: true },
      }),
      prisma.returnRequest.count({
        where: { status: { in: [ReturnStatus.SUBMITTED, ReturnStatus.UNDER_REVIEW] } },
      }),
      prisma.booking.count({
        where: {
          slotStart: { gte: startOfToday },
          status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.RESCHEDULED] },
        },
      }),
      prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        take: 8,
        select: {
          id: true,
          orderNumber: true,
          customerName: true,
          guestPhone: true,
          status: true,
          paymentMethod: true,
          paymentStatus: true,
          grandTotal: true,
          createdAt: true,
        },
      }),
    ]);

    const lowStockProducts = lowStockCandidates.filter((p) => {
      const effectiveStock =
        p.variants.length > 0
          ? p.variants.reduce((sum, v) => sum + Math.max(0, v.stockQty), 0)
          : p.stockQty;
      return effectiveStock <= p.lowStockThreshold;
    }).length;

    res.json({
      stats: {
        activeProducts,
        lowStockProducts,
        todaysOrders,
        revenue30Days: toNumber(revenueAgg._sum.grandTotal),
        pendingReturns,
        upcomingBookings,
      },
      recentOrders: recentOrders.map((o) => ({
        ...o,
        grandTotal: toNumber(o.grandTotal),
      })),
    });
  })
);
