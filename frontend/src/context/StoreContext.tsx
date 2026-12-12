import React, { createContext, useContext, useMemo, useState } from 'react';
import { apiPost } from '../lib/api';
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
import { checkPinCodePreview } from '../data/mockCatalog';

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
  applyCoupon: (code: string) => Promise<{ ok: boolean; message: string }>;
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
  updateBookingStatus: (
    referenceNo: string,
    status: CustomerBooking['status'],
    newDate?: string,
    newSlot?: string
  ) => void;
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
  setPinCode: (pin: string) => Promise<PinCodeCheck>;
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
  const [cart, setCart] = useState<CartItem[]>([]);
  const [savedForLater, setSavedForLater] = useState<CartItem[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponDiscountAmount, setCouponDiscountAmount] = useState<number>(0);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [bookings, setBookings] = useState<CustomerBooking[]>([]);
  const [returns, setReturns] = useState<CustomerReturn[]>([]);

  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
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
    setCouponDiscountAmount(0);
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
    return Math.min(cartSubtotal, couponDiscountAmount);
  }, [appliedCoupon, cartSubtotal, couponDiscountAmount]);

  const applyCoupon = async (rawCode: string): Promise<{ ok: boolean; message: string }> => {
    const code = rawCode.trim().toUpperCase();
    if (!code) return { ok: false, message: 'Enter a coupon code.' };
    try {
      const res = await apiPost<{ valid: boolean; code?: string; discount: number; message: string }>(
        '/coupons/validate',
        { code, subtotal: cartSubtotal }
      );
      if (res.valid) {
        setAppliedCoupon(res.code ?? code);
        setCouponDiscountAmount(res.discount);
        return { ok: true, message: res.message };
      }
      return { ok: false, message: res.message };
    } catch {
      // Offline fallback only when backend unavailable
      if (code === 'BELLARY10') {
        setAppliedCoupon(code);
        setCouponDiscountAmount(Math.round(cartSubtotal * 0.1));
        return { ok: true, message: 'Coupon BELLARY10 applied (10% off).' };
      }
      return { ok: false, message: `Could not validate coupon "${code}".` };
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponDiscountAmount(0);
  };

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

  const setPinCode = async (pin: string): Promise<PinCodeCheck> => {
    const clean = pin.trim();
    if (!/^\d{6}$/.test(clean)) {
      const invalid = checkPinCodePreview(clean);
      setPinCheck(invalid);
      return invalid;
    }
    try {
      const res = await apiPost<{
        serviceable: boolean;
        pinCode: string;
        areaName: string;
        baseFeeInr?: number;
        feeInr: number;
        freeAboveInr: number;
        estimateText: string;
        codAvailable: boolean;
      }>('/delivery/check', { pinCode: clean, subtotalInr: cartSubtotal });

      const mapped: PinCodeCheck = {
        pinCode: res.pinCode,
        serviceable: res.serviceable,
        areaName: res.areaName,
        deliveryFee: res.baseFeeInr ?? res.feeInr,
        freeAbove: res.freeAboveInr,
        estimateText: res.estimateText,
        codAvailable: res.codAvailable,
      };
      setPinCheck(mapped);
      return mapped;
    } catch {
      const fallback = checkPinCodePreview(clean);
      setPinCheck(fallback);
      return fallback;
    }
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
