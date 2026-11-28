import React, { createContext, useContext, useMemo, useState } from 'react';
import {
  AppRoute,
  CartItem,
  CustomerBooking,
  CustomerOrder,
  CustomerReturn,
  PinCodeCheck,
  Product,
  ProductVariant,
} from '../types/store';
import { checkPinCodePreview, PREVIEW_PRODUCTS } from '../data/mockCatalog';

type LanguageCode = 'EN' | 'KN' | 'HI';

interface StoreContextValue {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
  cart: CartItem[];
  savedForLater: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  appliedCoupon: string | null;
  couponDiscount: number;
  applyCoupon: (code: string) => { ok: boolean; message: string };
  removeCoupon: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (product: Product, variant?: ProductVariant, qty?: number, openDrawer?: boolean) => void;
  updateCartQty: (productId: string, variantId: string | undefined, qty: number) => void;
  removeFromCart: (productId: string, variantId: string | undefined) => void;
  saveItemForLater: (productId: string, variantId: string | undefined) => void;
  moveSavedToCart: (productId: string, variantId: string | undefined) => void;
  clearCart: () => void;
  orders: CustomerOrder[];
  placeOrder: (order: CustomerOrder) => void;
  bookings: CustomerBooking[];
  addBooking: (booking: CustomerBooking) => void;
  updateBookingStatus: (referenceNo: string, status: CustomerBooking['status'], newDate?: string, newSlot?: string) => void;
  returns: CustomerReturn[];
  submitReturn: (ret: CustomerReturn) => void;
  wishlistIds: string[];
  toggleWishlist: (productId: string) => void;
  compareIds: string[];
  toggleCompare: (productId: string) => void;
  recentlyViewedIds: string[];
  recordView: (productId: string) => void;
  recentSearches: string[];
  recordSearch: (term: string) => void;
  pinCheck: PinCodeCheck | null;
  setPinCode: (pin: string) => PinCodeCheck;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (p: Product | null) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<AppRoute>({ name: 'home' });
  const [cart, setCart] = useState<CartItem[]>([
    { product: PREVIEW_PRODUCTS[0], variant: PREVIEW_PRODUCTS[0].variants?.[0], quantity: 1 },
  ]);
  const [savedForLater, setSavedForLater] = useState<CartItem[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const [orders, setOrders] = useState<CustomerOrder[]>([
    {
      orderNumber: 'BO-2026-481920',
      createdAt: '2026-11-26',
      customerName: 'Guest Shopper',
      phone: '9876543210',
      addressSummary: 'Station Road, Ballari, Karnataka - 583101',
      paymentMethod: 'UPI',
      subtotal: 1649,
      discount: 0,
      deliveryFee: 0,
      total: 1649,
      items: [{ product: PREVIEW_PRODUCTS[1], variant: PREVIEW_PRODUCTS[1].variants?.[1], quantity: 1 }],
      currentStageIndex: 4, // Shipped
      trackingNumber: 'INDPOST-583101992',
      courierName: 'Bellary Express Courier',
    },
  ]);

  const [bookings, setBookings] = useState<CustomerBooking[]>([]);
  const [returns, setReturns] = useState<CustomerReturn[]>([]);

  const [wishlistIds, setWishlistIds] = useState<string[]>(['prod-2']);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(['prod-1', 'prod-2', 'prod-4']);
  const [recentSearches, setRecentSearches] = useState<string[]>(['Headphones', 'Kadai', 'Groundnut Oil']);
  const [pinCheck, setPinCheck] = useState<PinCodeCheck | null>(() => checkPinCodePreview('583101'));
  const [language, setLanguage] = useState<LanguageCode>('EN');
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const navigate = (next: AppRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addToCart = (product: Product, variant?: ProductVariant, qty = 1, openDrawer = true) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (item) => item.product.id === product.id && item.variant?.id === variant?.id
      );
      if (idx > -1) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + qty };
        return updated;
      }
      return [...prev, { product, variant, quantity: qty }];
    });
    if (openDrawer) setIsCartOpen(true);
    showToast(`Added "${product.name}" to your cart`);
  };

  const updateCartQty = (productId: string, variantId: string | undefined, qty: number) => {
    if (qty <= 0) {
      removeFromCart(productId, variantId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId && item.variant?.id === variantId
          ? { ...item, quantity: qty }
          : item
      )
    );
  };

  const removeFromCart = (productId: string, variantId: string | undefined) => {
    setCart((prev) =>
      prev.filter((item) => !(item.product.id === productId && item.variant?.id === variantId))
    );
  };

  const saveItemForLater = (productId: string, variantId: string | undefined) => {
    const found = cart.find((i) => i.product.id === productId && i.variant?.id === variantId);
    if (!found) return;
    removeFromCart(productId, variantId);
    setSavedForLater((prev) => [...prev, found]);
    showToast('Saved item for later');
  };

  const moveSavedToCart = (productId: string, variantId: string | undefined) => {
    const found = savedForLater.find((i) => i.product.id === productId && i.variant?.id === variantId);
    if (!found) return;
    setSavedForLater((prev) =>
      prev.filter((i) => !(i.product.id === productId && i.variant?.id === variantId))
    );
    addToCart(found.product, found.variant, found.quantity, false);
  };

  const clearCart = () => {
    setCart([]);
    setAppliedCoupon(null);
  };

  const cartCount = useMemo(() => cart.reduce((acc, item) => acc + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () =>
      cart.reduce((acc, item) => {
        const unit = item.variant?.price ?? item.product.price;
        return acc + unit * item.quantity;
      }, 0),
    [cart]
  );

  const couponDiscount = useMemo(() => {
    if (!appliedCoupon || cartSubtotal <= 0) return 0;
    if (appliedCoupon === 'BELLARY10') return Math.round(cartSubtotal * 0.1);
    if (appliedCoupon === 'LOOM200' && cartSubtotal >= 1999) return 200;
    return 0;
  }, [appliedCoupon, cartSubtotal]);

  const applyCoupon = (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (code === 'BELLARY10') {
      setAppliedCoupon(code);
      return { ok: true, message: 'Coupon BELLARY10 applied (10% off).' };
    }
    if (code === 'LOOM200') {
      if (cartSubtotal < 1999) {
        return { ok: false, message: 'LOOM200 requires a minimum cart value of ₹1,999.' };
      }
      setAppliedCoupon(code);
      return { ok: true, message: 'Coupon LOOM200 applied (₹200 off).' };
    }
    return { ok: false, message: `Coupon "${code}" is invalid or expired. Try BELLARY10.` };
  };

  const removeCoupon = () => setAppliedCoupon(null);

  const placeOrder = (order: CustomerOrder) => {
    setOrders((prev) => [order, ...prev]);
    clearCart();
  };

  const addBooking = (booking: CustomerBooking) => {
    setBookings((prev) => [booking, ...prev]);
  };

  const updateBookingStatus = (
    referenceNo: string,
    status: CustomerBooking['status'],
    newDate?: string,
    newSlot?: string
  ) => {
    setBookings((prev) =>
      prev.map((b) =>
        b.referenceNo === referenceNo
          ? { ...b, status, date: newDate ?? b.date, slotLabel: newSlot ?? b.slotLabel }
          : b
      )
    );
  };

  const submitReturn = (ret: CustomerReturn) => {
    setReturns((prev) => [ret, ...prev]);
  };

  const toggleWishlist = (productId: string) => {
    setWishlistIds((prev) => {
      const exists = prev.includes(productId);
      const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      showToast(exists ? 'Removed from Wishlist' : 'Saved to Wishlist');
      return next;
    });
  };

  const toggleCompare = (productId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) return prev.filter((id) => id !== productId);
      if (prev.length >= 3) {
        showToast('You can compare up to 3 products at a time');
        return prev;
      }
      showToast('Added to Compare');
      return [...prev, productId];
    });
  };

  const recordView = (productId: string) => {
    setRecentlyViewedIds((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 6));
  };

  const recordSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setRecentSearches((prev) =>
      [clean, ...prev.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 5)
    );
  };

  const setPinCode = (pin: string) => {
    const res = checkPinCodePreview(pin);
    setPinCheck(res);
    return res;
  };

  return (
    <StoreContext.Provider
      value={{
        route,
        navigate,
        cart,
        savedForLater,
        cartCount,
        cartSubtotal,
        appliedCoupon,
        couponDiscount,
        applyCoupon,
        removeCoupon,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        saveItemForLater,
        moveSavedToCart,
        clearCart,
        orders,
        placeOrder,
        bookings,
        addBooking,
        updateBookingStatus,
        returns,
        submitReturn,
        wishlistIds,
        toggleWishlist,
        compareIds,
        toggleCompare,
        recentlyViewedIds,
        recordView,
        recentSearches,
        recordSearch,
        pinCheck,
        setPinCode,
        language,
        setLanguage,
        quickViewProduct,
        setQuickViewProduct,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
