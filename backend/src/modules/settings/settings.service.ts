import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';

export interface StoreSettingsMap {
  storeName: string;
  announcement: string;
  phone: string;
  whatsapp: string;
  email: string;
  legalName: string;
  address: string;
  grievanceOfficer: {
    name: string;
    email: string;
    phone: string;
  };
  codEnabled: boolean;
  codMaxOrderValue: number;
  globalFreeDeliveryAbove: number;
  defaultDeliveryFee: number;
  guestCheckout: boolean;
  maintenanceMode: boolean;
  socialLinks: {
    instagram: string;
    facebook: string;
    youtube: string;
  };
}

export const DEFAULT_STORE_SETTINGS: StoreSettingsMap = {
  storeName: 'Bellary Online',
  announcement: 'Free delivery above ₹499 in Ballari & Vijayanagara • 100% Genuine Products',
  phone: '',
  whatsapp: '',
  email: '',
  legalName: '',
  address: '',
  grievanceOfficer: {
    name: '',
    email: '',
    phone: '',
  },
  codEnabled: true,
  codMaxOrderValue: 10000,
  globalFreeDeliveryAbove: 499,
  defaultDeliveryFee: 49,
  guestCheckout: true,
  maintenanceMode: false,
  socialLinks: {
    instagram: '',
    facebook: '',
    youtube: '',
  },
};

export async function getSettings(): Promise<StoreSettingsMap> {
  const rows = await prisma.storeSetting.findMany();
  const merged: Record<string, unknown> = { ...DEFAULT_STORE_SETTINGS };

  for (const row of rows) {
    if (row.key in DEFAULT_STORE_SETTINGS) {
      const def = (DEFAULT_STORE_SETTINGS as unknown as Record<string, unknown>)[row.key];
      if (
        def &&
        typeof def === 'object' &&
        !Array.isArray(def) &&
        row.value &&
        typeof row.value === 'object' &&
        !Array.isArray(row.value)
      ) {
        merged[row.key] = { ...def, ...(row.value as Record<string, unknown>) };
      } else {
        merged[row.key] = row.value;
      }
    }
  }

  return merged as unknown as StoreSettingsMap;
}

export async function updateSettings(
  patch: Partial<StoreSettingsMap>
): Promise<StoreSettingsMap> {
  const entries = Object.entries(patch).filter(([key]) => key in DEFAULT_STORE_SETTINGS);

  await prisma.$transaction(
    entries.map(([key, value]) =>
      prisma.storeSetting.upsert({
        where: { key },
        update: { value: value as Prisma.InputJsonValue },
        create: { key, value: value as Prisma.InputJsonValue },
      })
    )
  );

  return getSettings();
}
