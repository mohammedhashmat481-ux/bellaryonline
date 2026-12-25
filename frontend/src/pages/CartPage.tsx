import React, { useState } from 'react';
import { ArrowRight, Bookmark, Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useCatalog } from '../context/CatalogContext';
import { computeDeliveryFee } from '../lib/delivery';
import { computeCartGstSummary } from '../utils/gst';
import { Button, formatInr, SafeImage } from '../components/ui/DesignPrimitives';

export const CartPage: React.FC = () => {
  const {
    cart,
    savedForLater,
    cartSubtotal,
    appliedCoupon,
    couponDiscount,
    applyCoupon,
    removeCoupon,
    updateCartQty,
    removeFromCart,
    saveItemForLater,
    moveSavedToCart,
    pinCheck,
    navigate,
  } = useStore();
  const { settings } = useCatalog();

  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const { deliveryFee } = computeDeliveryFee(cart, pinCheck, settings);
  const gstSummary = computeCartGstSummary(cart, couponDiscount, undefined, pinCheck?.pinCode);
  const grandTotal = Math.max(0, cartSubtotal - couponDiscount + gstSummary.addedGst + deliveryFee);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const res = await applyCoupon(couponInput);
    setCouponFeedback({ ok: res.ok, msg: res.message });
    if (res.ok) setCouponInput('');
  };

  return (
    <main className="max-w-[1320px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8 pb-20">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-[#14213D]">Your Shopping Cart</h1>
          <p className="text-sm text-[#5B6372] mt-1">
            Review items, apply a valid coupon, and proceed to checkout.
          </p>
        </div>
        <Button variant="ghost" onClick={() => navigate({ name: 'plp' })}>
          Continue Shopping
        </Button>
      </div>

      {cart.length === 0 ? (
        <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-12 text-center space-y-4 shadow-[var(--shadow-soft)]">
          <div className="w-16 h-16 mx-auto rounded-full bg-[#FAF8F5] flex items-center justify-center text-[#5B6372]">
            <ShoppingBag size={28} />
          </div>
          <h2 className="font-heading font-bold text-xl text-[#14213D]">Your cart is empty</h2>
          <p className="text-sm text-[#5B6372] max-w-md mx-auto">
            Looks like you haven&apos;t added any products yet. Explore our categories to find what you need.
          </p>
          <Button variant="buy" onClick={() => navigate({ name: 'plp' })}>
            Browse Products
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Cart Items */}
          <div className="lg:col-span-8 space-y-4">
            {cart.map((item) => {
              const unitPrice = item.variant?.price ?? item.product.price;
              const lineTotal = unitPrice * item.quantity;
              return (
                <div
                  key={`${item.product.id}-${item.variant?.id ?? 'base'}`}
                  className="bg-white rounded-[12px] border border-[#E5E1D8] p-4 sm:p-5 flex flex-col sm:flex-row gap-4 shadow-[var(--shadow-soft)]"
                >
                  <button
                    onClick={() => navigate({ name: 'pdp', productSlug: item.product.slug })}
                    className="w-28 shrink-0 rounded-[10px] overflow-hidden cursor-pointer"
                  >
                    <SafeImage src={item.product.images[0]} alt={item.product.name} aspectRatio="1:1" />
                  </button>

                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <button
                          onClick={() => navigate({ name: 'pdp', productSlug: item.product.slug })}
                          className="font-heading font-bold text-base text-[#14213D] hover:text-[#2456E6] text-left cursor-pointer"
                        >
                          {item.product.name}
                        </button>
                        {item.variant && (
                          <div className="text-xs text-[#5B6372] mt-0.5">Option: {item.variant.label}</div>
                        )}
                        <div className="text-xs text-[#137A46] font-semibold mt-1">
                          Unit price: {formatInr(unitPrice)}
                        </div>
                      </div>
                      <div className="font-heading font-extrabold text-lg text-[#14213D] tabular-nums">
                        {formatInr(lineTotal)}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E5E1D8]">
                      <div className="inline-flex items-center border border-[#E5E1D8] rounded-[10px] bg-[#FAF8F5]">
                        <button
                          onClick={() => updateCartQty(item.product.id, item.variant?.id, item.quantity - 1)}
                          className="w-10 h-10 flex items-center justify-center text-[#14213D] hover:bg-white rounded-l-[10px] cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus size={15} />
                        </button>
                        <span className="w-10 text-center font-bold text-sm tabular-nums">{item.quantity}</span>
                        <button
                          onClick={() => updateCartQty(item.product.id, item.variant?.id, item.quantity + 1)}
                          className="w-10 h-10 flex items-center justify-center text-[#14213D] hover:bg-white rounded-r-[10px] cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus size={15} />
                        </button>
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => saveItemForLater(item.product.id, item.variant?.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2456E6] hover:underline cursor-pointer"
                        >
                          <Bookmark size={14} />
                          Save for Later
                        </button>
                        <button
                          onClick={() => removeFromCart(item.product.id, item.variant?.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#C62828] hover:underline cursor-pointer"
                        >
                          <Trash2 size={14} />
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Order Summary */}
          <aside className="lg:col-span-4 bg-white rounded-[12px] border border-[#E5E1D8] p-5 sm:p-6 shadow-[var(--shadow-soft)] space-y-5 sticky top-24">
            <h2 className="font-heading font-bold text-lg text-[#14213D]">Order Summary</h2>

            {/* Coupon Form */}
            <form onSubmit={handleApplyCoupon} className="space-y-2">
              <label htmlFor="cart-coupon" className="text-xs font-semibold text-[#5B6372] flex items-center gap-1.5">
                <Tag size={14} className="text-[#2456E6]" />
                Have a coupon? (Try <code>BELLARY10</code>)
              </label>
              <div className="flex gap-2">
                <input
                  id="cart-coupon"
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Enter code"
                  className="flex-1 h-11 px-3 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm uppercase focus:bg-white focus:border-[#2456E6] focus:outline-none"
                />
                <Button type="submit" variant="primary" className="!min-h-[44px]">
                  Apply
                </Button>
              </div>
              {couponFeedback && (
                <p className={`text-xs font-medium ${couponFeedback.ok ? 'text-[#137A46]' : 'text-[#C62828]'}`}>
                  {couponFeedback.msg}
                </p>
              )}
              {appliedCoupon && (
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#137A46]/10 text-[#137A46] text-xs font-semibold">
                  <span>Applied: {appliedCoupon}</span>
                  <button type="button" onClick={removeCoupon} className="underline cursor-pointer">
                    Remove
                  </button>
                </div>
              )}
            </form>

            <div className="space-y-2.5 text-sm border-t border-[#E5E1D8] pt-4">
              <div className="flex justify-between">
                <span className="text-[#5B6372]">Subtotal</span>
                <span className="font-semibold text-[#14213D] tabular-nums">{formatInr(cartSubtotal)}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-[#137A46]">
                  <span>Coupon Discount</span>
                  <span className="font-semibold tabular-nums">-{formatInr(couponDiscount)}</span>
                </div>
              )}
              {gstSummary.addedGst > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#5B6372]">GST (Added)</span>
                  <span className="font-semibold text-[#14213D] tabular-nums">
                    +{formatInr(gstSummary.addedGst)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#5B6372]">Delivery ({pinCheck?.pinCode ?? '583101'})</span>
                <span className="font-semibold text-[#14213D] tabular-nums">
                  {deliveryFee === 0 ? 'FREE' : formatInr(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#E5E1D8] text-base">
                <span className="font-heading font-bold text-[#14213D]">Total Payable</span>
                <span className="font-heading font-extrabold text-xl text-[#14213D] tabular-nums">
                  {formatInr(grandTotal)}
                </span>
              </div>
              {gstSummary.totalGst > 0 && (
                <div className="text-[11px] text-[#5B6372] text-right">
                  {gstSummary.intraState
                    ? `Includes ${formatInr(gstSummary.totalGst)} GST (CGST ${formatInr(gstSummary.cgst)} + SGST ${formatInr(gstSummary.sgst)})`
                    : `Includes ${formatInr(gstSummary.totalGst)} IGST`}
                </div>
              )}
            </div>

            <Button variant="buy" fullWidth onClick={() => navigate({ name: 'checkout' })}>
              Proceed to Checkout
              <ArrowRight size={18} />
            </Button>
          </aside>
        </div>
      )}

      {/* Saved for Later */}
      {savedForLater.length > 0 && (
        <section className="space-y-4 pt-4">
          <h2 className="font-heading font-bold text-xl text-[#14213D]">Saved for Later ({savedForLater.length})</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedForLater.map((item) => (
              <div
                key={`saved-${item.product.id}-${item.variant?.id ?? 'base'}`}
                className="bg-white rounded-[12px] border border-[#E5E1D8] p-4 flex items-center gap-3"
              >
                <div className="w-16 shrink-0 rounded-lg overflow-hidden">
                  <SafeImage src={item.product.images[0]} alt={item.product.name} aspectRatio="1:1" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-[#14213D] truncate">{item.product.name}</div>
                  <div className="text-xs font-semibold text-[#5B6372] tabular-nums">
                    {formatInr(item.variant?.price ?? item.product.price)}
                  </div>
                  <button
                    onClick={() => moveSavedToCart(item.product.id, item.variant?.id)}
                    className="text-xs font-semibold text-[#2456E6] hover:underline mt-1 cursor-pointer"
                  >
                    Move to Cart
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
};
