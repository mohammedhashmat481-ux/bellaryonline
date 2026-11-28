import React from 'react';
import { ArrowLeftRight, Eye, Heart, ShoppingCart } from 'lucide-react';
import { Product } from '../../types/store';
import { useStore } from '../../context/StoreContext';
import { Badge, Button, PriceDisplay, RatingStars, SafeImage } from '../ui/DesignPrimitives';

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
  } = useStore();

  const isWishlisted = wishlistIds.includes(product.id);
  const isCompared = compareIds.includes(product.id);
  const hasVariants = Boolean(product.variants && product.variants.length > 0);
  const inStock = product.stockQty > 0;

  const openProduct = () => {
    recordView(product.id);
    navigate({ name: 'pdp', productSlug: product.slug });
  };

  return (
    <article className="group bg-white rounded-[12px] border border-[#E5E1D8] shadow-[var(--shadow-soft)] hover:shadow-[var(--shadow-elevated)] transition-all duration-200 flex flex-col overflow-hidden">
      {/* Image Area */}
      <div className="relative">
        <button onClick={openProduct} className="block w-full text-left cursor-pointer">
          <SafeImage
            src={product.images[0]}
            alt={product.name}
            aspectRatio={product.aspectRatio}
          />
        </button>

        {/* Top-left Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5 pointer-events-none">
          {product.discountPercent && product.discountPercent > 0 ? (
            <Badge tone="offer">{product.discountPercent}% OFF</Badge>
          ) : null}
          {product.isNewArrival && <Badge tone="navy">New</Badge>}
        </div>

        {/* Top-right Action Icons */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
          <button
            onClick={() => toggleWishlist(product.id)}
            aria-label={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
            className={`w-9 h-9 rounded-full flex items-center justify-center shadow-sm transition-colors cursor-pointer ${
              isWishlisted
                ? 'bg-[#C62828] text-white'
                : 'bg-white/95 text-[#14213D] hover:bg-white'
            }`}
          >
            <Heart size={16} className={isWishlisted ? 'fill-current' : ''} />
          </button>

          <button
            onClick={() => setQuickViewProduct(product)}
            aria-label="Quick View"
            className="w-9 h-9 rounded-full bg-white/95 text-[#14213D] hover:bg-white flex items-center justify-center shadow-sm cursor-pointer"
          >
            <Eye size={16} />
          </button>

          <button
            onClick={() => toggleCompare(product.id)}
            aria-label="Compare Product"
            className={`w-9 h-9 rounded-full flex items-center justify-center shadow-sm transition-colors cursor-pointer ${
              isCompared
                ? 'bg-[#2456E6] text-white'
                : 'bg-white/95 text-[#14213D] hover:bg-white'
            }`}
          >
            <ArrowLeftRight size={15} />
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="p-3.5 sm:p-4 flex flex-col flex-1 gap-2">
        <div className="flex items-center justify-between gap-2 text-xs text-[#5B6372]">
          <span className="font-medium truncate">{product.categoryName}</span>
          {inStock ? (
            <span className="text-[#137A46] font-semibold shrink-0">In Stock</span>
          ) : (
            <span className="text-[#C62828] font-semibold shrink-0">Out of Stock</span>
          )}
        </div>

        <button
          onClick={openProduct}
          className="text-left font-heading font-bold text-[15px] sm:text-base text-[#14213D] hover:text-[#2456E6] line-clamp-2 leading-snug cursor-pointer"
        >
          {product.name}
        </button>

        <RatingStars rating={product.rating} count={product.reviewCount} />

        <div className="mt-auto pt-2">
          <PriceDisplay
            price={product.price}
            prior30DayLowestPrice={product.prior30DayLowestPrice}
            size="card"
          />
        </div>

        <div className="pt-2">
          {hasVariants ? (
            <Button variant="cart" fullWidth onClick={openProduct}>
              Choose Options
            </Button>
          ) : (
            <Button
              variant="cart"
              fullWidth
              disabled={!inStock}
              onClick={() => addToCart(product, undefined, 1, true)}
            >
              <ShoppingCart size={17} />
              Add to Cart
            </Button>
          )}
        </div>
      </div>
    </article>
  );
};
