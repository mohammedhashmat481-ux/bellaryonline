import { prisma } from '../../lib/prisma';
import { toNumber, toOptionalNumber } from '../../lib/serialize';
import { getSettings, StoreSettingsMap } from '../settings/settings.service';

export interface ResolvedZone {
  name: string;
  pinPrefix: string;
  fee: number;
  freeAbove: number;
  etaMinDays: number;
  etaMaxDays: number;
  codAvailable: boolean;
}

export async function resolveDeliveryZone(
  pinCode: string,
  settings?: StoreSettingsMap
): Promise<ResolvedZone> {
  const cfg = settings ?? (await getSettings());
  const zones = await prisma.deliveryZone.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: 'asc' }],
  });

  // Match longest prefix first; fallback to '*'
  const nonWildcard = zones
    .filter((z) => z.pinPrefix !== '*' && pinCode.startsWith(z.pinPrefix))
    .sort((a, b) => b.pinPrefix.length - a.pinPrefix.length);

  const matched = nonWildcard[0] ?? zones.find((z) => z.pinPrefix === '*');

  if (matched) {
    return {
      name: matched.name,
      pinPrefix: matched.pinPrefix,
      fee: toNumber(matched.fee),
      freeAbove: toNumber(matched.freeAbove),
      etaMinDays: matched.etaMinDays,
      etaMaxDays: matched.etaMaxDays,
      codAvailable: matched.codAvailable,
    };
  }

  return {
    name: `PIN ${pinCode} (Standard Delivery)`,
    pinPrefix: '*',
    fee: cfg.defaultDeliveryFee,
    freeAbove: cfg.globalFreeDeliveryAbove,
    etaMinDays: 3,
    etaMaxDays: 5,
    codAvailable: cfg.codEnabled,
  };
}

export interface DeliveryQuoteItemInput {
  freeDelivery: boolean;
  deliveryCharge: number | null;
  codAvailable: boolean;
}

export function computeDeliveryFee(
  items: DeliveryQuoteItemInput[],
  subtotal: number,
  zone: ResolvedZone,
  settings: StoreSettingsMap
): { deliveryFee: number; codAvailable: boolean; freeAbove: number } {
  const freeAbove = zone.freeAbove > 0 ? zone.freeAbove : settings.globalFreeDeliveryAbove;

  const codAvailable =
    settings.codEnabled &&
    zone.codAvailable &&
    subtotal <= settings.codMaxOrderValue &&
    items.every((i) => i.codAvailable);

  if (items.length === 0) {
    return { deliveryFee: 0, codAvailable, freeAbove };
  }

  const allFreeDelivery = items.every((i) => i.freeDelivery);
  if (allFreeDelivery || subtotal >= freeAbove) {
    return { deliveryFee: 0, codAvailable, freeAbove };
  }

  const nonFreeCharges = items
    .filter((i) => !i.freeDelivery)
    .map((i) => i.deliveryCharge ?? 0);

  const maxItemCharge = nonFreeCharges.length > 0 ? Math.max(...nonFreeCharges) : 0;
  const deliveryFee = Math.max(zone.fee, maxItemCharge);

  return { deliveryFee, codAvailable, freeAbove };
}

export function formatEtaText(minDays: number, maxDays: number): string {
  if (minDays <= 1 && maxDays <= 1) return 'Delivery by Tomorrow, 6 PM';
  if (minDays === maxDays) return `Delivery in ${minDays} business days`;
  return `Delivery in ${minDays}–${maxDays} business days`;
}

export function parseDecimal(val: unknown): number | null {
  return toOptionalNumber(val as number | null);
}
