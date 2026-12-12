import React, { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useCatalog } from '../context/CatalogContext';
import { Button, formatInr } from '../components/ui/DesignPrimitives';
import { ProductCard } from '../components/product/ProductCard';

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

  const activeCategory = categories.find((c) => c.slug === selectedCat);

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
    setSelectedCat('all');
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
      onRemove: () => setSelectedCat('all'),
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
          <button
            onClick={() => setSelectedCat('all')}
            className={`w-full text-left px-3 py-2 rounded-lg text-sm cursor-pointer ${
              selectedCat === 'all'
                ? 'bg-[#14213D] text-white font-semibold'
                : 'text-[#1F2430] hover:bg-[#FAF8F5]'
            }`}
          >
            All Categories
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCat(c.slug)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm cursor-pointer ${
                selectedCat === c.slug
                  ? 'bg-[#14213D] text-white font-semibold'
                  : 'text-[#1F2430] hover:bg-[#FAF8F5]'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-heading font-bold text-sm text-[#14213D]">Max Price</h3>
          <span className="text-sm font-bold text-[#2456E6] tabular-nums">{formatInr(maxPrice)}</span>
        </div>
        <input
          type="range"
          min={500}
          max={20000}
          step={250}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#2456E6] cursor-pointer"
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
            className="w-4 h-4 rounded accent-[#2456E6]"
          />
          In Stock Only
        </label>
        <label className="flex items-center gap-2.5 text-sm text-[#1F2430] cursor-pointer">
          <input
            type="checkbox"
            checked={discountOnly}
            onChange={(e) => setDiscountOnly(e.target.checked)}
            className="w-4 h-4 rounded accent-[#2456E6]"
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
            className={`w-full text-left px-3 py-2 rounded-lg text-sm cursor-pointer ${
              minRating === r ? 'bg-[#2456E6]/10 text-[#2456E6] font-semibold' : 'hover:bg-[#FAF8F5]'
            }`}
          >
            {r === 0 ? 'All Ratings' : `${r}★ & above`}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <main className="max-w-[1320px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Breadcrumb + Category Banner */}
      <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 sm:p-7 shadow-[var(--shadow-soft)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs text-[#5B6372] flex items-center gap-1.5">
            <button onClick={() => navigate({ name: 'home' })} className="hover:text-[#2456E6] cursor-pointer">
              Home
            </button>
            <span>/</span>
            <span className="font-semibold text-[#14213D]">
              {activeCategory ? activeCategory.name : 'All Products'}
            </span>
          </div>
          <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-[#14213D]">
            {activeCategory ? activeCategory.name : 'All Products'}
          </h1>
          <p className="text-sm text-[#5B6372] max-w-2xl">
            {activeCategory
              ? activeCategory.description
              : 'Browse genuine products with clear 30-day price history and PIN-code delivery estimates.'}
          </p>
        </div>

        {/* Search within category */}
        <div className="w-full md:w-72 relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5B6372]" />
          <input
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Search in this list..."
            className="w-full h-11 pl-10 pr-3 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm focus:bg-white focus:border-[#2456E6] focus:outline-none"
          />
        </div>
      </div>

      {/* Main Content: Sidebar + Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 bg-white rounded-[12px] border border-[#E5E1D8] p-5 shadow-[var(--shadow-soft)] sticky top-24">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E5E1D8]">
            <span className="font-heading font-bold text-base text-[#14213D]">Filters</span>
            {activeChips.length > 0 && (
              <button onClick={clearAll} className="text-xs font-semibold text-[#2456E6] hover:underline cursor-pointer">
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#2456E6]/10 text-[#2456E6] text-xs font-semibold hover:bg-[#2456E6]/15 cursor-pointer"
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
  );
};
