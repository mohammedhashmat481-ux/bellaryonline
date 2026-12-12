import { Prisma, PrismaClient } from '@prisma/client';
import { toNumber } from './serialize';

type DbClient = PrismaClient | Prisma.TransactionClient;

export function priceHistoryKey(productId: string, variantId?: string | null): string {
  return `${productId}:${variantId ?? ''}`;
}

/**
 * Computes the lowest price in the prior 30 days (excluding the current active price)
 * using 2 batched queries for the given product IDs (zero N+1 queries).
 */
export async function getPrior30Map(
  db: DbClient,
  productIds: string[]
): Promise<Map<string, number>> {
  const result = new Map<string, number>();
  if (productIds.length === 0) return result;

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [inWindow, beforeWindow] = await Promise.all([
    db.priceHistory.findMany({
      where: {
        productId: { in: productIds },
        recordedAt: { gte: thirtyDaysAgo },
      },
      orderBy: { recordedAt: 'desc' },
    }),
    db.priceHistory.findMany({
      where: {
        productId: { in: productIds },
        recordedAt: { lt: thirtyDaysAgo },
      },
      orderBy: { recordedAt: 'desc' },
      distinct: ['productId', 'variantId'],
    }),
  ]);

  const windowGroups = new Map<string, number[]>();
  for (const row of inWindow) {
    const k = priceHistoryKey(row.productId, row.variantId);
    const list = windowGroups.get(k);
    const num = toNumber(row.price);
    if (list) list.push(num);
    else windowGroups.set(k, [num]);
  }

  const baselineMap = new Map<string, number>();
  for (const row of beforeWindow) {
    const k = priceHistoryKey(row.productId, row.variantId);
    baselineMap.set(k, toNumber(row.price));
  }

  const allKeys = new Set<string>([...windowGroups.keys(), ...baselineMap.keys()]);
  for (const key of allKeys) {
    const entries = windowGroups.get(key) ?? [];
    if (entries.length === 0) continue; // No changes in last 30 days

    const current = entries[0];
    const priorSet = entries.slice(1);
    const baseline = baselineMap.get(key);
    if (baseline !== undefined) {
      priorSet.push(baseline);
    }

    if (priorSet.length === 0) continue;
    const minPrior = Math.min(...priorSet);
    if (minPrior > current) {
      result.set(key, minPrior);
    }
  }

  return result;
}

export async function recordPriceIfChanged(
  tx: DbClient,
  productId: string,
  variantId: string | null,
  newPrice: number
): Promise<void> {
  const latest = await tx.priceHistory.findFirst({
    where: {
      productId,
      variantId: variantId ?? null,
    },
    orderBy: { recordedAt: 'desc' },
    select: { price: true },
  });

  if (!latest || toNumber(latest.price) !== newPrice) {
    await tx.priceHistory.create({
      data: {
        productId,
        variantId: variantId ?? null,
        price: newPrice,
      },
    });
  }
}
