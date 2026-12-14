import React from 'react';
import { useStore } from '../../context/StoreContext';
import { useCatalog } from '../../context/CatalogContext';
import { getCategoryTheme } from '../../utils/categoryTheme';

interface CategoryShortcutBarProps {
  activeSlug?: string;
}

export const CategoryShortcutBar: React.FC<CategoryShortcutBarProps> = ({ activeSlug }) => {
  const { navigate } = useStore();
  const { categories } = useCatalog();

  if (categories.length === 0) return null;

  const activeTheme = activeSlug ? getCategoryTheme(activeSlug) : null;

  return (
    <section
      aria-label="Category shortcuts"
      style={
        activeTheme
          ? { backgroundColor: activeTheme.bg, borderColor: activeTheme.border }
          : undefined
      }
      className={`border-b transition-colors duration-300 ${
        activeTheme ? '' : 'bg-white border-[#E5E1D8]'
      }`}
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-3">
        <div className="flex items-start gap-4 sm:gap-6 overflow-x-auto no-scrollbar py-1.5 px-1">
          {categories.map((cat) => {
            const theme = getCategoryTheme(cat.slug);
            const isActive = activeSlug === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate({ name: 'plp', categorySlug: cat.slug })}
                aria-current={isActive ? 'page' : undefined}
                style={
                  {
                    '--cat-bg': theme.bg,
                    '--cat-bg-strong': theme.bgStrong,
                    '--cat-border': theme.border,
                    '--cat-border-active': theme.borderActive,
                    '--cat-text': theme.text,
                    '--cat-ring': theme.ring,
                  } as React.CSSProperties
                }
                className="flex flex-col items-center gap-2 shrink-0 w-20 sm:w-24 group cursor-pointer focus:outline-none"
              >
                <div
                  className={`relative shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-[15%] overflow-hidden border-2 flex items-center justify-center transition-all duration-300 ease-out ${
                    isActive
                      ? '-translate-y-1 scale-105 bg-[var(--cat-bg-strong)] border-[var(--cat-border-active)] ring-4 ring-[var(--cat-ring)] shadow-[0_10px_24px_-6px_rgba(20,33,61,0.16)]'
                      : 'bg-[var(--cat-bg)] border-[var(--cat-border)] group-hover:-translate-y-1 group-hover:scale-105 group-hover:bg-[var(--cat-bg-strong)] group-hover:border-[var(--cat-border-active)] group-hover:ring-4 group-hover:ring-[var(--cat-ring)] group-hover:shadow-[0_10px_24px_-6px_rgba(20,33,61,0.14)]'
                  } group-focus-visible:ring-4 group-focus-visible:ring-[var(--cat-ring)]`}
                >
                  <span
                    className="font-heading font-extrabold text-lg opacity-50"
                    style={{ color: theme.text }}
                    aria-hidden="true"
                  >
                    {cat.name.charAt(0)}
                  </span>
                  {cat.imageUrl && (
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className={`absolute inset-0 w-full h-full object-cover transition-transform duration-300 ease-out ${
                        isActive ? 'scale-105' : 'group-hover:scale-110'
                      }`}
                    />
                  )}
                  <div
                    aria-hidden="true"
                    style={{ background: `linear-gradient(to top, ${theme.bgStrong}45, transparent)` }}
                    className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
                      isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                    }`}
                  />
                </div>
                <span
                  className={`w-full min-h-[2.25rem] text-xs sm:text-[13px] text-center leading-tight line-clamp-2 transition-colors duration-200 ${
                    isActive
                      ? 'font-bold text-[var(--cat-text)]'
                      : 'font-semibold text-[#14213D] group-hover:text-[var(--cat-text)]'
                  }`}
                >
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
