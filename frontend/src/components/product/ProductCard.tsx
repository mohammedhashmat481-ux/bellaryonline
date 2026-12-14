import React, { useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  Eye,
  Heart,
  ShoppingCart,
  Star,
  Truck,
} from 'lucide-react';
import { Product } from '../../types/store';
import { getCategoryTheme } from '../../utils/categoryTheme';
import { useStore } from '../../context/StoreContext';
import { useCatalog } from '../../context/CatalogContext';
import { formatInr } from '../ui/DesignPrimitives';

export const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
  const {
    navigate,
    addToCart,
    wishlistIds,
    toggleWishlist,
    compareIds,
    toggleCompare,
    setQuickViewProduct,
    recordView,
    pinCheck,
  } = useStore();
  const { settings } = useCatalog();

  const [imgFailed, setImgFailed] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const isWishlisted = wishlistIds.includes(product.id);
  const isCompared = compareIds.includes(product.id);
  const hasVariants = Boolean(product.variants && product.variants.length > 0);
  const inStock = product.stockQty > 0;

  const hasDiscount =
    Boolean(product.prior30DayLowestPrice) && (product.prior30DayLowestPrice ?? 0) > product.price;
  const savingsAmount = hasDiscount
    ? (product.prior30DayLowestPrice as number) - product.price
    : 0;
  const discountPct =
    product.discountPercent && product.discountPercent > 0
      ? product.discountPercent
      : hasDiscount
      ? Math.round((savingsAmount / (product.prior30DayLowestPrice as number)) * 100)
      : 0;

  const colorSwatches = Array.from(
    new Map(
      (product.variants ?? [])
        .filter((v) => v.colorHex)
        .map((v) => [v.colorHex as string, v.colorName ?? v.label])
    ).entries()
  ).slice(0, 4);

  const openProduct = () => {
    recordView(product.id);
    navigate({ name: 'pdp', productSlug: product.slug });
  };

  const handleQuickAdd = () => {
    if (!inStock) return;
    addToCart(product, undefined, 1, true);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article className="group relative bg-white rounded-[14px] border border-[#E5E1D8] hover:border-[#14213D]/25 shadow-[0_2px_10px_-2px_rgba(20,33,61,0.05)] hover:shadow-[0_16px_36px_-8px_rgba(20,33,61,0.14)] hover:-translate-y-0.5 transition-all duration-250 flex flex-col overflow-hidden">
      {/* Uniform Studio Image Stage (10:11 ratio across all cards so every row aligns cleanly) */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F4F1EA]">
        <button
          type="button"
          onClick={openProduct}
          className="block w-full h-full text-left cursor-pointer focus:outline-none"
          aria-label={`View ${product.name}`}
        >
          {!product.images[0] || imgFailed ? (
            <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 p-4 text-center text-[#5B6372]">
              <span className="w-12 h-12 rounded-full bg-white/80 flex items-center justify-center font-heading font-extrabold text-lg text-[#14213D]">
                {product.brand.charAt(0)}
              </span>
              <span className="text-xs font-medium line-clamp-2">{product.name}</span>
            </div>
          ) : (
            <>
              <img
                src={product.images[0]}
                alt={product.name}
                loading="lazy"
                decoding="async"
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                onError={() => setImgFailed(true)}
                className={`w-full h-full object-cover transition-all duration-500 group-hover:scale-[1.05] ${
                  product.images[1] ? 'group-hover:opacity-0' : ''
                }`}
              />
              {product.images[1] && (
                <img
                  src={product.images[1]}
                  alt={`${product.name} alternate view`}
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                  className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 group-hover:scale-[1.05] transition-all duration-500"
                />
              )}
            </>
          )}

          {/* Subtle bottom gradient vignette for crisp badge contrast */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/25 via-black/5 to-transparent"
          />
        </button>

        {/* Top-Left Editorial Badges */}
        <div className="absolute top-2 left-2 flex flex-wrap items-center gap-1 pointer-events-none max-w-[75%]">
          {discountPct > 0 && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#C62828] text-white text-[10px] font-extrabold tracking-wide shadow-sm">
              {discountPct}% OFF
            </span>
          )}
          {product.isBestSeller ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#F59E0B] text-[#14213D] text-[10px] font-extrabold tracking-wide shadow-sm">
              Bestseller
            </span>
          ) : product.isNewArrival ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#14213D] text-white text-[10px] font-bold tracking-wide shadow-sm">
              New
            </span>
          ) : null}
        </div>

        {/* Top-Right Clean Frosted Wishlist Button */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={isWishlisted ? 'Remove from Wishlist' : 'Save to Wishlist'}
          className={`absolute top-2 right-2 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md shadow-sm transition-all duration-200 cursor-pointer active:scale-95 ${
            isWishlisted
              ? 'bg-[#C62828] text-white'
              : 'bg-white/90 text-[#14213D] hover:bg-white hover:scale-105'
          }`}
        >
          <Heart size={14} className={isWishlisted ? 'fill-current' : ''} />
        </button>

        {/* Bottom-Left Frosted Rating Pill */}
        <div className="pointer-events-none absolute bottom-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/95 backdrop-blur-md shadow-sm text-[11px]">
          <Star size={11} className="fill-[#F59E0B] text-[#F59E0B]" />
          <span className="font-bold text-[#14213D] tabular-nums">{product.rating.toFixed(1)}</span>
          <span className="text-[#5B6372] tabular-nums">| {product.reviewCount}</span>
        </div>

        {/* Bottom-Right Subtle Quick View & Compare Pills (cleanly revealed on hover/focus, compact on touch) */}
        <div className="absolute bottom-2 right-2 flex items-center gap-1 opacity-95 sm:opacity-0 sm:translate-y-1 sm:group-hover:opacity-100 sm:group-hover:translate-y-0 sm:focus-within:opacity-100 transition-all duration-200">
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            aria-label="Quick View"
            title="Quick View"
            className="w-7 h-7 rounded-full bg-white/95 backdrop-blur-md text-[#14213D] hover:bg-[#14213D] hover:text-white flex items-center justify-center shadow-sm transition-colors cursor-pointer"
          >
            <Eye size={13} />
          </button>
          <button
            type="button"
            onClick={() => toggleCompare(product.id)}
            aria-label="Compare Product"
            title="Compare"
            className={`w-7 h-7 rounded-full backdrop-blur-md flex items-center justify-center shadow-sm transition-colors cursor-pointer ${
              isCompared
                ? 'bg-[#2456E6] text-white'
                : 'bg-white/95 text-[#14213D] hover:bg-[#14213D] hover:text-white'
            }`}
          >
            <ArrowLeftRight size={12} />
          </button>
        </div>
      </div>

      {/* Card Information Body */}
      <div className="p-2.5 sm:p-3 flex flex-col flex-1">
        {/* Brand Eyebrow + Color Swatches / Stock Dot */}
        <div className="flex items-center justify-between gap-2 mb-0.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#0284C7] truncate">
            {product.brand}
          </span>

          {colorSwatches.length > 0 ? (
            <div className="flex items-center gap-1 shrink-0" aria-label={`${colorSwatches.length} colours`}>
              {colorSwatches.map(([hex, label]) => (
                <span
                  key={hex}
                  title={label}
                  className="w-3 h-3 rounded-full border border-black/20 shadow-2xs"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          ) : inStock ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#137A46] shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[#137A46]" />
              In Stock
            </span>
          ) : (
            <span className="text-[10px] font-semibold text-[#C62828] shrink-0">Sold Out</span>
          )}
        </div>

        {/* Fixed 2-Line Product Title for Aligned Rows */}
        <button
          type="button"
          onClick={openProduct}
          className="text-left font-heading font-bold text-[13.5px] sm:text-sm text-[#14213D] group-hover:text-[#0284C7] transition-colors line-clamp-2 min-h-[2.3rem] leading-[1.3] cursor-pointer"
        >
          {product.name}
        </button>

        {/* Price + 30-Day Prior Price + Exact Rupee Savings */}
        <div className="mt-2 pt-2 border-t border-[#F0ECE3] space-y-1">
          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <span className="font-heading font-extrabold text-base sm:text-lg text-[#14213D] tabular-nums leading-none">
              {formatInr(product.price)}
            </span>
            {hasDiscount && (
              <span
                className="text-[11px] sm:text-xs text-[#5B6372] line-through tabular-nums"
                title="Lowest price in the last 30 days"
              >
                {formatInr(product.prior30DayLowestPrice as number)}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-1 text-[10.5px] min-h-[18px]">
            {savingsAmount > 0 ? (
              <span className="font-bold text-[#137A46] bg-[#137A46]/10 px-1.5 py-0.5 rounded-md tabular-nums">
                Save {formatInr(savingsAmount)}
              </span>
            ) : (
              (() => {
                const catTheme = getCategoryTheme(product.categorySlug);
                return (
                  <span
                    style={{
                      backgroundColor: catTheme.bg,
                      borderColor: catTheme.border,
                      color: catTheme.text,
                    }}
                    className="px-1.5 py-0.5 rounded-md border font-semibold truncate transition-colors duration-200"
                  >
                    {product.categoryName}
                  </span>
                );
              })()
            )}

            <span className="inline-flex items-center gap-1 text-[#5B6372] font-medium shrink-0">
              <Truck size={11} className="text-[#14213D]/70" />
              {product.freeDelivery ||
              product.price >= (pinCheck?.freeAbove ?? settings.globalFreeDeliveryAbove)
                ? 'Free Delivery'
                : `${product.returnWindowDays}d Return`}
            </span>
          </div>
        </div>

        {/* Primary Action CTA */}
        <div className="mt-2.5">
          {hasVariants ? (
            <button
              type="button"
              onClick={openProduct}
              className="w-full min-h-[38px] px-3 py-1.5 rounded-[9px] bg-[#F0F9FF] hover:bg-[#0284C7] text-[#0C4A6E] hover:text-white border border-[#BAE6FD] hover:border-[#0284C7] font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-all duration-200 cursor-pointer active:scale-[0.99]"
            >
              <span>Choose Options</span>
              <ArrowRight size={14} className="transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={!inStock}
              onClick={handleQuickAdd}
              className={`w-full min-h-[38px] px-3 py-1.5 rounded-[9px] font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-all duration-200 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed active:scale-[0.99] shadow-2xs ${
                justAdded
                  ? 'bg-[#137A46] text-white'
                  : 'bg-[#0284C7] hover:bg-[#0369A1] text-white'
              }`}
            >
              {justAdded ? (
                <>
                  <Check size={16} />
                  <span>Added to Cart</span>
                </>
              ) : (
                <>
                  <ShoppingCart size={15} className="text-white" />
                  <span>{inStock ? 'Add to Cart' : 'Out of Stock'}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
