import React, { useState } from 'react';
import { CheckCircle2, ExternalLink, Package, RotateCcw, Search, Truck } from 'lucide-react';
import { apiGet, ApiError } from '../lib/api';
import { useStore } from '../context/StoreContext';
import { CustomerOrder, OrderTimelineStage } from '../types/store';
import { Badge, Button, formatInr } from '../components/ui/DesignPrimitives';

const STAGES: OrderTimelineStage[] = [
  'Placed',
  'Payment Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

export const TrackOrderPage: React.FC<{ initialOrderNumber?: string }> = ({ initialOrderNumber }) => {
  const { orders, navigate } = useStore();
  const [orderInput, setOrderInput] = useState(initialOrderNumber ?? orders[0]?.orderNumber ?? '');
  const [phoneInput, setPhoneInput] = useState(orders[0]?.phone ?? '');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [matchedOrder, setMatchedOrder] = useState<CustomerOrder | null>(
    () => orders.find((o) => o.orderNumber === initialOrderNumber) ?? orders[0] ?? null
  );

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    const ord = orderInput.trim();
    const ph = phoneInput.trim();
    if (!ord || !/^\d{10}$/.test(ph)) {
      setLookupError('Please enter your Order Number and 10-digit Mobile Number.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiGet<{
        order: {
          orderNumber: string;
          createdAt: string;
          customerName: string;
          addressSummary: string;
          currentStageIndex: number;
          paymentMethod: string;
          subtotal: number;
          discountTotal: number;
          deliveryFee: number;
          grandTotal: number;
          trackingNumber?: string;
          courierName?: string;
          courierUrl?: string;
          items: { productId: string; variantId?: string | null; title: string; unitPrice: number; quantity: number }[];
        };
      }>(`/orders/track?orderNumber=${encodeURIComponent(ord)}&phone=${encodeURIComponent(ph)}`);

      setMatchedOrder({
        orderNumber: res.order.orderNumber,
        createdAt: res.order.createdAt,
        customerName: res.order.customerName,
        phone: ph,
        addressSummary: res.order.addressSummary,
        paymentMethod: res.order.paymentMethod,
        subtotal: res.order.subtotal,
        discount: res.order.discountTotal,
        deliveryFee: res.order.deliveryFee,
        total: res.order.grandTotal,
        items: res.order.items,
        currentStageIndex: res.order.currentStageIndex,
        trackingNumber: res.order.trackingNumber,
        courierName: res.order.courierName,
        courierUrl: res.order.courierUrl,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 0) {
        // Offline fallback against device history
        const local = orders.find(
          (o) => o.orderNumber.toLowerCase() === ord.toLowerCase() && o.phone === ph
        );
        if (local) {
          setMatchedOrder(local);
          return;
        }
      }
      setMatchedOrder(null);
      setLookupError(
        err instanceof ApiError
          ? err.message
          : 'No matching order found for this Order Number and Mobile Number.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 pb-20">
      <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 sm:p-7 shadow-[var(--shadow-soft)] space-y-4">
        <div className="flex items-center gap-2.5">
          <Truck size={22} className="text-[#2456E6]" />
          <h1 className="font-heading font-extrabold text-2xl text-[#14213D]">Track My Order</h1>
        </div>
        <p className="text-sm text-[#5B6372]">
          Verify your order securely using your Order Number and 10-digit Mobile Number.
        </p>

        <form onSubmit={handleVerify} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={orderInput}
            onChange={(e) => setOrderInput(e.target.value)}
            placeholder="Order Number (e.g. BO-2026-123456)"
            className="h-12 px-3.5 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm font-semibold focus:bg-white focus:border-[#2456E6] focus:outline-none"
          />
          <input
            type="tel"
            maxLength={10}
            value={phoneInput}
            onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, ''))}
            placeholder="10-Digit Mobile Number"
            className="h-12 px-3.5 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm font-semibold tabular-nums focus:bg-white focus:border-[#2456E6] focus:outline-none"
          />
          <Button type="submit" variant="primary" isLoading={loading}>
            <Search size={17} />
            Track Order
          </Button>
        </form>

        {lookupError && (
          <div className="p-3 rounded-[10px] bg-[#C62828]/10 text-[#C62828] text-sm font-medium">
            {lookupError}
          </div>
        )}
      </div>

      {matchedOrder && (
        <section className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 sm:p-7 shadow-[var(--shadow-soft)] space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5E1D8]">
            <div>
              <div className="text-xs text-[#5B6372]">Order Number</div>
              <div className="font-heading font-extrabold text-xl text-[#14213D] tabular-nums">
                {matchedOrder.orderNumber}
              </div>
              <div className="text-xs text-[#5B6372] mt-0.5">
                Placed on {matchedOrder.createdAt} • {matchedOrder.paymentMethod} •{' '}
                {formatInr(matchedOrder.total)}
              </div>
            </div>
            <Badge tone="success">{STAGES[matchedOrder.currentStageIndex] ?? 'Placed'}</Badge>
          </div>

          <div className="space-y-3">
            <h2 className="font-heading font-bold text-sm text-[#14213D]">Order Progress</h2>
            <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
              {STAGES.map((stage, idx) => {
                const reached = idx <= matchedOrder.currentStageIndex;
                return (
                  <div
                    key={stage}
                    className={`p-3 rounded-[10px] border text-xs flex sm:flex-col items-center sm:text-center gap-2 ${
                      reached
                        ? 'border-[#137A46] bg-[#137A46]/8 text-[#137A46] font-bold'
                        : 'border-[#E5E1D8] bg-[#FAF8F5] text-[#5B6372]'
                    }`}
                  >
                    <CheckCircle2 size={16} className={reached ? 'text-[#137A46]' : 'text-[#D6D1C7]'} />
                    <span>{stage}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {matchedOrder.trackingNumber && (
            <div className="p-4 rounded-[10px] bg-[#FAF8F5] border border-[#E5E1D8] flex flex-wrap items-center justify-between gap-3 text-sm">
              <div>
                <span className="text-[#5B6372]">Courier:</span>{' '}
                <strong className="text-[#14213D]">{matchedOrder.courierName || 'Courier'}</strong> • Tracking ID:{' '}
                <code className="font-mono font-bold">{matchedOrder.trackingNumber}</code>
              </div>
              {matchedOrder.courierUrl ? (
                <a
                  href={matchedOrder.courierUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#2456E6] hover:underline"
                >
                  Open Courier Tracking <ExternalLink size={13} />
                </a>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B6372]">
                  Tracking Active
                </span>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E5E1D8]">
            <div className="flex items-center gap-2 text-sm text-[#5B6372]">
              <Package size={16} />
              <span>{matchedOrder.items.length} item(s) • {matchedOrder.addressSummary}</span>
            </div>
            <Button
              variant="ghost"
              onClick={() => navigate({ name: 'returns', orderNumber: matchedOrder.orderNumber })}
            >
              <RotateCcw size={16} />
              Return Product
            </Button>
          </div>
        </section>
      )}
    </main>
  );
};
