export type AdminRoute =
  | { page: 'login' }
  | { page: 'dashboard' }
  | { page: 'products'; lowStock?: boolean }
  | { page: 'stock' }
  | { page: 'product-new' }
  | { page: 'product-edit'; id: string }
  | { page: 'categories' }
  | { page: 'orders' }
  | { page: 'order-detail'; id: string }
  | { page: 'bookings' }
  | { page: 'returns' }
  | { page: 'reports' }
  | { page: 'offers' }
  | { page: 'home-ads' }
  | { page: 'delivery' }
  | { page: 'settings' };

export function parseAdminPath(pathname: string, search = ''): AdminRoute {
  const clean = pathname.replace(/\/+$/, '') || '/admin';
  const params = new URLSearchParams(search);

  if (clean === '/admin/login') return { page: 'login' };
  if (clean === '/admin') return { page: 'dashboard' };
  if (clean === '/admin/products') {
    return { page: 'products', lowStock: params.get('lowStock') === '1' };
  }
  if (clean === '/admin/stock') return { page: 'stock' };
  if (clean === '/admin/products/new') return { page: 'product-new' };
  if (clean.startsWith('/admin/products/')) {
    return { page: 'product-edit', id: decodeURIComponent(clean.slice('/admin/products/'.length)) };
  }
  if (clean === '/admin/categories') return { page: 'categories' };
  if (clean === '/admin/orders') return { page: 'orders' };
  if (clean.startsWith('/admin/orders/')) {
    return { page: 'order-detail', id: decodeURIComponent(clean.slice('/admin/orders/'.length)) };
  }
  if (clean === '/admin/bookings') return { page: 'bookings' };
  if (clean === '/admin/returns') return { page: 'returns' };
  if (clean === '/admin/reports') return { page: 'reports' };
  if (clean === '/admin/offers') return { page: 'offers' };
  if (clean === '/admin/home-ads') return { page: 'home-ads' };
  if (clean === '/admin/delivery') return { page: 'delivery' };
  if (clean === '/admin/settings') return { page: 'settings' };
  return { page: 'dashboard' };
}

export function navigateAdmin(path: string) {
  if (window.location.pathname + window.location.search === path) return;
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0 });
}
