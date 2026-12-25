import { CartItem } from '../types/store';

export const GST_SLABS = [
  { rate: 0, label: '0% (Exempt)', hint: 'Fresh veg, milk, unbranded' },
  { rate: 5, label: '5% GST', hint: 'Sweets, edible oil, spices, apparel ≤₹1k' },
  { rate: 12, label: '12% GST', hint: 'Apparel >₹1k, home textiles' },
  { rate: 18, label: '18% GST', hint: 'Electronics, cookware, personal care' },
  { rate: 28, label: '28% GST', hint: 'Luxury appliances' },
] as const;

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function isIntraStateKarnataka(state?: string | null, pinCode?: string | null): boolean {
  const s = (state || '').trim().toLowerCase();
  if (s) return s === 'karnataka' || s === 'ka';
  const p = (pinCode || '').trim();
  if (/^5[6-9]\d{4}$/.test(p)) return true;
  if (/^\d{6}$/.test(p)) return false;
  return true;
}

export function computePriceGstBreakdown(
  sellingPrice: number,
  gstRate: number,
  taxInclusive: boolean,
  costPrice?: number | null
) {
  const price = Math.max(0, Number(sellingPrice) || 0);
  const rate = Math.max(0, Math.min(28, Number(gstRate) || 0));

  let taxableBase = price;
  let gstAmount = 0;
  let customerPays = price;

  if (rate > 0 && price > 0) {
    if (taxInclusive) {
      taxableBase = round2(price / (1 + rate / 100));
      gstAmount = round2(price - taxableBase);
      customerPays = round2(price);
    } else {
      taxableBase = round2(price);
      gstAmount = round2((price * rate) / 100);
      customerPays = round2(price + gstAmount);
    }
  }

  const halfGst = round2(gstAmount / 2);
  const netProfit =
    costPrice !== undefined && costPrice !== null && !Number.isNaN(costPrice)
      ? round2(taxableBase - costPrice)
      : null;

  return {
    taxableBase,
    gstAmount,
    cgst: halfGst,
    sgst: round2(gstAmount - halfGst),
    igst: gstAmount,
    customerPays,
    netProfit,
  };
}

export function computeCartGstSummary(
  cart: CartItem[],
  couponDiscount: number,
  state?: string | null,
  pinCode?: string | null
) {
  const subtotal = cart.reduce(
    (sum, i) => sum + (i.variant?.price ?? i.product.price) * i.quantity,
    0
  );
  const discountRatio = subtotal > 0 ? Math.max(0, subtotal - couponDiscount) / subtotal : 1;
  const intraState = isIntraStateKarnataka(state, pinCode);

  let includedGst = 0;
  let addedGst = 0;
  let totalTaxable = 0;

  for (const item of cart) {
    const rate = Math.max(0, Number(item.product.gstRate) || 0);
    const unitPrice = item.variant?.price ?? item.product.price;
    const lineNet = unitPrice * item.quantity * discountRatio;
    if (rate > 0 && lineNet > 0) {
      if (item.product.taxInclusive) {
        const base = round2(lineNet / (1 + rate / 100));
        const tax = round2(lineNet - base);
        totalTaxable += base;
        includedGst += tax;
      } else {
        const base = round2(lineNet);
        const tax = round2((lineNet * rate) / 100);
        totalTaxable += base;
        addedGst += tax;
      }
    } else {
      totalTaxable += round2(lineNet);
    }
  }

  const totalGst = round2(includedGst + addedGst);
  const cgst = intraState ? round2(totalGst / 2) : 0;
  const sgst = intraState ? round2(totalGst - cgst) : 0;
  const igst = intraState ? 0 : totalGst;

  return {
    totalTaxable: round2(totalTaxable),
    includedGst: round2(includedGst),
    addedGst: round2(addedGst),
    totalGst,
    cgst,
    sgst,
    igst,
    intraState,
  };
}
