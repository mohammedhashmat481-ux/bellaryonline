import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { adminApi, ApiError } from '../../lib/api';
import { formatInr } from '../../components/ui/DesignPrimitives';
import {
  EmptyState,
  Field,
  MoneyInput,
  NumberInput,
  PageHeader,
  SelectInput,
  StatusBadge,
  TextArea,
  TextInput,
  Toggle,
  useAdminToast,
} from '../components/AdminUI';

interface AdminBookingRow {
  id: string;
  referenceNo: string;
  serviceName: string;
  customerName: string | null;
  phone: string | null;
  address: string | null;
  priceInr: number | null;
  slotStart: string;
  status: string;
  adminNote: string | null;
}

interface AdminServiceRow {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  priceInr: number;
  durationMins: number;
  dailyCapacityPerSlot: number;
  isActive: boolean;
}

export const AdminBookingsPage: React.FC = () => {
  const { toast } = useAdminToast();
  const [tab, setTab] = useState<'bookings' | 'services'>('bookings');
  const [bookings, setBookings] = useState<AdminBookingRow[]>([]);
  const [services, setServices] = useState<AdminServiceRow[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');

  const [srvName, setSrvName] = useState('');
  const [srvPrice, setSrvPrice] = useState('499');
  const [srvMins, setSrvMins] = useState('60');
  const [srvCap, setSrvCap] = useState('2');

  const loadBookings = () => {
    const params = new URLSearchParams({
      status: statusFilter,
      ...(dateFilter ? { date: dateFilter } : {}),
    });
    adminApi
      .get<{ items: AdminBookingRow[] }>(`/admin/bookings?${params.toString()}`)
      .then((res) => setBookings(res.items))
      .catch((err) => toast(err instanceof ApiError ? err.message : 'Failed to load bookings', 'error'));
  };

  const loadServices = () => {
    adminApi
      .get<{ services: AdminServiceRow[] }>('/admin/services')
      .then((res) => setServices(res.services))
      .catch(() => {});
  };

  useEffect(() => {
    loadBookings();
  }, [statusFilter, dateFilter]);

  useEffect(() => {
    loadServices();
  }, []);

  const updateBooking = async (id: string, patch: Record<string, unknown>) => {
    try {
      await adminApi.patch(`/admin/bookings/${id}`, patch);
      toast('Booking updated');
      loadBookings();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Update failed', 'error');
    }
  };

  const addService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!srvName.trim()) return;
    try {
      await adminApi.post('/admin/services', {
        name: srvName.trim(),
        priceInr: Number(srvPrice) || 0,
        durationMins: Number(srvMins) || 60,
        dailyCapacityPerSlot: Number(srvCap) || 2,
        isActive: true,
      });
      setSrvName('');
      toast('Service added');
      loadServices();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not add service', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Bookings & Services"
        subtitle="Manage customer appointments and configurable home services."
        actions={
          <div className="flex rounded-[10px] border border-[#E5E1D8] bg-white p-1">
            <button
              type="button"
              onClick={() => setTab('bookings')}
              className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                tab === 'bookings' ? 'bg-[#14213D] text-white' : 'text-[#5B6372]'
              }`}
            >
              Bookings
            </button>
            <button
              type="button"
              onClick={() => setTab('services')}
              className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                tab === 'services' ? 'bg-[#14213D] text-white' : 'text-[#5B6372]'
              }`}
            >
              Services ({services.length})
            </button>
          </div>
        }
      />

      {tab === 'bookings' ? (
        <>
          <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SelectInput value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">All Statuses</option>
              {['PENDING', 'CONFIRMED', 'RESCHEDULED', 'COMPLETED', 'CANCELLED'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </SelectInput>
            <TextInput type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
          </div>

          {bookings.length === 0 ? (
            <EmptyState
              title="No bookings yet"
              description="Customer service bookings will appear here."
            />
          ) : (
            <div className="space-y-3">
              {bookings.map((b) => (
                <div
                  key={b.id}
                  className="bg-white rounded-[12px] border border-[#E5E1D8] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#2456E6]">{b.referenceNo}</span>
                      <StatusBadge status={b.status} />
                    </div>
                    <div className="font-heading font-bold text-base text-[#14213D]">{b.serviceName}</div>
                    <div className="text-xs text-[#5B6372]">
                      {b.slotStart.slice(0, 16).replace('T', ' ')} • {b.customerName} ({b.phone}) • {b.address}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <SelectInput
                      value={b.status}
                      onChange={(e) => updateBooking(b.id, { status: e.target.value })}
                      className="!w-40"
                    >
                      {['PENDING', 'CONFIRMED', 'RESCHEDULED', 'COMPLETED', 'CANCELLED'].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </SelectInput>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={addService}
            className="lg:col-span-5 bg-white rounded-[12px] border border-[#E5E1D8] p-5 space-y-3 h-fit"
          >
            <h2 className="font-heading font-bold text-base text-[#14213D]">Add Bookable Service</h2>
            <Field label="Service Name" required>
              <TextInput value={srvName} onChange={(e) => setSrvName(e.target.value)} placeholder="e.g. Washing Machine Check" />
            </Field>
            <div className="grid grid-cols-3 gap-2">
              <Field label="Price">
                <MoneyInput value={srvPrice} onChange={(e) => setSrvPrice(e.target.value)} />
              </Field>
              <Field label="Mins">
                <NumberInput value={srvMins} onChange={(e) => setSrvMins(e.target.value)} />
              </Field>
              <Field label="Slots/hr">
                <NumberInput value={srvCap} onChange={(e) => setSrvCap(e.target.value)} />
              </Field>
            </div>
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-[10px] bg-[#F59E0B] text-[#14213D] font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus size={16} /> Add Service
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {services.map((s) => (
              <div
                key={s.id}
                className="bg-white rounded-[12px] border border-[#E5E1D8] p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="font-heading font-bold text-sm text-[#14213D]">{s.name}</div>
                  <div className="text-xs text-[#5B6372]">
                    {formatInr(s.priceInr)} • {s.durationMins} mins • Capacity {s.dailyCapacityPerSlot}/slot
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Toggle
                    checked={s.isActive}
                    onChange={async (val) => {
                      await adminApi.put(`/admin/services/${s.id}`, { ...s, isActive: val });
                      loadServices();
                    }}
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await adminApi.delete(`/admin/services/${s.id}`);
                      loadServices();
                    }}
                    className="p-2 text-[#C62828] cursor-pointer"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const RETURN_STATUSES = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'APPROVED',
  'REJECTED',
  'PICKUP_IN_PROGRESS',
  'RETURNED',
  'REFUND_PROCESSING',
  'REFUND_COMPLETED',
] as const;

interface ReturnRow {
  id: string;
  referenceNo: string;
  productName: string | null;
  quantity: number;
  reason: string;
  description: string | null;
  status: string;
  adminNote: string | null;
  refundAmount: number | null;
  createdAt: string;
  order: { orderNumber: string; customerName: string | null; guestPhone: string | null; grandTotal: number };
}

export const AdminReturnsPage: React.FC = () => {
  const { toast } = useAdminToast();
  const [items, setItems] = useState<ReturnRow[]>([]);
  const [selected, setSelected] = useState<ReturnRow | null>(null);
  const [status, setStatus] = useState('SUBMITTED');
  const [refundAmount, setRefundAmount] = useState('');
  const [adminNote, setAdminNote] = useState('');

  const load = () => {
    adminApi
      .get<{ items: ReturnRow[] }>('/admin/returns')
      .then((res) => setItems(res.items))
      .catch((err) => toast(err instanceof ApiError ? err.message : 'Failed to load returns', 'error'));
  };

  useEffect(() => {
    load();
  }, []);

  const openDetail = (r: ReturnRow) => {
    setSelected(r);
    setStatus(r.status);
    setRefundAmount(r.refundAmount !== null ? String(r.refundAmount) : '');
    setAdminNote(r.adminNote || '');
  };

  const saveDetail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    try {
      await adminApi.patch(`/admin/returns/${selected.id}`, {
        status,
        refundAmount: refundAmount ? Number(refundAmount) : null,
        adminNote: adminNote || null,
      });
      toast('Return request updated');
      setSelected(null);
      load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Failed to update return', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Returns & Refunds"
        subtitle="Review return requests, approve pickups, and record refunds."
      />

      {items.length === 0 ? (
        <EmptyState
          title="No return requests"
          description="Return requests submitted by customers will appear here for review."
        />
      ) : (
        <div className="space-y-3">
          {items.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => openDetail(r)}
              className="w-full bg-white rounded-[12px] border border-[#E5E1D8] p-4 flex flex-wrap items-center justify-between gap-3 text-left hover:border-[#2456E6] cursor-pointer"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#2456E6]">{r.referenceNo}</span>
                  <StatusBadge status={r.status} />
                </div>
                <div className="font-heading font-bold text-sm text-[#14213D] mt-1">
                  {r.productName || 'Item'} × {r.quantity}
                </div>
                <div className="text-xs text-[#5B6372]">
                  Order {r.order.orderNumber} • {r.reason} • {r.order.guestPhone}
                </div>
              </div>
              {r.refundAmount !== null && (
                <strong className="text-sm text-[#137A46] tabular-nums">
                  Refund: {formatInr(r.refundAmount)}
                </strong>
              )}
            </button>
          ))}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-[#14213D]/50" onClick={() => setSelected(null)} />
          <form
            onSubmit={saveDetail}
            className="relative w-full max-w-md bg-white h-full p-6 overflow-y-auto space-y-4 shadow-2xl"
          >
            <h2 className="font-heading font-bold text-lg text-[#14213D]">
              Return {selected.referenceNo}
            </h2>
            <p className="text-sm text-[#5B6372]">{selected.description}</p>
            <Field label="Status">
              <SelectInput value={status} onChange={(e) => setStatus(e.target.value)}>
                {RETURN_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.replace(/_/g, ' ')}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Refund Amount (₹)">
              <MoneyInput value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} />
            </Field>
            <Field label="Review Note">
              <TextArea rows={3} value={adminNote} onChange={(e) => setAdminNote(e.target.value)} />
            </Field>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="flex-1 min-h-[44px] rounded-[10px] border border-[#E5E1D8] text-sm font-semibold"
              >
                Close
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-[10px] bg-[#F59E0B] text-[#14213D] text-sm font-bold"
              >
                Save Update
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
