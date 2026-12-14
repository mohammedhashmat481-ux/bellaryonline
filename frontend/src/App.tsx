import React, { Suspense, lazy, useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { StoreProvider, useStore } from './context/StoreContext';
import { CatalogProvider, useCatalog } from './context/CatalogContext';
import { Header } from './components/layout/Header';
import { CategoryShortcutBar } from './components/layout/CategoryShortcutBar';
import { Footer } from './components/layout/Footer';
import { QuickViewModal } from './components/product/QuickViewModal';
import { Button } from './components/ui/DesignPrimitives';

import { HomePage } from './pages/HomePage';
const ProductListingPage = lazy(() =>
  import('./pages/ProductListingPage').then((m) => ({ default: m.ProductListingPage }))
);
const ProductDetailsPage = lazy(() =>
  import('./pages/ProductDetailsPage').then((m) => ({ default: m.ProductDetailsPage }))
);
const DesignSystemPage = lazy(() =>
  import('./pages/DesignSystemPage').then((m) => ({ default: m.DesignSystemPage }))
);
const CartPage = lazy(() => import('./pages/CartPage').then((m) => ({ default: m.CartPage })));
const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const TrackOrderPage = lazy(() =>
  import('./pages/TrackOrderPage').then((m) => ({ default: m.TrackOrderPage }))
);
const BookingPage = lazy(() =>
  import('./pages/BookingPage').then((m) => ({ default: m.BookingPage }))
);
const ReturnsPage = lazy(() =>
  import('./pages/ReturnsPage').then((m) => ({ default: m.ReturnsPage }))
);
const AccountPage = lazy(() =>
  import('./pages/AccountPage').then((m) => ({ default: m.AccountPage }))
);

const PageSkeleton: React.FC = () => (
  <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 space-y-6 animate-pulse">
    <div className="h-48 sm:h-64 rounded-[12px] bg-[#E5E1D8]/60" />
    <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-4 gap-4">
      {[1, 2, 3, 4].map((n) => (
        <div key={n} className="h-72 rounded-[12px] bg-[#E5E1D8]/50" />
      ))}
    </div>
  </div>
);

const AppShell: React.FC = () => {
  const { route, navigate, toastMessage } = useStore();
  const { isPreviewData } = useCatalog();
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#1F2430] overflow-x-clip">
      {!isOnline && (
        <div
          role="alert"
          className="bg-[#C62828] text-white text-xs sm:text-sm py-2 px-4 flex items-center justify-center gap-2 font-semibold"
        >
          <WifiOff size={16} />
          <span>You are offline. Some live features require an internet connection.</span>
        </div>
      )}
      {(import.meta.env.DEV || isPreviewData) && isPreviewData && (
        <div className="bg-[#F59E0B]/20 border-b border-[#F59E0B]/40 text-[#14213D] text-xs py-1.5 px-4 text-center font-semibold">
          Preview data — backend not connected
        </div>
      )}

      <Header />
      {(route.name === 'home' || route.name === 'plp') && (
        <CategoryShortcutBar
          activeSlug={route.name === 'plp' ? route.categorySlug : undefined}
        />
      )}

      <div className="flex-1 min-w-0">
        <Suspense fallback={<PageSkeleton />}>
          {route.name === 'home' && <HomePage />}
          {route.name === 'plp' && (
            <ProductListingPage
              categorySlug={route.categorySlug}
              initialSearch={route.searchQuery}
            />
          )}
          {route.name === 'pdp' && <ProductDetailsPage productSlug={route.productSlug} />}
          {route.name === 'design-system' && <DesignSystemPage />}
          {route.name === 'cart' && <CartPage />}
          {route.name === 'checkout' && <CheckoutPage />}
          {route.name === 'track-order' && <TrackOrderPage initialOrderNumber={route.orderNumber} />}
          {route.name === 'booking' && <BookingPage />}
          {route.name === 'returns' && <ReturnsPage initialOrderNumber={route.orderNumber} />}
          {route.name === 'account' && <AccountPage />}
          {![
            'home',
            'plp',
            'pdp',
            'design-system',
            'cart',
            'checkout',
            'track-order',
            'booking',
            'returns',
            'account',
          ].includes(route.name) && (
            <main className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
              <h1 className="font-heading font-extrabold text-3xl text-[#14213D]">Page Not Found</h1>
              <p className="text-sm text-[#5B6372]">
                The page you are looking for could not be found.
              </p>
              <Button variant="buy" onClick={() => navigate({ name: 'home' })}>
                Go to Homepage
              </Button>
            </main>
          )}
        </Suspense>
      </div>

      <Footer />
      <QuickViewModal />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 right-4 z-50 max-w-[calc(100vw-2rem)] sm:max-w-sm bg-[#14213D] text-white text-sm font-medium px-4 py-3 rounded-[10px] shadow-[var(--shadow-elevated)] border border-white/15"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
};

export function App() {
  return (
    <StoreProvider>
      <CatalogProvider>
        <AppShell />
      </CatalogProvider>
    </StoreProvider>
  );
}

export default App;
