import React, { useState } from 'react';
import { Package, Star } from 'lucide-react';

export type ButtonVariant = 'buy' | 'cart' | 'primary' | 'secondary' | 'ghost';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  fullWidth = false,
  isLoading = false,
  className = '',
  children,
  disabled,
  ...props
}) => {
  const base =
    'inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-[10px] font-semibold text-[15px] leading-tight transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99]';

  const variants: Record<ButtonVariant, string> = {
    buy: 'bg-[#F59E0B] text-[#14213D] hover:bg-[#D98806] shadow-sm font-bold',
    cart: 'bg-white text-[#14213D] border-2 border-[#14213D] hover:bg-[#14213D] hover:text-white',
    primary: 'bg-[#14213D] text-white hover:bg-[#1E3158] shadow-sm',
    secondary: 'bg-[#2456E6] text-white hover:bg-[#1D46C2] shadow-sm',
    ghost: 'bg-transparent text-[#14213D] hover:bg-[#14213D]/5 border border-[#E5E1D8]',
  };

  return (
    <button
      disabled={disabled || isLoading}
      className={`${base} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {isLoading ? (
        <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : null}
      {children}
    </button>
  );
};

interface BadgeProps {
  tone?: 'navy' | 'offer' | 'success' | 'neutral' | 'amber';
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ tone = 'neutral', children, className = '' }) => {
  const tones = {
    navy: 'bg-[#14213D] text-white',
    offer: 'bg-[#C62828] text-white',
    success: 'bg-[#137A46]/12 text-[#137A46] border border-[#137A46]/25',
    neutral: 'bg-[#FAF8F5] text-[#1F2430] border border-[#E5E1D8]',
    amber: 'bg-[#F59E0B]/20 text-[#14213D] border border-[#F59E0B]/40',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold tracking-wide ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
};

export const RatingStars: React.FC<{ rating: number; count?: number; size?: 'sm' | 'md' }> = ({
  rating,
  count,
  size = 'sm',
}) => {
  const starSize = size === 'sm' ? 14 : 16;
  return (
    <div className="inline-flex items-center gap-1.5" aria-label={`Rated ${rating} out of 5`}>
      <div className="inline-flex items-center gap-0.5 text-[#F59E0B]">
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            size={starSize}
            className={n <= Math.round(rating) ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-[#D6D1C7]'}
          />
        ))}
      </div>
      <span className="text-sm font-semibold text-[#1F2430] tabular-nums">{rating.toFixed(1)}</span>
      {typeof count === 'number' && (
        <span className="text-sm text-[#5B6372] tabular-nums">({count})</span>
      )}
    </div>
  );
};

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export const PriceDisplay: React.FC<{
  price: number;
  prior30DayLowestPrice?: number;
  size?: 'card' | 'pdp';
}> = ({ price, prior30DayLowestPrice, size = 'card' }) => {
  const hasDiscount = prior30DayLowestPrice && prior30DayLowestPrice > price;
  const pct = hasDiscount
    ? Math.round(((prior30DayLowestPrice - price) / prior30DayLowestPrice) * 100)
    : 0;

  return (
    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
      <span
        className={`font-heading font-extrabold text-[#14213D] tabular-nums ${
          size === 'pdp' ? 'text-3xl sm:text-4xl' : 'text-lg sm:text-xl'
        }`}
      >
        {formatInr(price)}
      </span>
      {hasDiscount && (
        <>
          <span className="text-sm text-[#5B6372] line-through tabular-nums" title="Lowest price in the last 30 days">
            {formatInr(prior30DayLowestPrice)}
          </span>
          <span className="text-xs font-bold text-[#C62828] bg-[#C62828]/10 px-2 py-0.5 rounded">
            Save {pct}%
          </span>
        </>
      )}
    </div>
  );
};

export const SafeImage: React.FC<{
  src?: string;
  alt: string;
  aspectRatio?: '1:1' | '4:5';
  className?: string;
}> = ({ src, alt, aspectRatio = '4:5', className = '' }) => {
  const [failed, setFailed] = useState(false);
  const ratioClass = aspectRatio === '1:1' ? 'aspect-square' : 'aspect-[4/5]';

  return (
    <div className={`relative overflow-hidden bg-[#F3EFE8] ${ratioClass} ${className}`}>
      {!src || failed ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#5B6372] p-4 text-center">
          <Package size={32} strokeWidth={1.5} />
          <span className="text-xs font-medium">{alt}</span>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      )}
    </div>
  );
};
