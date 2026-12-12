import { CartItem, PinCodeCheck, PublicSettings } from '../types/store';

export function computeDeliveryFee(
  cart: CartItem[],
  pinCheck: PinCodeCheck | null,
  settings: PublicSettings
): { deliveryFee: number; codAvailable: boolean; freeAbove: number } {
  const subtotal = cart.reduce(
    (sum, item) => sum + (item.variant?.price ?? item.product.price) * item.quantity,
    0
  );
  const freeAbove =
    pinCheck?.freeAbove && pinCheck.freeAbove > 0
      ? pinCheck.freeAbove
      : settings.globalFreeDeliveryAbove;

  const codAvailable =
    settings.codEnabled &&
    (pinCheck ? pinCheck.codAvailable : true) &&
    subtotal <= settings.codMaxOrderValue &&
    cart.every((item) => item.product.codAvailable !== false);

  if (cart.length === 0) {
    return { deliveryFee: 0, codAvailable, freeAbove };
  }

  const allFree = cart.every((item) => Boolean(item.product.freeDelivery));
  if (allFree || subtotal >= freeAbove) {
    return { deliveryFee: 0, codAvailable, freeAbove };
  }

  const zoneFee = pinCheck?.deliveryFee ?? settings.defaultDeliveryFee;
  const nonFreeCharges = cart
    .filter((item) => !item.product.freeDelivery)
    .map((item) => item.product.deliveryCharge ?? 0);
  const maxItemCharge = nonFreeCharges.length > 0 ? Math.max(...nonFreeCharges) : 0;

  return {
    deliveryFee: Math.max(zoneFee, maxItemCharge),
    codAvailable,
    freeAbove,
  };
}
