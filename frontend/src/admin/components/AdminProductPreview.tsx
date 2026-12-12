import React from 'react';
import { Truck } from 'lucide-react';
import { formatInr } from '../../components/ui/DesignPrimitives';

export const AdminProductPreview: React.FC<{
  name: string;
  brand: string;
  imageUrl?: string;
  basePrice: number;
  salePrice: number | null;
  freeDelivery: boolean;
  codAvailable: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
}> = ({
  name,
  brand,
  imageUrl,
  basePrice,
  salePrice,
  freeDelivery,
  codAvailable,
  isBestSeller,
  isNewArrival,
}) => {
  const activePrice = salePrice && salePrice > 0 ? salePrice : basePrice;
  const hasDiscount = basePrice > activePrice && activePrice > 0;
  const pct = hasDiscount ? Math.round(((basePrice - activePrice) / basePrice) * 100) : 0;

  return (
    <div className="bg-white rounded-[14px] border border-[#E5E1D8] overflow-hidden shadow-sm">
      <div className="relative aspect-[10/11] bg-[#F4F1EA]">
        {imageUrl ? (
          <img src={imageUrl} alt={name || 'Preview'} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-[#5B6372]">
            Upload photo to preview
          </div>
        )}
        <div className="absolute top-2.5 left-2.5 flex gap-1.5">
          {pct > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-[#C62828] text-white text-[11px] font-extrabold">
              {pct}% OFF
            </span>
          )}
          {isBestSeller ? (
            <span className="px-2.5 py-1 rounded-full bg-[#F59E0B] text-[#14213D] text-[11px] font-extrabold">
              Bestseller
            </span>
          ) : isNewArrival ? (
            <span className="px-2.5 py-1 rounded-full bg-[#14213D] text-white text-[11px] font-bold">
              New
            </span>
          ) : null}
        </div>
      </div>

      <div className="p-4 space-y-2">
        <div className="text-[11px] font-bold uppercase tracking-wider text-[#2456E6]">
          {brand || 'Bellary Online'}
        </div>
        <div className="font-heading font-bold text-sm text-[#14213D] line-clamp-2 min-h-[2.5rem]">
          {name || 'Product Title Preview'}
        </div>
        <div className="flex items-baseline gap-2">
          <span className="font-heading font-extrabold text-lg text-[#14213D] tabular-nums">
            {formatInr(activePrice || 0)}
          </span>
          {hasDiscount && (
            <span className="text-xs text-[#5B6372] line-through tabular-nums">
              {formatInr(basePrice)}
            </span>
          )}
        </div>
        <div className="flex items-center justify-between text-[11px] text-[#5B6372]">
          <span className="inline-flex items-center gap-1 font-semibold text-[#137A46]">
            <Truck size={12} />
            {freeDelivery ? 'Free Delivery' : 'Standard Delivery'}
          </span>
          <span>{codAvailable ? 'COD OK' : 'Prepaid Only'}</span>
        </div>
      </div>
    </div>
  );
};
