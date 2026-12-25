import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { BrandMark, BrandWordmark } from '../../components/brand/BrandLogo';
import {
  BarChart3,
  Boxes,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Package,
  RotateCcw,
  Settings,
  ShoppingBag,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import { AdminRoute, navigateAdmin } from '../adminRouter';

/* ---------------- TOAST CONTEXT ---------------- */
interface ToastItem {
  id: number;
  tone: 'success' | 'error';
  message: string;
}

const AdminToastCtx = createContext<{
  toast: (message: string, tone?: 'success' | 'error') => void;
} | null>(null);

export const AdminToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<ToastItem[]>([]);
  const toast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    const id = Date.now() + Math.random();
    setItems((prev) => [...prev.slice(-3), { id, tone, message }]);
    window.setTimeout(() => {
      setItems((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const ctxValue = useMemo(() => ({ toast }), [toast]);

  return (
    <AdminToastCtx.Provider value={ctxValue}>
      {children}
      <div className="fixed top-4 right-4 z-50 space-y-2 max-w-[calc(100vw-2rem)] sm:max-w-sm">
        {items.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`px-4 py-3 rounded-[10px] text-sm font-semibold shadow-lg text-white ${
              t.tone === 'error' ? 'bg-[#C62828]' : 'bg-[#137A46]'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </AdminToastCtx.Provider>
  );
};

export function useAdminToast() {
  const ctx = useContext(AdminToastCtx);
  if (!ctx) throw new Error('useAdminToast must be used inside AdminToastProvider');
  return ctx;
}

/* ---------------- FORM CONTROLS ---------------- */
export const Field: React.FC<{
  label: string;
  helper?: string;
  required?: boolean;
  children: React.ReactNode;
}> = ({ label, helper, required, children }) => (
  <div className="space-y-1.5 min-w-0">
    <label className="block text-sm font-semibold text-[#14213D]">
      {label}
      {required && <span className="text-[#C62828] ml-0.5">*</span>}
    </label>
    {children}
    {helper && <p className="text-xs text-[#5B6372]">{helper}</p>}
  </div>
);

export const TextInput: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({
  className = '',
  ...props
}) => (
  <input
    {...props}
    className={`w-full min-h-[44px] px-3.5 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm text-[#1F2430] placeholder:text-[#5B6372] focus:bg-white focus:border-[#2456E6] focus:outline-none ${className}`}
  />
);

export const NumberInput: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({
  className = '',
  ...props
}) => (
  <input
    type="number"
    {...props}
    className={`w-full min-h-[44px] px-3.5 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm text-[#1F2430] tabular-nums focus:bg-white focus:border-[#2456E6] focus:outline-none ${className}`}
  />
);

export const MoneyInput: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({
  className = '',
  ...props
}) => (
  <div className="relative">
    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#5B6372] pointer-events-none">
      ₹
    </span>
    <input
      type="number"
      step="1"
      min="0"
      {...props}
      className={`w-full min-h-[44px] pl-8 pr-3.5 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm font-semibold text-[#14213D] tabular-nums focus:bg-white focus:border-[#2456E6] focus:outline-none ${className}`}
    />
  </div>
);

export const SelectInput: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = ({
  className = '',
  children,
  ...props
}) => (
  <select
    {...props}
    className={`w-full min-h-[44px] px-3.5 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm font-medium text-[#1F2430] focus:bg-white focus:border-[#2456E6] focus:outline-none ${className}`}
  >
    {children}
  </select>
);

export const TextArea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = ({
  className = '',
  ...props
}) => (
  <textarea
    {...props}
    className={`w-full p-3.5 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm text-[#1F2430] focus:bg-white focus:border-[#2456E6] focus:outline-none ${className}`}
  />
);

export const Toggle: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
}> = ({ checked, onChange, label, description, disabled }) => (
  <div className="flex items-center justify-between gap-3">
    {(label || description) && (
      <div className="min-w-0">
        {label && <div className="text-sm font-semibold text-[#14213D]">{label}</div>}
        {description && <div className="text-xs text-[#5B6372]">{description}</div>}
      </div>
    )}
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label || 'Toggle setting'}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
        checked ? 'bg-[#137A46]' : 'bg-[#D0CBC0]'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);

/* ---------------- DISPLAY PRIMITIVES ---------------- */
export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
    <div className="min-w-0">
      <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-[#14213D]">{title}</h1>
      {subtitle && <p className="text-sm text-[#5B6372] mt-0.5">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
  </div>
);

export const StatCard: React.FC<{
  label: string;
  value: string | number;
  hint?: string;
  tone?: 'navy' | 'amber' | 'green' | 'red';
  onClick?: () => void;
}> = ({ label, value, hint, tone = 'navy', onClick }) => {
  const accent =
    tone === 'amber'
      ? 'border-l-4 border-l-[#F59E0B]'
      : tone === 'green'
      ? 'border-l-4 border-l-[#137A46]'
      : tone === 'red'
      ? 'border-l-4 border-l-[#C62828]'
      : 'border-l-4 border-l-[#14213D]';
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`bg-white rounded-[12px] border border-[#E5E1D8] ${accent} p-4 sm:p-5 text-left shadow-2xs ${
        onClick ? 'hover:shadow-md cursor-pointer transition-shadow w-full' : ''
      }`}
    >
      <div className="text-xs font-semibold text-[#5B6372] uppercase tracking-wider">{label}</div>
      <div className="font-heading font-extrabold text-2xl sm:text-3xl text-[#14213D] mt-1 tabular-nums">
        {value}
      </div>
      {hint && <div className="text-xs text-[#2456E6] font-medium mt-1">{hint}</div>}
    </Wrapper>
  );
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const s = status.toUpperCase();
  const cls =
    s.includes('DELIVERED') || s.includes('CONFIRMED') || s.includes('COMPLETED') || s === 'PAID' || s === 'ACTIVE'
      ? 'bg-[#137A46]/12 text-[#137A46]'
      : s.includes('CANCEL') || s.includes('REJECT') || s.includes('FAILED') || s === 'ARCHIVED'
      ? 'bg-[#C62828]/12 text-[#C62828]'
      : s.includes('SHIPPED') || s.includes('PROCESSING') || s.includes('APPROVED')
      ? 'bg-[#2456E6]/12 text-[#2456E6]'
      : 'bg-[#F59E0B]/20 text-[#14213D]';
  return (
    <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap ${cls}`}>
      {status.replace(/_/g, ' ')}
    </span>
  );
};

export const Pagination: React.FC<{
  page: number;
  totalPages: number;
  onChange: (p: number) => void;
}> = ({ page, totalPages, onChange }) => {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-3 pt-4">
      <span className="text-xs sm:text-sm text-[#5B6372] tabular-nums">
        Page <strong>{page}</strong> of <strong>{totalPages}</strong>
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="min-h-[40px] px-3 rounded-[10px] border border-[#E5E1D8] bg-white text-sm font-semibold text-[#14213D] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
        >
          <ChevronLeft size={16} /> Prev
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          className="min-h-[40px] px-3 rounded-[10px] border border-[#E5E1D8] bg-white text-sm font-semibold text-[#14213D] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
        >
          Next <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-10 text-center space-y-3">
    <h3 className="font-heading font-bold text-lg text-[#14213D]">{title}</h3>
    <p className="text-sm text-[#5B6372] max-w-md mx-auto">{description}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="min-h-[44px] px-5 rounded-[10px] bg-[#F59E0B] text-[#14213D] font-bold text-sm hover:bg-[#D98806] cursor-pointer"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, message, confirmLabel = 'Confirm', danger, onConfirm, onCancel }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-[#14213D]/55" onClick={onCancel} />
      <div className="relative w-full max-w-md bg-white rounded-[12px] border border-[#E5E1D8] p-6 shadow-xl space-y-4">
        <h3 className="font-heading font-bold text-lg text-[#14213D]">{title}</h3>
        <p className="text-sm text-[#5B6372]">{message}</p>
        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] px-4 rounded-[10px] border border-[#E5E1D8] text-sm font-semibold text-[#14213D] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[44px] px-4 rounded-[10px] text-sm font-bold text-white cursor-pointer ${
              danger ? 'bg-[#C62828] hover:bg-[#a61f1f]' : 'bg-[#14213D] hover:bg-[#1E3158]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- ADMIN LAYOUT SHELL ---------------- */
export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: 'ADMIN' | 'STAFF' | 'CUSTOMER';
}

export const AdminLayout: React.FC<{
  route: AdminRoute;
  user: AdminUser;
  onLogout: () => void;
  children: React.ReactNode;
}> = ({ route, user, onLogout, children }) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems: {
    label: string;
    path: string;
    active: boolean;
    icon: React.ComponentType<{ size?: number }>;
    adminOnly?: boolean;
  }[] = [
    { label: 'Dashboard', path: '/admin', active: route.page === 'dashboard', icon: LayoutDashboard },
    {
      label: 'Products',
      path: '/admin/products',
      active: route.page === 'products' || route.page === 'product-new' || route.page === 'product-edit',
      icon: Package,
    },
    { label: 'Stock', path: '/admin/stock', active: route.page === 'stock', icon: Boxes },
    { label: 'Categories', path: '/admin/categories', active: route.page === 'categories', icon: FolderTree },
    {
      label: 'Orders',
      path: '/admin/orders',
      active: route.page === 'orders' || route.page === 'order-detail',
      icon: ShoppingBag,
    },
    { label: 'Bookings & Services', path: '/admin/bookings', active: route.page === 'bookings', icon: Calendar },
    { label: 'Returns & Refunds', path: '/admin/returns', active: route.page === 'returns', icon: RotateCcw },
    { label: 'Reports (P&L)', path: '/admin/reports', active: route.page === 'reports', icon: BarChart3 },
    { label: 'Offers & Coupons', path: '/admin/offers', active: route.page === 'offers', icon: Tag },
    { label: 'Homepage Ads', path: '/admin/home-ads', active: route.page === 'home-ads', icon: Megaphone },
    { label: 'Delivery Zones', path: '/admin/delivery', active: route.page === 'delivery', icon: Truck },
    {
      label: 'Store Settings',
      path: '/admin/settings',
      active: route.page === 'settings',
      icon: Settings,
      adminOnly: true,
    },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#14213D] text-white">
      <div className="p-5 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <BrandMark size="sm" live={false} />
          <div>
            <BrandWordmark size="sm" tone="dark" />
            <div className="text-[11px] text-white/70 mt-0.5">Admin Panel</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden p-2 rounded-lg hover:bg-white/10"
          aria-label="Close navigation"
        >
          <X size={18} />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {navItems
          .filter((item) => !item.adminOnly || user.role === 'ADMIN')
          .map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  navigateAdmin(item.path);
                }}
                className={`w-full min-h-[44px] px-3.5 rounded-[10px] flex items-center gap-3 text-sm font-semibold transition-colors cursor-pointer ${
                  item.active
                    ? 'bg-[#F59E0B] text-[#14213D]'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-2.5">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full min-h-[40px] px-3 rounded-[10px] border border-white/20 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-white/10"
        >
          <ExternalLink size={14} /> View Storefront
        </a>
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="min-w-0">
            <div className="font-bold truncate">{user.fullName}</div>
            <div className="text-white/65 truncate">{user.role}</div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="p-2 rounded-lg hover:bg-white/10 text-[#F59E0B] cursor-pointer"
            title="Log out"
            aria-label="Log out"
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1F2430] flex overflow-x-clip">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#14213D]/55" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 bg-[#14213D] text-white h-14 px-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="p-2 -ml-2 rounded-lg hover:bg-white/10"
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>
          <span className="inline-flex items-center gap-2">
            <BrandWordmark size="sm" tone="dark" />
            <span className="text-[11px] font-semibold text-white/70">Admin</span>
          </span>
          <a href="/" className="text-xs font-semibold text-[#F59E0B]">
            Store
          </a>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
};
