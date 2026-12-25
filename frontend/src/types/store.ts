export type AppRoute =
  | { name: 'home' }
  | { name: 'plp'; categorySlug?: string; searchQuery?: string }
  | { name: 'pdp'; productSlug: string }
  | { name: 'design-system' }
  | { name: 'cart' }
  | { name: 'checkout' }
  | { name: 'track-order'; orderNumber?: string }
  | { name: 'booking' }
  | { name: 'returns'; orderNumber?: string }
  | { name: 'account' };

export interface Category {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  imageUrl: string;
  aspectRatio: '1:1' | '4:5';
  productCount: number;
  badge?: string;
}

export interface ProductVariant {
  id: string;
  label: string;
  colorName?: string;
  colorHex?: string;
  size?: string;
  price: number;
  prior30DayLowestPrice?: number;
  stockQty: number;
  imageUrl?: string;
}

export interface ProductReview {
  id: string;
  author: string;
  city: string;
  rating: number;
  title: string;
  body: string;
  date: string;
  verifiedPurchase: boolean;
  photoUrl?: string;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  name: string;
  brand: string;
  categorySlug: string;
  categoryName: string;
  shortSummary: string;
  description: string;
  images: string[];
  aspectRatio: '1:1' | '4:5';
  price: number;
  /** India 2026 Compliance: Lowest price in the previous 30 days */
  prior30DayLowestPrice?: number;
  discountPercent?: number;
  dealEndsAt?: string;
  rating: number;
  reviewCount: number;
  stockQty: number;
  isTrending?: boolean;
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  isFeatured?: boolean;
  isSponsored?: boolean;
  taxInclusive: boolean;
  gstRate?: number;
  hsnCode?: string;
  returnWindowDays: number;
  returnShippingNote: string;
  warrantySummary: string;
  countryOfOrigin: string;
  importerDetails?: string;
  freeDelivery?: boolean;
  deliveryCharge?: number | null;
  codAvailable?: boolean;
  returnable?: boolean;
  variants?: ProductVariant[];
  specs: { label: string; value: string }[];
  faqs: { q: string; a: string }[];
  reviews: ProductReview[];
}

export interface HomeAd {
  id: string;
  slot: 'spotlight' | 'side' | 'mini';
  tag: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  price: number | null;
  compareAtPrice: number | null;
  pricePrefix?: string;
  discountBadge?: string;
  ctaText: string;
  linkType: 'product' | 'category' | 'booking' | 'url';
  linkValue: string;
  isSponsored: boolean;
  sortOrder: number;
}

export interface PublicSettings {
  storeName: string;
  announcement: string;
  phone: string;
  whatsapp: string;
  email: string;
  legalName: string;
  address: string;
  grievanceOfficer: {
    name: string;
    email: string;
    phone: string;
  };
  codEnabled: boolean;
  codMaxOrderValue: number;
  globalFreeDeliveryAbove: number;
  defaultDeliveryFee: number;
  guestCheckout: boolean;
  maintenanceMode: boolean;
  socialLinks: {
    instagram: string;
    facebook: string;
    youtube: string;
  };
}

export interface BookableService {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  priceInr: number;
  durationMins: number;
  dailyCapacityPerSlot: number;
}

export interface OfferBanner {
  id: string;
  title: string;
  subtitle: string;
  code?: string;
  startsAt: string;
  endsAt: string;
  categorySlug?: string;
  isUpcoming?: boolean;
}

export interface CartItem {
  product: Product;
  variant?: ProductVariant;
  quantity: number;
}

export interface PinCodeCheck {
  pinCode: string;
  serviceable: boolean;
  areaName: string;
  deliveryFee: number;
  freeAbove: number;
  estimateText: string;
  codAvailable: boolean;
}

export interface DeliveryZoneQuote {
  pinCode: string;
  areaName: string;
  estimateText: string;
  subtotal: number;
  deliveryFee: number;
  codAvailable: boolean;
  freeAbove: number;
}

export type OrderTimelineStage =
  | 'Placed'
  | 'Payment Confirmed'
  | 'Processing'
  | 'Packed'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered';

export interface CustomerOrder {
  orderNumber: string;
  createdAt: string;
  customerName: string;
  phone: string;
  addressSummary: string;
  paymentMethod: string;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  items: {
    productId: string;
    variantId?: string | null;
    title: string;
    unitPrice: number;
    quantity: number;
  }[];
  currentStageIndex: number;
  trackingNumber?: string;
  courierName?: string;
  courierUrl?: string;
}

export interface CustomerBooking {
  referenceNo: string;
  serviceId?: string;
  serviceName: string;
  priceInr: number | null;
  date: string;
  slotLabel: string;
  customerName: string;
  phone: string;
  address: string;
  status: 'Confirmed' | 'Rescheduled' | 'Cancelled' | 'CONFIRMED' | 'RESCHEDULED' | 'CANCELLED' | 'PENDING' | 'COMPLETED';
}

export type ReturnStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Approved'
  | 'Rejected'
  | 'Pickup / Return in Progress'
  | 'Returned'
  | 'Refund Processing'
  | 'Refund Completed'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'PICKUP_IN_PROGRESS'
  | 'RETURNED'
  | 'REFUND_PROCESSING'
  | 'REFUND_COMPLETED';

export interface CustomerReturn {
  referenceNo: string;
  orderNumber: string;
  productId: string;
  productName: string;
  quantity: number;
  reason: string;
  description: string;
  status: ReturnStatus;
  createdAt: string;
}
