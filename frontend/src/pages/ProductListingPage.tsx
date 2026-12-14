import React, { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal, Tag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useCatalog } from '../context/CatalogContext';
import { Button, formatInr } from '../components/ui/DesignPrimitives';
import { ProductCard } from '../components/product/ProductCard';
import { getCategoryTheme } from '../utils/categoryTheme';

type SortOption = 'popularity' | 'newest' | 'price_asc' | 'price_desc' | 'rating';

export const ProductListingPage: React.FC<{
  categorySlug?: string;
  initialSearch?: string;
}> = ({ categorySlug, initialSearch = '' }) => {
  const { navigate } = useStore();
  const { categories, products } = useCatalog();
  const [localSearch, setLocalSearch] = useState(initialSearch);
  const [selectedCat, setSelectedCat] = useState<string>(categorySlug ?? 'all');
  const [maxPrice, setMaxPrice] = useState<number>(20000);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [minRating, setMinRating] = useState<number>(0);
  const [discountOnly, setDiscountOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortOption>('popularity');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setSelectedCat(categorySlug ?? 'all');
  }, [categorySlug]);

  const selectCategory = (slug: string) => {
    setSelectedCat(slug);
    navigate({ name: 'plp', categorySlug: slug === 'all' ? undefined : slug });
  };

  const activeCategory = categories.find((c) => c.slug === selectedCat);
  const theme = getCategoryTheme(selectedCat);

  const filteredProducts = useMemo(() => {
    const q = localSearch.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCat !== 'all' && p.categorySlug !== selectedCat) return false;
      if (p.price > maxPrice) return false;
      if (inStockOnly && p.stockQty <= 0) return false;
      if (p.rating < minRating) return false;
      if (discountOnly && (!p.discountPercent || p.discountPercent <= 0)) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.brand.toLowerCase().includes(q) &&
        !p.categoryName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'newest') return Number(Boolean(b.isNewArrival)) - Number(Boolean(a.isNewArrival));
      return b.reviewCount - a.reviewCount;
    });
  }, [products, selectedCat, maxPrice, inStockOnly, minRating, discountOnly, localSearch, sortBy]);

  const clearAll = () => {
    selectCategory('all');
    setMaxPrice(20000);
    setInStockOnly(false);
    setMinRating(0);
    setDiscountOnly(false);
    setLocalSearch('');
  };

  const activeChips = [
    selectedCat !== 'all' && {
      key: 'cat',
      label: activeCategory?.name ?? selectedCat,
      onRemove: () => selectCategory('all'),
    },
    maxPrice < 20000 && {
      key: 'price',
      label: `Up to ${formatInr(maxPrice)}`,
      onRemove: () => setMaxPrice(20000),
    },
    inStockOnly && {
      key: 'stock',
      label: 'In Stock Only',
      onRemove: () => setInStockOnly(false),
    },
    minRating > 0 && {
      key: 'rating',
      label: `${minRating}★ & above`,
      onRemove: () => setMinRating(0),
    },
    discountOnly && {
      key: 'discount',
      label: 'On Offer',
      onRemove: () => setDiscountOnly(false),
    },
  ].filter(Boolean) as { key: string; label: string; onRemove: () => void }[];

  const FilterControls = () => (
    <div className="space-y-6">
      {/* Category Filter */}
      <div>
        <h3 className="font-heading font-bold text-sm text-[#14213D] mb-2.5">Category</h3>
        <div className="space-y-1.5">
          {(() => {
            const allTheme = getCategoryTheme('all');
            const isAll = selectedCat === 'all';
            return (
              <button
                onClick={() => selectCategory('all')}
                style={
                  isAll
                    ? {
                        backgroundColor: allTheme.bgStrong,
                        borderColor: allTheme.borderActive,
                        color: allTheme.text,
                      }
                    : undefined
                }
                className={`w-full text-left px-3 py-2 rounded-lg text-sm border transition-all duration-200 cursor-pointer flex items-center gap-2 ${
                  isAll
                    ? 'font-semibold'
                    : 'border-transparent text-[#1F2430] hover:bg-[#FAF8F5]'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: allTheme.dot }}
                  aria-hidden="true"
                />
                All Categories
              </button>
            );
          })()}
          {categories.map((c) => {
            const catTheme = getCategoryTheme(c.slug);
            const isSelected = selectedCat === c.slug;
            return (
              <button
                key={c.id}
                onClick={() => selectCategory(c.slug)}
                style={
                  isSelected
                    ? {
                        backgroundColor: catTheme.bgStrong,
                        borderColor: catTheme.borderActive,
                        color: catTheme.text,
                      }
                    : undefined
                }
                className={`w-full text-left px-3 py-2 rounded-lg text-sm border transition-all duration-200 cursor-pointer flex items-center gap-2 ${
                  isSelected
                    ? 'font-semibold'
                    : 'border-transparent text-[#1F2430] hover:bg-[#FAF8F5]'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: catTheme.dot }}
                  aria-hidden="true"
                />
                {c.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-heading font-bold text-sm text-[#14213D]">Max Price</h3>
          <span
            className="text-sm font-bold tabular-nums transition-colors duration-300"
            style={{ color: theme.icon }}
          >
            {formatInr(maxPrice)}
          </span>
        </div>
        <input
          type="range"
          min={500}
          max={20000}
          step={250}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          style={{ accentColor: theme.icon }}
          className="w-full cursor-pointer"
        />
      </div>

      {/* Availability & Offers */}
      <div className="space-y-2.5">
        <h3 className="font-heading font-bold text-sm text-[#14213D]">Availability &amp; Offers</h3>
        <label className="flex items-center gap-2.5 text-sm text-[#1F2430] cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            style={{ accentColor: theme.icon }}
            className="w-4 h-4 rounded"
          />
          In Stock Only
        </label>
        <label className="flex items-center gap-2.5 text-sm text-[#1F2430] cursor-pointer">
          <input
            type="checkbox"
            checked={discountOnly}
            onChange={(e) => setDiscountOnly(e.target.checked)}
            style={{ accentColor: theme.icon }}
            className="w-4 h-4 rounded"
          />
          Special Offer / Discount
        </label>
      </div>

      {/* Customer Rating */}
      <div className="space-y-2">
        <h3 className="font-heading font-bold text-sm text-[#14213D]">Customer Rating</h3>
        {[4.5, 4, 0].map((r) => (
          <button
            key={r}
            onClick={() => setMinRating(r)}
            style={
              minRating === r
                ? { backgroundColor: theme.bgStrong, color: theme.text }
                : undefined
            }
            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors duration-200 cursor-pointer ${
              minRating === r ? 'font-semibold' : 'hover:bg-[#FAF8F5]'
            }`}
          >
            {r === 0 ? 'All Ratings' : `${r}★ & above`}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div
      className="min-h-screen transition-colors duration-300"
      style={{ backgroundColor: theme.pageBg }}
    >
      <main className="max-w-[1320px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Breadcrumb + Category Banner */}
        <div
          className="rounded-[14px] border p-5 sm:p-7 shadow-[var(--shadow-soft)] flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors duration-300"
          style={{ backgroundColor: theme.bg, borderColor: theme.border }}
        >
          <div className="space-y-2">
            <div className="text-xs text-[#5B6372] flex items-center gap-1.5">
              <button
                onClick={() => navigate({ name: 'home' })}
                className="hover:underline cursor-pointer"
                style={{ color: theme.icon }}
              >
                Home
              </button>
              <span>/</span>
              <span className="font-semibold" style={{ color: theme.text }}>
                {activeCategory ? activeCategory.name : 'All Products'}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span
                className="w-9 h-9 rounded-[10px] inline-flex items-center justify-center shrink-0 transition-colors duration-300"
                style={{ backgroundColor: theme.bgStrong, color: theme.icon }}
                aria-hidden="true"
              >
                <Tag size={18} />
              </span>
              <h1
                className="font-heading font-extrabold text-2xl sm:text-3xl transition-colors duration-300"
                style={{ color: theme.text }}
              >
                {activeCategory ? activeCategory.name : 'All Products'}
              </h1>
            </div>
            <p className="text-sm text-[#4B5563] max-w-2xl">
              {activeCategory
                ? activeCategory.description
                : 'Browse genuine products with clear 30-day price history and PIN-code delivery estimates.'}
            </p>
          </div>

          {/* Search within category */}
          <div className="w-full md:w-72 relative">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors duration-300"
              style={{ color: theme.icon }}
            />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search in this list..."
              style={{ borderColor: theme.border }}
              className="w-full h-11 pl-10 pr-3 rounded-[10px] border bg-white/90 text-sm focus:bg-white focus:outline-none transition-colors duration-200"
            />
          </div>
        </div>

        {/* Main Content: Sidebar + Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Desktop Sidebar */}
          <aside
            className="hidden lg:block lg:col-span-3 bg-white rounded-[12px] border p-5 shadow-[var(--shadow-soft)] sticky top-24 transition-colors duration-300"
            style={{ borderColor: theme.border }}
          >
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E5E1D8]">
              <span className="font-heading font-bold text-base text-[#14213D]">Filters</span>
              {activeChips.length > 0 && (
                <button
                  onClick={clearAll}
                  className="text-xs font-semibold hover:underline cursor-pointer"
                  style={{ color: theme.icon }}
                >
                  Clear All
                </button>
              )}
            </div>
          <FilterControls />
        </aside>

        {/* Product Grid Area */}
        <div className="lg:col-span-9 space-y-4">
          {/* Toolbar: Count, Mobile Filter Button, Sort */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-[12px] border border-[#E5E1D8] p-3.5">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                className="lg:hidden !min-h-[42px] !px-3.5"
                onClick={() => setMobileFiltersOpen(true)}
              >
                <SlidersHorizontal size={16} />
                Filters
              </Button>
              <span className="text-sm font-medium text-[#5B6372] tabular-nums">
                Showing <strong className="text-[#14213D]">{filteredProducts.length}</strong> products
              </span>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="plp-sort" className="text-xs font-semibold text-[#5B6372]">
                Sort by:
              </label>
              <select
                id="plp-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="h-10 px-3 rounded-[8px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm font-semibold text-[#14213D] focus:border-[#2456E6] focus:outline-none"
              >
                <option value="popularity">Popularity</option>
                <option value="newest">Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Customer Rating</option>
              </select>
            </div>
          </div>

          {/* Removable Filter Chips */}
          {activeChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  onClick={chip.onRemove}
                  style={{
                    backgroundColor: theme.bgStrong,
                    borderColor: theme.border,
                    color: theme.text,
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors duration-200 cursor-pointer"
                >
                  {chip.label}
                  <X size={13} />
                </button>
              ))}
              <button
                onClick={clearAll}
                className="text-xs font-semibold text-[#5B6372] hover:text-[#14213D] underline ml-1 cursor-pointer"
              >
                Clear All
              </button>
            </div>
          )}

          {/* Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-12 text-center space-y-3">
              <div className="font-heading font-bold text-lg text-[#14213D]">No matching products found</div>
              <p className="text-sm text-[#5B6372]">
                Try clearing some filters or searching with a broader keyword.
              </p>
              <Button variant="primary" onClick={clearAll}>
                Reset Filters
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Bottom Sheet Filters */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex items-end lg:hidden">
          <div className="fixed inset-0 bg-[#14213D]/50" onClick={() => setMobileFiltersOpen(false)} />
          <div className="relative w-full max-h-[85vh] bg-white rounded-t-[16px] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between p-4 border-b border-[#E5E1D8]">
              <h2 className="font-heading font-bold text-lg text-[#14213D]">Filter Products</h2>
              <button
                onClick={() => setMobileFiltersOpen(false)}
                className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-[#FAF8F5]"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1">
              <FilterControls />
            </div>
            <div className="p-4 border-t border-[#E5E1D8] grid grid-cols-2 gap-3 bg-[#FAF8F5]">
              <Button
                variant="ghost"
                onClick={() => {
                  clearAll();
                  setMobileFiltersOpen(false);
                }}
              >
                Clear All
              </Button>
              <Button variant="primary" onClick={() => setMobileFiltersOpen(false)}>
                Apply ({filteredProducts.length})
              </Button>
            </div>
          </div>
        </div>
      )}
      </main>
    </div>
  );
};
