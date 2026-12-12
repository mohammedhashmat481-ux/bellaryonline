import React, { useState } from 'react';
import { CheckCircle2, RotateCcw, Search, Upload } from 'lucide-react';
import { apiGet, apiPost, ApiError } from '../lib/api';
import { useStore } from '../context/StoreContext';
import { CustomerOrder } from '../types/store';
import { Badge, Button } from '../components/ui/DesignPrimitives';

const RETURN_REASONS = [
  'Damaged or defective item',
  'Wrong item or size delivered',
  'Missing parts or accessories',
  'Quality not as expected',
];

export const ReturnsPage: React.FC<{ initialOrderNumber?: string }> = ({ initialOrderNumber }) => {
  const { orders, returns, submitReturn, showToast } = useStore();
  const [orderNumberInput, setOrderNumberInput] = useState(
    initialOrderNumber ?? orders[0]?.orderNumber ?? ''
  );
  const [phoneInput, setPhoneInput] = useState(orders[0]?.phone ?? '');
  const [loadedOrder, setLoadedOrder] = useState<CustomerOrder | null>(
    () => orders.find((o) => o.orderNumber === initialOrderNumber) ?? orders[0] ?? null
  );
  const [selectedProductId, setSelectedProductId] = useState(
    loadedOrder?.items[0]?.productId ?? ''
  );
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState(RETURN_REASONS[0]);
  const [description, setDescription] = useState('');
  const [photoNames, setPhotoNames] = useState<string[]>([]);
  const [lookingUp, setLookingUp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const selectedItem =
    loadedOrder?.items.find((i) => i.productId === selectedProductId) ?? loadedOrder?.items[0];

  const handleFindOrder = async () => {
    setError(null);
    const ord = orderNumberInput.trim();
    const ph = phoneInput.trim();
    if (!ord || !/^\d{10}$/.test(ph)) {
      setError('Enter your Order Number and 10-digit Mobile Number to find items.');
      return;
    }
    setLookingUp(true);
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
          items: { productId: string; variantId?: string | null; title: string; unitPrice: number; quantity: number }[];
        };
      }>(`/orders/track?orderNumber=${encodeURIComponent(ord)}&phone=${encodeURIComponent(ph)}`);

      const found: CustomerOrder = {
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
      };
      setLoadedOrder(found);
      setSelectedProductId(found.items[0]?.productId ?? '');
    } catch (err) {
      setLoadedOrder(null);
      setError(err instanceof ApiError ? err.message : 'Order not found.');
    } finally {
      setLookingUp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!loadedOrder || !selectedItem) {
      return setError('Find a valid order first.');
    }
    if (description.trim().length < 5) {
      return setError('Please add a short description of the issue.');
    }

    setSubmitting(true);
    try {
      const res = await apiPost<{
        referenceNo: string;
        orderNumber: string;
        productName: string;
        quantity: number;
        reason: string;
        status: string;
        createdAt: string;
      }>('/returns', {
        orderNumber: loadedOrder.orderNumber,
        phone: loadedOrder.phone,
        productId: selectedItem.productId,
        quantity,
        reason,
        description: description.trim(),
        photoUrls: photoNames,
      });

      submitReturn({
        referenceNo: res.referenceNo,
        orderNumber: res.orderNumber,
        productId: selectedItem.productId,
        productName: res.productName || selectedItem.title,
        quantity: res.quantity,
        reason: res.reason,
        description: description.trim(),
        status: 'Submitted',
        createdAt: res.createdAt,
      });
      setSubmittedRef(res.referenceNo);
      setDescription('');
      showToast(`Return request submitted (${res.referenceNo})`);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Could not submit return request. Check your connection.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8 pb-20">
      <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 sm:p-7 shadow-[var(--shadow-soft)] space-y-2">
        <div className="flex items-center gap-2 text-[#2456E6] font-bold text-xs uppercase tracking-wider">
          <RotateCcw size={15} />
          Returns &amp; Refunds
        </div>
        <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-[#14213D]">
          Return a Product
        </h1>
        <p className="text-sm text-[#5B6372]">
          Steps: Find Order → Product → Quantity → Reason → Description → Photos → Submit → Reference Number.
        </p>
      </div>

      {submittedRef && (
        <div className="bg-[#137A46]/10 border border-[#137A46]/30 rounded-[12px] p-5 flex items-center gap-3 text-[#137A46]">
          <CheckCircle2 size={24} className="shrink-0" />
          <div>
            <div className="font-heading font-bold">Return Request Submitted • {submittedRef}</div>
            <p className="text-sm">Status: Submitted (awaiting authorised review).</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white rounded-[12px] border border-[#E5E1D8] p-5 sm:p-7 shadow-[var(--shadow-soft)] space-y-4"
        >
          {error && (
            <div className="p-3 rounded-[10px] bg-[#C62828]/10 text-[#C62828] text-sm font-medium">{error}</div>
          )}

          <div className="space-y-2">
            <label className="block text-sm font-bold text-[#14213D]">1. Find Your Order</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={orderNumberInput}
                onChange={(e) => setOrderNumberInput(e.target.value)}
                placeholder="Order No. (BO-...)"
                className="h-12 px-3 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm font-semibold"
              />
              <input
                type="tel"
                maxLength={10}
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, ''))}
                placeholder="10-Digit Mobile"
                className="h-12 px-3 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm font-semibold tabular-nums"
              />
              <Button type="button" variant="primary" isLoading={lookingUp} onClick={handleFindOrder}>
                <Search size={16} />
                Find
              </Button>
            </div>
          </div>

          {loadedOrder && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-sm font-bold text-[#14213D] mb-1">2. Product</label>
                <select
                  value={selectedItem?.productId ?? ''}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="w-full h-12 px-3 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm font-semibold"
                >
                  {loadedOrder.items.map((item, idx) => (
                    <option key={`${item.productId}-${idx}`} value={item.productId}>
                      {item.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-[#14213D] mb-1">3. Quantity</label>
                <input
                  type="number"
                  min={1}
                  max={selectedItem?.quantity ?? 1}
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="w-full h-12 px-3 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm font-semibold tabular-nums"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-bold text-[#14213D] mb-1">4. Reason for Return</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full h-12 px-3 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm font-semibold"
            >
              {RETURN_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-bold text-[#14213D] mb-1">5. Short Description *</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what happened so our team can approve quickly..."
              className="w-full p-3 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-[#14213D] mb-1">6. Upload Photos (optional)</label>
            <label className="flex items-center justify-center gap-2 h-12 px-4 rounded-[10px] border border-dashed border-[#2456E6] bg-[#2456E6]/5 text-sm font-semibold text-[#2456E6] cursor-pointer">
              <Upload size={16} />
              {photoNames.length > 0 ? `${photoNames.length} photo(s) attached` : 'Attach product photos'}
              <input
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  setPhotoNames(Array.from(e.target.files ?? []).map((f) => f.name))
                }
              />
            </label>
          </div>

          <Button type="submit" variant="buy" fullWidth isLoading={submitting} disabled={!loadedOrder}>
            Submit Return Request
          </Button>
        </form>

        <aside className="lg:col-span-5 bg-white rounded-[12px] border border-[#E5E1D8] p-5 shadow-[var(--shadow-soft)] space-y-4">
          <h2 className="font-heading font-bold text-lg text-[#14213D]">Return &amp; Refund Status</h2>
          {returns.length === 0 ? (
            <p className="text-sm text-[#5B6372]">No return requests submitted on this device yet.</p>
          ) : (
            <div className="space-y-3">
              {returns.map((r) => (
                <div key={r.referenceNo} className="p-4 rounded-[10px] bg-[#FAF8F5] border border-[#E5E1D8] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[#14213D]">{r.referenceNo}</span>
                    <Badge tone="amber">{r.status}</Badge>
                  </div>
                  <div className="text-sm font-bold text-[#14213D]">{r.productName}</div>
                  <div className="text-xs text-[#5B6372]">
                    Order {r.orderNumber} • Qty {r.quantity} • {r.reason}
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </main>
  );
};
