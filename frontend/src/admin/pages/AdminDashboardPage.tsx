import React, { useEffect, useState } from 'react';
import { Megaphone, Plus, Tag } from 'lucide-react';
import { adminApi, ApiError } from '../../lib/api';
import { formatInr } from '../../components/ui/DesignPrimitives';
import { navigateAdmin } from '../adminRouter';
import { PageHeader, StatCard, StatusBadge, useAdminToast } from '../components/AdminUI';

interface DashboardData {
  stats: {
    activeProducts: number;
    lowStockProducts: number;
    todaysOrders: number;
    revenue30Days: number;
    pendingReturns: number;
    upcomingBookings: number;
  };
  recentOrders: {
    id: string;
    orderNumber: string;
    customerName: string | null;
    guestPhone: string | null;
    status: string;
    paymentMethod: string;
    grandTotal: number;
    createdAt: string;
  }[];
}

export const AdminDashboardPage: React.FC = () => {
  const { toast } = useAdminToast();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .get<DashboardData>('/admin/dashboard')
      .then(setData)
      .catch((err) => toast(err instanceof ApiError ? err.message : 'Failed to load dashboard', 'error'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Store Overview"
        subtitle="Real-time snapshot of your Bellary Online catalogue, orders, bookings, and returns."
        actions={
          <>
            <button
              type="button"
              onClick={() => navigateAdmin('/admin/products/new')}
              className="min-h-[44px] px-4 rounded-[10px] bg-[#F59E0B] hover:bg-[#D98806] text-[#14213D] font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus size={17} /> Add Product
            </button>
            <button
              type="button"
              onClick={() => navigateAdmin('/admin/home-ads')}
              className="min-h-[44px] px-4 rounded-[10px] bg-white border border-[#E5E1D8] hover:border-[#14213D] text-[#14213D] font-semibold text-sm inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Megaphone size={16} /> Add Home Ad
            </button>
            <button
              type="button"
              onClick={() => navigateAdmin('/admin/offers')}
              className="min-h-[44px] px-4 rounded-[10px] bg-white border border-[#E5E1D8] hover:border-[#14213D] text-[#14213D] font-semibold text-sm inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Tag size={16} /> Create Coupon
            </button>
          </>
        }
      />

      {loading || !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-28 rounded-[12px] bg-[#E5E1D8]/60" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <StatCard
              label="Active Products"
              value={data.stats.activeProducts}
              tone="navy"
              hint="Manage catalogue →"
              onClick={() => navigateAdmin('/admin/products')}
            />
            <StatCard
              label="Low Stock Alerts"
              value={data.stats.lowStockProducts}
              tone={data.stats.lowStockProducts > 0 ? 'red' : 'green'}
              hint="View low-stock items →"
              onClick={() => navigateAdmin('/admin/products?lowStock=1')}
            />
            <StatCard
              label="Today's Orders"
              value={data.stats.todaysOrders}
              tone="amber"
              hint="Open orders →"
              onClick={() => navigateAdmin('/admin/orders')}
            />
            <StatCard
              label="Last 30 Days Revenue"
              value={formatInr(data.stats.revenue30Days)}
              tone="green"
            />
            <StatCard
              label="Pending Returns"
              value={data.stats.pendingReturns}
              tone={data.stats.pendingReturns > 0 ? 'amber' : 'navy'}
              hint="Review returns →"
              onClick={() => navigateAdmin('/admin/returns')}
            />
            <StatCard
              label="Upcoming Bookings"
              value={data.stats.upcomingBookings}
              tone="navy"
              hint="View schedule →"
              onClick={() => navigateAdmin('/admin/bookings')}
            />
          </div>

          <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading font-bold text-lg text-[#14213D]">Recent Orders</h2>
              <button
                type="button"
                onClick={() => navigateAdmin('/admin/orders')}
                className="text-xs font-bold text-[#2456E6] hover:underline cursor-pointer"
              >
                View All Orders
              </button>
            </div>

            {data.recentOrders.length === 0 ? (
              <p className="text-sm text-[#5B6372]">No orders yet.</p>
            ) : (
              <div className="divide-y divide-[#E5E1D8]">
                {data.recentOrders.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => navigateAdmin(`/admin/orders/${o.id}`)}
                    className="w-full py-3 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-[#FAF8F5] px-2 rounded-lg cursor-pointer"
                  >
                    <div>
                      <div className="font-heading font-bold text-sm text-[#14213D] tabular-nums">
                        {o.orderNumber}
                      </div>
                      <div className="text-xs text-[#5B6372]">
                        {o.customerName || 'Shopper'} • {o.guestPhone || ''} • {o.paymentMethod}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={o.status} />
                      <span className="font-heading font-extrabold text-sm text-[#14213D] tabular-nums">
                        {formatInr(o.grandTotal)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
