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
  taxInclusive: boolean;
  returnWindowDays: number;
  returnShippingNote: string;
  warrantySummary: string;
  countryOfOrigin: string;
  importerDetails?: string;
  variants?: ProductVariant[];
  specs: { label: string; value: string }[];
  faqs: { q: string; a: string }[];
  reviews: ProductReview[];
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
  items: CartItem[];
  currentStageIndex: number;
  trackingNumber?: string;
  courierName?: string;
}

export interface CustomerBooking {
  referenceNo: string;
  serviceName: string;
  priceInr: number;
  date: string;
  slotLabel: string;
  customerName: string;
  phone: string;
  address: string;
  status: 'Confirmed' | 'Rescheduled' | 'Cancelled';
}

export type ReturnStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Approved'
  | 'Rejected'
  | 'Pickup / Return in Progress'
  | 'Returned'
  | 'Refund Processing'
  | 'Refund Completed';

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
