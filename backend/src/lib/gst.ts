export const INDIAN_GST_SLABS = [0, 5, 12, 18, 28] as const;

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** Store base state is Karnataka (PIN codes starting with 56, 57, 58, 59). */
export function isIntraStateKarnataka(state?: string | null, pinCode?: string | null): boolean {
  const s = (state || '').trim().toLowerCase();
  if (s) {
    return s === 'karnataka' || s === 'ka';
  }
  const p = (pinCode || '').trim();
  if (/^5[6-9]\d{4}$/.test(p)) return true;
  if (/^\d{6}$/.test(p)) return false;
  return true;
}

export interface GstLineCalculation {
  gstRate: number;
  taxInclusive: boolean;
  taxableAmount: number;
  gstAmount: number;
  extraTaxToAdd: number;
  finalAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
}

export function calculateLineGst(
  netLineAmount: number,
  gstRateRaw: number,
  taxInclusive: boolean,
  intraState = true
): GstLineCalculation {
  const amount = Math.max(0, netLineAmount);
  const gstRate = Math.max(0, Math.min(28, Number(gstRateRaw) || 0));

  let taxableAmount = amount;
  let gstAmount = 0;
  let extraTaxToAdd = 0;

  if (gstRate > 0 && amount > 0) {
    if (taxInclusive) {
      taxableAmount = round2(amount / (1 + gstRate / 100));
      gstAmount = round2(amount - taxableAmount);
      extraTaxToAdd = 0;
    } else {
      taxableAmount = round2(amount);
      gstAmount = round2((amount * gstRate) / 100);
      extraTaxToAdd = gstAmount;
    }
  } else {
    taxableAmount = round2(amount);
  }

  const cgst = intraState ? round2(gstAmount / 2) : 0;
  const sgst = intraState ? round2(gstAmount - cgst) : 0;
  const igst = intraState ? 0 : gstAmount;

  return {
    gstRate,
    taxInclusive,
    taxableAmount,
    gstAmount,
    extraTaxToAdd,
    finalAmount: round2(amount + extraTaxToAdd),
    cgst,
    sgst,
    igst,
  };
}
