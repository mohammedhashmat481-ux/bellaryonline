import { Prisma } from '@prisma/client';
import { priceHistoryKey } from '../../lib/pricing';
import { toNumber, toOptionalNumber } from '../../lib/serialize';

export type ProductWithRelations = Prisma.ProductGetPayload<{
  include: {
    category: { select: { slug: true; name: true; aspectRatio: true } };
    images: { orderBy: { sortOrder: 'asc' } };
    variants: { where: { isActive: true } };
    reviews: {
      orderBy: { createdAt: 'desc' };
      take: 10;
      include: { user: { select: { fullName: true } } };
    };
  };
}>;

export type ProductListItemWithRelations = Prisma.ProductGetPayload<{
  include: {
    category: { select: { slug: true; name: true; aspectRatio: true } };
    images: { orderBy: { sortOrder: 'asc' } };
    variants: { where: { isActive: true } };
  };
}>;

export function mapProductDto(
  product: ProductListItemWithRelations | ProductWithRelations,
  priorMap: Map<string, number>
) {
  const basePrice = toNumber(product.basePrice);
  const salePrice = toOptionalNumber(product.salePrice);
  const now = Date.now();
  const saleStarted = !product.saleStartsAt || product.saleStartsAt.getTime() <= now;
  const saleNotEnded = !product.saleEndsAt || product.saleEndsAt.getTime() > now;
  const activePrice =
    salePrice !== null && saleStarted && saleNotEnded ? salePrice : basePrice;

  const prior30 = priorMap.get(priceHistoryKey(product.id, null));
  const discountPercent =
    prior30 && prior30 > activePrice
      ? Math.round(((prior30 - activePrice) / prior30) * 100)
      : undefined;

  const variants = product.variants.map((v) => {
    const vBase = toNumber(v.price);
    const vSale = toOptionalNumber(v.salePrice);
    const vPrice = vSale !== null && saleStarted && saleNotEnded ? vSale : vBase;
    const vPrior = priorMap.get(priceHistoryKey(product.id, v.id));
    const attrs = (v.attributes && typeof v.attributes === 'object' ? v.attributes : {}) as Record<
      string,
      unknown
    >;

    return {
      id: v.id,
      label: v.title,
      colorName: typeof attrs.color === 'string' ? attrs.color : typeof attrs.colorName === 'string' ? attrs.colorName : undefined,
      colorHex:
        v.colorHex || (typeof attrs.colorHex === 'string' ? attrs.colorHex : undefined),
      size: typeof attrs.size === 'string' ? attrs.size : undefined,
      price: vPrice,
      prior30DayLowestPrice: vPrior,
      stockQty: v.stockQty,
      imageUrl: v.imageUrl || undefined,
    };
  });

  const computedStock =
    variants.length > 0
      ? variants.reduce((sum, v) => sum + Math.max(0, v.stockQty), 0)
      : product.stockQty;

  const specs = Array.isArray(product.specs)
    ? (product.specs as { label: string; value: string }[])
    : [];
  const faqs = Array.isArray(product.faqs)
    ? (product.faqs as { q: string; a: string }[])
    : [];

  const reviewsRaw = 'reviews' in product && Array.isArray(product.reviews) ? product.reviews : [];
  const reviews = reviewsRaw.map((r) => ({
    id: r.id,
    author: r.user?.fullName || 'Verified Shopper',
    city: 'India',
    rating: r.rating,
    title: r.title || 'Customer Review',
    body: r.body,
    date: r.createdAt.toISOString().slice(0, 10),
    verifiedPurchase: r.isVerified,
    photoUrl: Array.isArray(r.photoUrls) && typeof r.photoUrls[0] === 'string' ? r.photoUrls[0] : undefined,
  }));

  const aspectRatio: '1:1' | '4:5' =
    product.category?.aspectRatio === '1:1' ? '1:1' : '4:5';

  return {
    id: product.id,
    slug: product.slug,
    sku: product.sku,
    name: product.name,
    brand: product.brand || 'BellaryNow',
    categorySlug: product.category?.slug || 'general',
    categoryName: product.category?.name || 'General',
    shortSummary: product.shortSummary || '',
    description: product.description,
    images: product.images.map((i) => i.url),
    aspectRatio,
    price: activePrice,
    prior30DayLowestPrice: prior30,
    discountPercent,
    dealEndsAt: product.saleEndsAt ? product.saleEndsAt.toISOString() : undefined,
    rating: toNumber(product.ratingAvg),
    reviewCount: product.ratingCount,
    stockQty: computedStock,
    isTrending: product.isTrending,
    isBestSeller: product.isBestSeller,
    isNewArrival: product.isNewArrival,
    isFeatured: product.isFeatured,
    isSponsored: product.isSponsored,
    taxInclusive: product.taxInclusive,
    gstRate: toNumber(product.gstRate),
    hsnCode: product.hsnCode || undefined,
    returnWindowDays: product.returnWindowDays,
    returnShippingNote:
      product.returnShippingNote ||
      (product.returnable
        ? `Easy ${product.returnWindowDays}-day return`
        : 'Non-returnable item'),
    warrantySummary: product.warrantySummary || 'Standard Seller Warranty',
    countryOfOrigin: product.countryOfOrigin || 'India',
    importerDetails: product.importerDetails || undefined,
    freeDelivery: product.freeDelivery,
    deliveryCharge: toOptionalNumber(product.deliveryCharge),
    codAvailable: product.codAvailable,
    returnable: product.returnable,
    variants: variants.length > 0 ? variants : undefined,
    specs,
    faqs,
    reviews,
  };
}
