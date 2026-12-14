import React, { useId } from 'react';

type LogoSize = 'sm' | 'md' | 'lg';
type LogoTone = 'light' | 'dark';

const MARK_PX: Record<LogoSize, number> = { sm: 34, md: 42, lg: 52 };
const WORD_CLASS: Record<LogoSize, string> = {
  sm: 'text-[17px]',
  md: 'text-[19px] sm:text-[21px]',
  lg: 'text-[24px] sm:text-[26px]',
};
const DOT_CLASS: Record<LogoSize, string> = {
  sm: 'h-2.5 w-2.5',
  md: 'h-3 w-3',
  lg: 'h-3.5 w-3.5',
};

/**
 * BellaryNow brand mark: a glossy sky-blue squircle holding a white shopping
 * bag with a monogram "B", plus a live amber "now" pulse dot.
 */
export const BrandMark: React.FC<{ size?: LogoSize; className?: string; live?: boolean }> = ({
  size = 'md',
  className = '',
  live = true,
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const px = MARK_PX[size];

  return (
    <span
      className={`relative inline-flex shrink-0 ${className}`}
      style={{ width: px, height: px }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 48 48"
        width={px}
        height={px}
        className="drop-shadow-[0_6px_14px_rgba(2,132,199,0.38)]"
      >
        <defs>
          <linearGradient id={`${uid}-bg`} x1="6" y1="2" x2="42" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#7DD3FC" />
            <stop offset="0.45" stopColor="#0EA5E9" />
            <stop offset="1" stopColor="#0369A1" />
          </linearGradient>
          <linearGradient id={`${uid}-gloss`} x1="24" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.5" />
            <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${uid}-ink`} x1="18" y1="19" x2="31" y2="35" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#0EA5E9" />
            <stop offset="1" stopColor="#075985" />
          </linearGradient>
        </defs>

        {/* Squircle base */}
        <rect x="1" y="1" width="46" height="46" rx="14" fill={`url(#${uid}-bg)`} />
        {/* Top gloss */}
        <path d="M1 15C1 7.3 7.3 1 15 1h18c7.7 0 14 6.3 14 14v3C35 24 13 24 1 18z" fill={`url(#${uid}-gloss)`} />

        {/* Bag handle */}
        <path
          d="M18.5 16v-1.6a5.5 5.5 0 0 1 11 0V16"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
          fill="none"
        />
        {/* Bag body */}
        <rect x="11.5" y="15.5" width="25" height="22.5" rx="6.5" fill="#FFFFFF" />

        {/* Monogram B */}
        <path
          transform="translate(-0.85 0)"
          fillRule="evenodd"
          fill={`url(#${uid}-ink)`}
          d="M19 19.5h6.2c3 0 4.9 1.6 4.9 4 0 1.5-.8 2.6-2 3.1 1.6.5 2.6 1.8 2.6 3.5 0 2.6-2 4.4-5.2 4.4H19Z
             M22.6 22.3v3.6H25c1.2 0 1.9-.7 1.9-1.8s-.7-1.8-1.9-1.8Z
             M22.6 28.4v4h2.8c1.3 0 2.1-.7 2.1-2s-.8-2-2.1-2Z"
        />

        {/* Inner hairline highlight */}
        <rect x="1.6" y="1.6" width="44.8" height="44.8" rx="13.4" fill="none" stroke="#FFFFFF" strokeOpacity="0.35" />
      </svg>

      {live && (
        <span className={`absolute -top-1 -right-1 flex ${DOT_CLASS[size]}`}>
          <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FBBF24] opacity-60" />
          <span className="relative inline-flex h-full w-full rounded-full bg-gradient-to-br from-[#FDE68A] to-[#F59E0B] ring-2 ring-white" />
        </span>
      )}
    </span>
  );
};

/** "Bellary" + gradient "Now" wordmark. */
export const BrandWordmark: React.FC<{ size?: LogoSize; tone?: LogoTone; className?: string }> = ({
  size = 'md',
  tone = 'light',
  className = '',
}) => (
  <span
    className={`font-heading font-extrabold tracking-[-0.025em] leading-none whitespace-nowrap ${WORD_CLASS[size]} ${className}`}
  >
    <span className={tone === 'dark' ? 'text-white' : 'text-[#0C4A6E]'}>Bellary</span>
    <span
      className={`bg-clip-text text-transparent bg-gradient-to-r ${
        tone === 'dark' ? 'from-[#7DD3FC] to-[#38BDF8]' : 'from-[#0EA5E9] to-[#0369A1]'
      }`}
    >
      Now
    </span>
  </span>
);

/** Full lock-up: mark + wordmark + optional tagline. */
export const BrandLogo: React.FC<{
  size?: LogoSize;
  tone?: LogoTone;
  tagline?: string | false;
  className?: string;
  live?: boolean;
}> = ({ size = 'md', tone = 'light', tagline = "Ballari's Everyday Store", className = '', live = true }) => (
  <span className={`inline-flex items-center gap-2.5 sm:gap-3 ${className}`}>
    <BrandMark size={size} live={live} />
    <span className="flex flex-col min-w-0">
      <BrandWordmark size={size} tone={tone} />
      {tagline && (
        <span
          className={`hidden sm:block mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${
            tone === 'dark' ? 'text-white/60' : 'text-[#64748B]'
          }`}
        >
          {tagline}
        </span>
      )}
    </span>
  </span>
);
