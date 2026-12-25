import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  Smartphone,
  Truck,
} from 'lucide-react';
import { apiPost, ApiError } from '../lib/api';
import { computeDeliveryFee } from '../lib/delivery';
import { computeCartGstSummary } from '../utils/gst';
import { useStore } from '../context/StoreContext';
import { useCatalog } from '../context/CatalogContext';
import { CustomerOrder, DeliveryZoneQuote } from '../types/store';
import { Badge, Button, formatInr } from '../components/ui/DesignPrimitives';

type CheckoutStep = 'address' | 'payment' | 'confirmed';
type PaymentMethod = 'UPI' | 'CARD' | 'NETBANKING' | 'WALLET' | 'COD';

export const CheckoutPage: React.FC = () => {
  const {
    cart,
    cartSubtotal,
    appliedCoupon,
    couponDiscount,
    pinCheck,
    setPinCode,
    placeOrder,
    navigate,
  } = useStore();
  const { settings } = useCatalog();

  const idempotencyKey = useMemo(
    () =>
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `ord-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    []
  );

  const [step, setStep] = useState<CheckoutStep>('address');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [city, setCity] = useState('Ballari');
  const [stateName, setStateName] = useState('Karnataka');
  const [pinCode, setPinInput] = useState(pinCheck?.pinCode ?? '583101');
  const [formError, setFormError] = useState<string | null>(null);

  const [quote, setQuote] = useState<DeliveryZoneQuote | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentAlert, setPaymentAlert] = useState<{ type: 'error' | 'pending'; msg: string } | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<CustomerOrder | null>(null);

  const fallbackDelivery = computeDeliveryFee(cart, pinCheck, settings);
  const deliveryFee = quote ? quote.deliveryFee : fallbackDelivery.deliveryFee;
  const codAvailable = quote ? quote.codAvailable : fallbackDelivery.codAvailable;
  const gstSummary = computeCartGstSummary(cart, couponDiscount, stateName, pinCode);
  const grandTotal = Math.max(0, cartSubtotal - couponDiscount + gstSummary.addedGst + deliveryFee);

  useEffect(() => {
    if (!codAvailable && paymentMethod === 'COD') {
      setPaymentMethod('UPI');
    }
  }, [codAvailable, paymentMethod]);

  const fetchServerQuote = async (cleanPin: string) => {
    if (!/^\d{6}$/.test(cleanPin) || cart.length === 0) return;
    try {
      const q = await apiPost<DeliveryZoneQuote>('/delivery/quote', {
        pinCode: cleanPin,
        items: cart.map((i) => ({
          productId: i.product.id,
          variantId: i.variant?.id,
          quantity: i.quantity,
        })),
      });
      setQuote(q);
    } catch {
      setQuote(null);
    }
  };

  const handleAddressContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (fullName.trim().length < 2) return setFormError('Please enter your full name.');
    if (!/^\d{10}$/.test(phone.trim())) return setFormError('Please enter a valid 10-digit mobile number.');
    if (addressLine1.trim().length < 5) return setFormError('Please enter your house/street address.');
    if (!/^\d{6}$/.test(pinCode.trim())) return setFormError('Please enter a valid 6-digit PIN code.');
    await setPinCode(pinCode.trim());
    await fetchServerQuote(pinCode.trim());
    setStep('payment');
  };

  const finalizeOrder = async (outcome: 'SUCCESS' | 'FAILED' | 'PENDING') => {
    if (isSubmitting) return;
    setPaymentAlert(null);

    if (outcome === 'FAILED') {
      setPaymentAlert({
        type: 'error',
        msg: 'Payment could not be completed (test mode). No money was deducted. Please try again or choose Cash on Delivery.',
      });
      return;
    }
    if (outcome === 'PENDING') {
      setPaymentAlert({
        type: 'pending',
        msg: 'Your bank confirmation is still pending (test mode). You can safely retry or switch payment method.',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await apiPost<{
        orderNumber: string;
        status: string;
        subtotal: number;
        discountTotal: number;
        deliveryFee: number;
        grandTotal: number;
      }>('/orders', {
        idempotencyKey,
        customerName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        addressLine1: addressLine1.trim(),
        city: city.trim(),
        state: stateName.trim(),
        pinCode: pinCode.trim(),
        paymentMethod,
        couponCode: appliedCoupon || undefined,
        items: cart.map((i) => ({
          productId: i.product.id,
          variantId: i.variant?.id,
          quantity: i.quantity,
        })),
      });

      const newOrder: CustomerOrder = {
        orderNumber: res.orderNumber,
        createdAt: new Date().toISOString().slice(0, 10),
        customerName: fullName.trim(),
        phone: phone.trim(),
        addressSummary: `${addressLine1.trim()}, ${city.trim()}, ${stateName.trim()} - ${pinCode.trim()}`,
        paymentMethod,
        subtotal: res.subtotal,
        discount: res.discountTotal,
        deliveryFee: res.deliveryFee,
        total: res.grandTotal,
        items: cart.map((i) => ({
          productId: i.product.id,
          variantId: i.variant?.id,
          title: i.variant ? `${i.product.name} (${i.variant.label})` : i.product.name,
          unitPrice: i.variant?.price ?? i.product.price,
          quantity: i.quantity,
        })),
        currentStageIndex: paymentMethod === 'COD' ? 0 : 1,
        courierName: 'Bellary Express Courier',
      };

      placeOrder(newOrder);
      setConfirmedOrder(newOrder);
      setStep('confirmed');
    } catch (err) {
      setPaymentAlert({
        type: 'error',
        msg:
          err instanceof ApiError && err.status !== 0
            ? err.message
            : 'Could not place order. Check your internet and tap Retry.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (cart.length === 0 && step !== 'confirmed') {
    return (
      <main className="max-w-2xl mx-auto px-4 py-12 text-center space-y-4">
        <h1 className="font-heading font-bold text-2xl text-[#14213D]">Your cart is empty</h1>
        <p className="text-sm text-[#5B6372]">Add a product before checking out.</p>
        <Button variant="buy" onClick={() => navigate({ name: 'plp' })}>
          Browse Products
        </Button>
      </main>
    );
  }

  return (
    <main className="max-w-[1320px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 pb-20">
      <nav aria-label="Checkout steps" className="bg-white rounded-[12px] border border-[#E5E1D8] p-4 shadow-[var(--shadow-soft)]">
        <ol className="grid grid-cols-4 gap-2 text-center text-xs sm:text-sm font-semibold">
          {[
            { label: '1. Cart', done: true, active: false },
            { label: '2. Address', done: step !== 'address', active: step === 'address' },
            { label: '3. Payment', done: step === 'confirmed', active: step === 'payment' },
            { label: '4. Confirmed', done: step === 'confirmed', active: step === 'confirmed' },
          ].map((s) => (
            <li
              key={s.label}
              className={`py-2 px-1 rounded-lg ${
                s.active
                  ? 'bg-[#14213D] text-white'
                  : s.done
                  ? 'bg-[#137A46]/10 text-[#137A46]'
                  : 'text-[#5B6372]'
              }`}
            >
              {s.label}
            </li>
          ))}
        </ol>
      </nav>

      {step === 'confirmed' && confirmedOrder ? (
        <section className="max-w-2xl mx-auto bg-white rounded-[12px] border border-[#E5E1D8] p-6 sm:p-8 shadow-[var(--shadow-soft)] space-y-6">
          <div className="flex items-center gap-3 text-[#137A46]">
            <CheckCircle2 size={32} />
            <div>
              <h1 className="font-heading font-extrabold text-2xl text-[#14213D]">Order Confirmed!</h1>
              <p className="text-sm text-[#5B6372]">
                Order Number: <strong className="text-[#14213D] tabular-nums">{confirmedOrder.orderNumber}</strong>
              </p>
            </div>
          </div>

          <div className="rounded-[10px] bg-[#FAF8F5] border border-[#E5E1D8] p-4 text-sm space-y-1.5">
            <div>
              <strong>Deliver to:</strong> {confirmedOrder.customerName} ({confirmedOrder.phone})
            </div>
            <div className="text-[#5B6372]">{confirmedOrder.addressSummary}</div>
            <div>
              <strong>Payment Method:</strong> {confirmedOrder.paymentMethod} •{' '}
              <strong>Total:</strong> {formatInr(confirmedOrder.total)}
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="font-heading font-bold text-sm text-[#14213D]">Items Ordered</h2>
            {confirmedOrder.items.map((item, idx) => (
              <div
                key={`${item.productId}-${item.variantId ?? idx}`}
                className="flex justify-between text-sm py-1.5 border-b border-[#E5E1D8]"
              >
                <span>
                  {item.title} × {item.quantity}
                </span>
                <span className="font-semibold tabular-nums">
                  {formatInr(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              variant="buy"
              onClick={() => navigate({ name: 'track-order', orderNumber: confirmedOrder.orderNumber })}
            >
              <Truck size={18} />
              Track My Order
            </Button>
            <Button variant="ghost" onClick={() => navigate({ name: 'home' })}>
              Continue Shopping
            </Button>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 bg-white rounded-[12px] border border-[#E5E1D8] p-5 sm:p-7 shadow-[var(--shadow-soft)]">
            {step === 'address' ? (
              <form onSubmit={handleAddressContinue} className="space-y-5">
                <div className="flex items-center justify-between">
                  <h1 className="font-heading font-extrabold text-xl sm:text-2xl text-[#14213D]">
                    Delivery Address
                  </h1>
                  <button
                    type="button"
                    onClick={() => navigate({ name: 'cart' })}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2456E6] hover:underline cursor-pointer"
                  >
                    <ArrowLeft size={14} /> Back to Cart
                  </button>
                </div>

                {formError && (
                  <div className="p-3 rounded-[10px] bg-[#C62828]/10 text-[#C62828] text-sm font-medium">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-[#14213D] mb-1">Full Name *</label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Ananya Rao"
                      className="w-full h-12 px-3.5 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm focus:bg-white focus:border-[#2456E6] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#14213D] mb-1">10-Digit Mobile *</label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                      placeholder="9876543210"
                      className="w-full h-12 px-3.5 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm tabular-nums focus:bg-white focus:border-[#2456E6] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#14213D] mb-1">
                    Email (optional — for order updates)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-12 px-3.5 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm focus:bg-white focus:border-[#2456E6] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#14213D] mb-1">
                    House / Flat No., Street &amp; Landmark *
                  </label>
                  <input
                    type="text"
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    placeholder="e.g. #14, 2nd Cross, Gandhi Nagar"
                    className="w-full h-12 px-3.5 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm focus:bg-white focus:border-[#2456E6] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-[#14213D] mb-1">PIN Code *</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={pinCode}
                      onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                      className="w-full h-12 px-3.5 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm font-semibold tabular-nums focus:bg-white focus:border-[#2456E6] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#14213D] mb-1">City *</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full h-12 px-3.5 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm focus:bg-white focus:border-[#2456E6] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#14213D] mb-1">State *</label>
                    <input
                      type="text"
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      className="w-full h-12 px-3.5 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm focus:bg-white focus:border-[#2456E6] focus:outline-none"
                    />
                  </div>
                </div>

                <Button type="submit" variant="buy" fullWidth>
                  Continue to Payment
                </Button>
              </form>
            ) : (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h1 className="font-heading font-extrabold text-xl sm:text-2xl text-[#14213D]">
                    Choose Payment Method
                  </h1>
                  <button
                    type="button"
                    onClick={() => setStep('address')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2456E6] hover:underline cursor-pointer"
                  >
                    <ArrowLeft size={14} /> Edit Address
                  </button>
                </div>

                {paymentAlert && (
                  <div className="p-4 rounded-[10px] bg-[#C62828]/10 border border-[#C62828]/25 text-[#C62828] text-sm flex items-start gap-2.5">
                    <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <div className="font-bold">
                        {paymentAlert.type === 'pending' ? 'Payment Pending' : 'Could Not Complete'}
                      </div>
                      <p>{paymentAlert.msg}</p>
                    </div>
                    <Button variant="ghost" className="!min-h-[38px] !px-3 text-xs" onClick={() => finalizeOrder('SUCCESS')}>
                      Retry
                    </Button>
                  </div>
                )}

                {!codAvailable && (
                  <div className="p-3 rounded-[10px] bg-[#F59E0B]/15 text-[#14213D] text-xs font-semibold">
                    Cash on Delivery is unavailable for this item, PIN code, or order total. Please pay online.
                  </div>
                )}

                <div className="space-y-2.5">
                  {[
                    { id: 'UPI', label: 'UPI (GPay, PhonePe, Paytm, BHIM)', icon: Smartphone },
                    { id: 'CARD', label: 'Credit / Debit Card (Handled inside secure gateway)', icon: CreditCard },
                    { id: 'NETBANKING', label: 'Net Banking', icon: Lock },
                    { id: 'WALLET', label: 'Wallets', icon: ShieldCheck },
                    ...(codAvailable
                      ? [{ id: 'COD', label: 'Cash on Delivery (Pay at doorstep)', icon: Truck }]
                      : []),
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const selected = paymentMethod === opt.id;
                    return (
                      <label
                        key={opt.id}
                        className={`flex items-center gap-3 p-4 rounded-[10px] border-2 cursor-pointer transition-colors ${
                          selected
                            ? 'border-[#2456E6] bg-[#2456E6]/6'
                            : 'border-[#E5E1D8] hover:border-[#14213D]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={selected}
                          onChange={() => setPaymentMethod(opt.id as PaymentMethod)}
                          className="w-4 h-4 accent-[#2456E6]"
                        />
                        <Icon size={18} className="text-[#14213D]" />
                        <span className="text-sm font-semibold text-[#14213D]">{opt.label}</span>
                      </label>
                    );
                  })}
                </div>

                <div className="p-3.5 rounded-[10px] bg-[#FAF8F5] border border-[#E5E1D8] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#14213D]">Order &amp; Test-Mode Controls</span>
                    <Badge tone="amber">Test Mode</Badge>
                  </div>
                  <p className="text-xs text-[#5B6372]">
                    No card details are stored. Place a real order in the database or test Pending / Failure handling.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    <Button
                      variant="buy"
                      isLoading={isSubmitting}
                      onClick={() => finalizeOrder('SUCCESS')}
                    >
                      {paymentMethod === 'COD' ? 'Place Order' : `Pay ${formatInr(grandTotal)}`}
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={isSubmitting}
                      onClick={() => finalizeOrder('PENDING')}
                    >
                      Test Pending
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={isSubmitting}
                      onClick={() => finalizeOrder('FAILED')}
                    >
                      Test Failure
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <aside className="lg:col-span-4 bg-white rounded-[12px] border border-[#E5E1D8] p-5 space-y-4 shadow-[var(--shadow-soft)]">
            <h2 className="font-heading font-bold text-lg text-[#14213D]">Order Summary</h2>
            <div className="space-y-2 max-h-52 overflow-y-auto text-sm">
              {cart.map((item) => (
                <div
                  key={`${item.product.id}-${item.variant?.id ?? 'base'}`}
                  className="flex justify-between gap-2"
                >
                  <span className="text-[#5B6372] truncate">
                    {item.product.name} × {item.quantity}
                  </span>
                  <span className="font-semibold tabular-nums shrink-0">
                    {formatInr((item.variant?.price ?? item.product.price) * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
            <div className="border-t border-[#E5E1D8] pt-3 space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#5B6372]">Subtotal</span>
                <span className="tabular-nums">{formatInr(cartSubtotal)}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-[#137A46]">
                  <span>Discount</span>
                  <span className="tabular-nums">-{formatInr(couponDiscount)}</span>
                </div>
              )}
              {gstSummary.addedGst > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#5B6372]">GST (Added)</span>
                  <span className="tabular-nums">+{formatInr(gstSummary.addedGst)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#5B6372]">Delivery ({pinCode})</span>
                <span className="tabular-nums">{deliveryFee === 0 ? 'FREE' : formatInr(deliveryFee)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E5E1D8] font-heading font-extrabold text-lg text-[#14213D]">
                <span>Final Payable</span>
                <span className="tabular-nums">{formatInr(grandTotal)}</span>
              </div>
              {gstSummary.totalGst > 0 && (
                <div className="text-[11px] text-[#5B6372] text-right">
                  {gstSummary.intraState
                    ? `Total GST: ${formatInr(gstSummary.totalGst)} (CGST ${formatInr(gstSummary.cgst)} + SGST ${formatInr(gstSummary.sgst)})`
                    : `Total IGST: ${formatInr(gstSummary.totalGst)}`}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </main>
  );
};
