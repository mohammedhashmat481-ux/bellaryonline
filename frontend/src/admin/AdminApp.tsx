import React, { useEffect, useState } from 'react';
import { apiGet, clearAdminToken, getAdminToken } from '../lib/api';
import { navigateAdmin, parseAdminPath } from './adminRouter';
import { AdminLayout, AdminToastProvider, AdminUser } from './components/AdminUI';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminProductsPage } from './pages/AdminProductsPage';
import { AdminStockPage } from './pages/AdminStockPage';
import { AdminReportsPage } from './pages/AdminReportsPage';
import { AdminProductEditorPage } from './pages/AdminProductEditorPage';
import { AdminCategoriesPage } from './pages/AdminCategoriesPage';
import { AdminOrderDetailPage, AdminOrdersPage } from './pages/AdminOrdersPage';
import { AdminBookingsPage, AdminReturnsPage } from './pages/AdminBookingsReturnsPage';
import {
  AdminDeliveryPage,
  AdminHomeAdsPage,
  AdminOffersPage,
  AdminSettingsPage,
} from './pages/AdminMarketingDeliverySettingsPage';

export const AdminApp: React.FC = () => {
  const [route, setRoute] = useState(() =>
    parseAdminPath(window.location.pathname, window.location.search)
  );
  const [user, setUser] = useState<AdminUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const onPop = () =>
      setRoute(parseAdminPath(window.location.pathname, window.location.search));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    const token = getAdminToken();
    if (!token) {
      setCheckingAuth(false);
      if (route.page !== 'login') {
        navigateAdmin('/admin/login');
      }
      return;
    }

    fetch('/api/v1/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('Unauthorized');
        return (await res.json()) as { user: AdminUser };
      })
      .then((data) => {
        if (data.user.role !== 'ADMIN' && data.user.role !== 'STAFF') {
          throw new Error('Forbidden');
        }
        setUser(data.user);
        if (window.location.pathname === '/admin/login') {
          navigateAdmin('/admin');
        }
      })
      .catch(() => {
        clearAdminToken();
        setUser(null);
        navigateAdmin('/admin/login');
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  // Touch apiGet so module remains cleanly typed
  void apiGet;

  const handleLogout = () => {
    clearAdminToken();
    setUser(null);
    navigateAdmin('/admin/login');
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center">
        <div className="text-sm font-semibold text-[#14213D]">Loading Admin Panel...</div>
      </div>
    );
  }

  if (!user || route.page === 'login') {
    return (
      <AdminToastProvider>
        <AdminLoginPage onLoginSuccess={(u) => setUser(u)} />
      </AdminToastProvider>
    );
  }

  return (
    <AdminToastProvider>
      <AdminLayout route={route} user={user} onLogout={handleLogout}>
        {route.page === 'dashboard' && <AdminDashboardPage />}
        {route.page === 'products' && <AdminProductsPage initialLowStock={route.lowStock} />}
        {route.page === 'stock' && <AdminStockPage />}
        {route.page === 'reports' && <AdminReportsPage />}
        {route.page === 'product-new' && <AdminProductEditorPage />}
        {route.page === 'product-edit' && <AdminProductEditorPage productId={route.id} />}
        {route.page === 'categories' && <AdminCategoriesPage />}
        {route.page === 'orders' && <AdminOrdersPage />}
        {route.page === 'order-detail' && <AdminOrderDetailPage orderId={route.id} />}
        {route.page === 'bookings' && <AdminBookingsPage />}
        {route.page === 'returns' && <AdminReturnsPage />}
        {route.page === 'offers' && <AdminOffersPage />}
        {route.page === 'home-ads' && <AdminHomeAdsPage />}
        {route.page === 'delivery' && <AdminDeliveryPage />}
        {route.page === 'settings' &&
          (user.role === 'ADMIN' ? <AdminSettingsPage /> : <AdminDashboardPage />)}
      </AdminLayout>
    </AdminToastProvider>
  );
};

export default AdminApp;
