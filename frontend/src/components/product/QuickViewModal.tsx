import React from 'react';
import { ShoppingCart, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { Button, PriceDisplay, RatingStars, SafeImage } from '../ui/DesignPrimitives';

export const QuickViewModal: React.FC = () => {
  const { quickViewProduct, setQuickViewProduct, addToCart, navigate } = useStore();
  if (!quickViewProduct) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-[#14213D]/55" onClick={() => setQuickViewProduct(null)} />
      <div className="relative w-full max-w-2xl bg-white rounded-[12px] border border-[#E5E1D8] overflow-hidden shadow-2xl grid grid-cols-1 sm:grid-cols-2">
        <button
          onClick={() => setQuickViewProduct(null)}
          aria-label="Close quick view"
          className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-white/95 text-[#14213D] flex items-center justify-center shadow-sm cursor-pointer"
        >
          <X size={18} />
        </button>

        <SafeImage
          src={quickViewProduct.images[0]}
          alt={quickViewProduct.name}
          aspectRatio={quickViewProduct.aspectRatio}
        />

        <div className="p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-[#2456E6]">
              {quickViewProduct.brand}
            </div>
            <h3 className="font-heading font-bold text-lg text-[#14213D] leading-snug">
              {quickViewProduct.name}
            </h3>
            <RatingStars rating={quickViewProduct.rating} count={quickViewProduct.reviewCount} />
            <PriceDisplay
              price={quickViewProduct.price}
              prior30DayLowestPrice={quickViewProduct.prior30DayLowestPrice}
            />
            <p className="text-sm text-[#5B6372] leading-relaxed">{quickViewProduct.shortSummary}</p>
          </div>

          <div className="space-y-2">
            <Button
              variant="buy"
              fullWidth
              onClick={() => {
                const defaultVariant = quickViewProduct.variants?.find((v) => v.stockQty > 0);
                addToCart(quickViewProduct, defaultVariant, 1, true);
                setQuickViewProduct(null);
              }}
            >
              <ShoppingCart size={17} />
              Add to Cart
            </Button>
            <Button
              variant="ghost"
              fullWidth
              onClick={() => {
                const slug = quickViewProduct.slug;
                setQuickViewProduct(null);
                navigate({ name: 'pdp', productSlug: slug });
              }}
            >
              View Full Details
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
