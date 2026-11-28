import React, { useState } from 'react';
import { CheckCircle2, ExternalLink, Package, RotateCcw, Search, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { OrderTimelineStage } from '../types/store';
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
  const [orderInput, setOrderInput] = useState(initialOrderNumber ?? orders[0]?.orderNumber ?? 'BO-2026-481920');
  const [phoneInput, setPhoneInput] = useState(orders[0]?.phone ?? '9876543210');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [verifiedOrderNo, setVerifiedOrderNo] = useState<string | null>(
    initialOrderNumber ?? orders[0]?.orderNumber ?? null
  );

  const matchedOrder = orders.find((o) => o.orderNumber === verifiedOrderNo);

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    const found = orders.find(
      (o) =>
        o.orderNumber.toLowerCase() === orderInput.trim().toLowerCase() &&
        o.phone === phoneInput.trim()
    );
    if (!found) {
      setVerifiedOrderNo(null);
      setLookupError(
        'No matching order found for this Order Number and Mobile Number. Check your confirmation SMS/email.'
      );
      return;
    }
    setVerifiedOrderNo(found.orderNumber);
  };

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 pb-20">
      <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 sm:p-7 shadow-[var(--shadow-soft)] space-y-4">
        <div className="flex items-center gap-2.5">
          <Truck size={22} className="text-[#2456E6]" />
          <h1 className="font-heading font-extrabold text-2xl text-[#14213D]">Track My Order</h1>
        </div>
        <p className="text-sm text-[#5B6372]">
          Guests verify orders securely using your Order Number and 10-digit Mobile Number.
        </p>

        <form onSubmit={handleVerify} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={orderInput}
            onChange={(e) => setOrderInput(e.target.value)}
            placeholder="Order Number (e.g. BO-2026-481920)"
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
          <Button type="submit" variant="primary">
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
            <Badge tone="success">{STAGES[matchedOrder.currentStageIndex]}</Badge>
          </div>

          {/* 7-Stage Visual Timeline */}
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
                <strong className="text-[#14213D]">{matchedOrder.courierName}</strong> • Tracking ID:{' '}
                <code className="font-mono font-bold">{matchedOrder.trackingNumber}</code>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2456E6]">
                Courier Link Ready <ExternalLink size={13} />
              </span>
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
