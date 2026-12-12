import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Copy, Search } from 'lucide-react';
import { adminApi, ApiError } from '../../lib/api';
import { formatInr } from '../../components/ui/DesignPrimitives';
import { navigateAdmin } from '../adminRouter';
import {
  ConfirmDialog,
  EmptyState,
  Field,
  PageHeader,
  Pagination,
  SelectInput,
  StatusBadge,
  TextArea,
  TextInput,
  useAdminToast,
} from '../components/AdminUI';

const ORDER_STATUSES = [
  'PLACED',
  'PAYMENT_CONFIRMED',
  'PROCESSING',
  'PACKED',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
] as const;

interface OrderListRow {
  id: string;
  orderNumber: string;
  customerName: string | null;
  guestPhone: string | null;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  grandTotal: number;
  createdAt: string;
  _count: { items: number };
}

export const AdminOrdersPage: React.FC = () => {
  const { toast } = useAdminToast();
  const [items, setItems] = useState<OrderListRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('ALL');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
        status,
        ...(q.trim() ? { q: q.trim() } : {}),
        ...(from ? { from } : {}),
        ...(to ? { to } : {}),
      });
      const res = await adminApi.get<{ items: OrderListRow[]; totalPages: number }>(
        `/admin/orders?${params.toString()}`
      );
      setItems(res.items);
      setTotalPages(res.totalPages);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Failed to load orders', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, status, q, from, to]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Orders"
        subtitle="Track fulfilment, update courier tracking IDs, and manage cancellations."
      />

      <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5B6372]" />
          <TextInput
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Order no., name, phone..."
            className="pl-10"
          />
        </div>
        <SelectInput
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="ALL">All Statuses</option>
          {[...ORDER_STATUSES, 'CANCELLED'].map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, ' ')}
            </option>
          ))}
        </SelectInput>
        <TextInput
          type="date"
          value={from}
          onChange={(e) => {
            setFrom(e.target.value);
            setPage(1);
          }}
          aria-label="From date"
        />
        <TextInput
          type="date"
          value={to}
          onChange={(e) => {
            setTo(e.target.value);
            setPage(1);
          }}
          aria-label="To date"
        />
      </div>

      {loading ? (
        <div className="h-64 rounded-[12px] bg-[#E5E1D8]/50 animate-pulse" />
      ) : items.length === 0 ? (
        <EmptyState
          title="No orders found"
          description="Customer orders placed from checkout will appear here."
        />
      ) : (
        <>
          <div className="hidden md:block bg-white rounded-[12px] border border-[#E5E1D8] overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF8F5] border-b border-[#E5E1D8] text-xs uppercase text-[#5B6372]">
                <tr>
                  <th className="p-3.5">Order</th>
                  <th className="p-3.5">Customer</th>
                  <th className="p-3.5">Items</th>
                  <th className="p-3.5">Payment</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E1D8]">
                {items.map((o) => (
                  <tr
                    key={o.id}
                    onClick={() => navigateAdmin(`/admin/orders/${o.id}`)}
                    className="hover:bg-[#FAF8F5] cursor-pointer"
                  >
                    <td className="p-3.5 font-bold text-[#2456E6] tabular-nums">
                      {o.orderNumber}
                      <div className="text-xs font-normal text-[#5B6372]">
                        {o.createdAt.slice(0, 10)}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-semibold text-[#14213D]">{o.customerName || 'Guest'}</div>
                      <div className="text-xs text-[#5B6372] tabular-nums">{o.guestPhone}</div>
                    </td>
                    <td className="p-3.5 tabular-nums">{o._count.items}</td>
                    <td className="p-3.5 text-xs">
                      <div className="font-semibold">{o.paymentMethod}</div>
                      <div className="text-[#5B6372]">{o.paymentStatus}</div>
                    </td>
                    <td className="p-3.5">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="p-3.5 text-right font-heading font-extrabold tabular-nums">
                      {formatInr(o.grandTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden space-y-3">
            {items.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => navigateAdmin(`/admin/orders/${o.id}`)}
                className="w-full bg-white rounded-[12px] border border-[#E5E1D8] p-4 text-left space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-[#2456E6] tabular-nums">{o.orderNumber}</span>
                  <StatusBadge status={o.status} />
                </div>
                <div className="text-xs text-[#5B6372]">
                  {o.customerName || 'Guest'} • {o.guestPhone}
                </div>
                <div className="flex items-center justify-between text-sm pt-1">
                  <span className="text-xs text-[#5B6372]">{o.paymentMethod}</span>
                  <strong className="text-[#14213D] tabular-nums">{formatInr(o.grandTotal)}</strong>
                </div>
              </button>
            ))}
          </div>

          <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
};

interface OrderDetail {
  id: string;
  orderNumber: string;
  customerName: string | null;
  guestPhone: string | null;
  guestEmail: string | null;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  couponCode: string | null;
  subtotal: number;
  discountTotal: number;
  deliveryFee: number;
  grandTotal: number;
  shippingAddress: Record<string, string>;
  trackingNumber: string | null;
  courierName: string | null;
  courierUrl: string | null;
  adminNote: string | null;
  createdAt: string;
  items: { id: string; title: string; unitPrice: number; quantity: number; lineTotal: number }[];
}

export const AdminOrderDetailPage: React.FC<{ orderId: string }> = ({ orderId }) => {
  const { toast } = useAdminToast();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [trackingNumber, setTrackingNumber] = useState('');
  const [courierName, setCourierName] = useState('');
  const [courierUrl, setCourierUrl] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('PENDING');
  const [confirmCancel, setConfirmCancel] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminApi.get<{ order: OrderDetail }>(`/admin/orders/${orderId}`);
      setOrder(res.order);
      setTrackingNumber(res.order.trackingNumber || '');
      setCourierName(res.order.courierName || '');
      setCourierUrl(res.order.courierUrl || '');
      setAdminNote(res.order.adminNote || '');
      setPaymentStatus(res.order.paymentStatus);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not load order', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [orderId]);

  const updateOrder = async (patch: Record<string, unknown>) => {
    try {
      const res = await adminApi.patch<{ order: OrderDetail }>(`/admin/orders/${orderId}`, patch);
      setOrder(res.order);
      toast('Order updated');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Update failed', 'error');
    }
  };

  const copyWhatsAppMessage = async () => {
    if (!order) return;
    const msg = `Hello ${order.customerName || 'Customer'}, your Bellary Online order ${order.orderNumber} is now ${order.status.replace(/_/g, ' ')}.${
      order.trackingNumber ? ` Tracking ID: ${order.trackingNumber} (${order.courierName || 'Courier'}).` : ''
    } Total: ₹${order.grandTotal}.`;
    await navigator.clipboard.writeText(msg).catch(() => {});
    toast('Copied WhatsApp update message');
  };

  if (loading || !order) {
    return <div className="h-80 rounded-[12px] bg-[#E5E1D8]/50 animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigateAdmin('/admin/orders')}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2456E6] hover:underline cursor-pointer"
      >
        <ArrowLeft size={16} /> Back to Orders
      </button>

      <PageHeader
        title={`Order ${order.orderNumber}`}
        subtitle={`Placed on ${order.createdAt.slice(0, 10)} • ${order.customerName || 'Guest'} (${order.guestPhone || ''})`}
        actions={
          <>
            <button
              type="button"
              onClick={copyWhatsAppMessage}
              className="min-h-[44px] px-4 rounded-[10px] border border-[#E5E1D8] bg-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Copy size={15} /> Copy WhatsApp Update
            </button>
            {order.status !== 'CANCELLED' && (
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="min-h-[44px] px-4 rounded-[10px] bg-[#C62828] text-white text-sm font-bold cursor-pointer"
              >
                Cancel Order
              </button>
            )}
          </>
        }
      />

      {/* Status Stepper */}
      <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading font-bold text-base text-[#14213D]">Order Status Stepper</h2>
          <StatusBadge status={order.status} />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {ORDER_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => updateOrder({ status: st })}
              className={`min-h-[42px] px-2.5 py-2 rounded-[10px] border text-xs font-bold cursor-pointer transition-colors ${
                order.status === st
                  ? 'bg-[#14213D] text-[#F59E0B] border-[#14213D]'
                  : 'bg-[#FAF8F5] text-[#14213D] border-[#E5E1D8] hover:border-[#2456E6]'
              }`}
            >
              {st.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 space-y-3">
            <h2 className="font-heading font-bold text-base text-[#14213D]">Items Ordered</h2>
            <div className="divide-y divide-[#E5E1D8]">
              {order.items.map((i) => (
                <div key={i.id} className="py-2.5 flex justify-between text-sm">
                  <span>
                    {i.title} × <strong>{i.quantity}</strong>
                  </span>
                  <span className="font-bold tabular-nums">{formatInr(i.lineTotal)}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-[#E5E1D8] pt-3 space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-[#5B6372]">Subtotal</span>
                <span className="tabular-nums">{formatInr(order.subtotal)}</span>
              </div>
              {order.discountTotal > 0 && (
                <div className="flex justify-between text-[#137A46]">
                  <span>Discount {order.couponCode ? `(${order.couponCode})` : ''}</span>
                  <span className="tabular-nums">-{formatInr(order.discountTotal)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#5B6372]">Delivery</span>
                <span className="tabular-nums">{formatInr(order.deliveryFee)}</span>
              </div>
              <div className="flex justify-between font-heading font-extrabold text-lg pt-1">
                <span>Total</span>
                <span className="tabular-nums">{formatInr(order.grandTotal)}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 space-y-1.5 text-sm">
            <h2 className="font-heading font-bold text-base text-[#14213D] mb-2">Delivery Address</h2>
            <div className="font-semibold">{order.shippingAddress?.fullName || order.customerName}</div>
            <div>{order.shippingAddress?.addressLine1}</div>
            <div>
              {order.shippingAddress?.city}, {order.shippingAddress?.state} - {order.shippingAddress?.pinCode}
            </div>
            <div className="text-[#5B6372]">Phone: {order.shippingAddress?.phone || order.guestPhone}</div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-[12px] border border-[#E5E1D8] p-5 space-y-4 h-fit">
          <h2 className="font-heading font-bold text-base text-[#14213D]">Courier &amp; Payment</h2>
          <Field label="Payment Status">
            <SelectInput value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}>
              <option value="PENDING">PENDING</option>
              <option value="PAID">PAID</option>
              <option value="FAILED">FAILED</option>
              <option value="REFUNDED">REFUNDED</option>
            </SelectInput>
          </Field>
          <Field label="Courier Name">
            <TextInput value={courierName} onChange={(e) => setCourierName(e.target.value)} />
          </Field>
          <Field label="Tracking Number">
            <TextInput value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} />
          </Field>
          <Field label="Courier Tracking URL">
            <TextInput value={courierUrl} onChange={(e) => setCourierUrl(e.target.value)} placeholder="https://..." />
          </Field>
          <Field label="Internal Admin Note">
            <TextArea rows={2} value={adminNote} onChange={(e) => setAdminNote(e.target.value)} />
          </Field>
          <button
            type="button"
            onClick={() =>
              updateOrder({
                paymentStatus,
                courierName: courierName || null,
                trackingNumber: trackingNumber || null,
                courierUrl: courierUrl || null,
                adminNote: adminNote || null,
              })
            }
            className="w-full min-h-[44px] rounded-[10px] bg-[#F59E0B] text-[#14213D] font-bold text-sm cursor-pointer"
          >
            Save Tracking &amp; Notes
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel This Order?"
        message="Cancelling will automatically restore ordered item quantities back to stock."
        confirmLabel="Yes, Cancel Order"
        danger
        onConfirm={() => {
          setConfirmCancel(false);
          updateOrder({ status: 'CANCELLED' });
        }}
        onCancel={() => setConfirmCancel(false)}
      />
    </div>
  );
};
