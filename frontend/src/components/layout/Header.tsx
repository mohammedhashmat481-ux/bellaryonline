import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  Globe,
  Heart,
  Home,
  LayoutGrid,
  MapPin,
  Menu,
  Minus,
  Palette,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  Truck,
  User,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useCatalog } from '../../context/CatalogContext';
import { Button, formatInr, SafeImage } from '../ui/DesignPrimitives';

export const Header: React.FC = () => {
  const {
    route,
    navigate,
    cartCount,
    cart,
    cartSubtotal,
    isCartOpen,
    setIsCartOpen,
    updateCartQty,
    removeFromCart,
    wishlistIds,
    pinCheck,
    setPinCode,
    recentSearches,
    recordSearch,
    language,
    setLanguage,
    showToast,
  } = useStore();
  const { categories, products, settings } = useCatalog();

  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedSearch(searchTerm), 180);
    return () => window.clearTimeout(id);
  }, [searchTerm]);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState(pinCheck?.pinCode ?? '583101');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const suggestions = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return [];
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q)
    ).slice(0, 5);
  }, [debouncedSearch, products]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    recordSearch(searchTerm.trim());
    setSearchFocused(false);
    navigate({ name: 'plp', searchQuery: searchTerm.trim() });
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await setPinCode(pinInput);
    if (res.serviceable) {
      setPinModalOpen(false);
      showToast(`Delivery available for ${res.pinCode} (${res.estimateText})`);
    }
  };

  return (
    <>
      {/* 1. Announcement Bar */}
      <div className="bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#0284C7] text-white text-xs sm:text-sm py-2 px-4">
        <div className="max-w-[1320px] mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 truncate">
            <Truck size={15} className="text-[#F59E0B] shrink-0" />
            <span className="truncate">
              {settings.announcement || 'Free delivery above ₹499 in Ballari & Vijayanagara • 100% Genuine Products'}
            </span>
          </div>
          <div className="hidden md:flex items-center gap-4 shrink-0">
            <button
              onClick={() => navigate({ name: 'design-system' })}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F59E0B] hover:underline cursor-pointer"
            >
              <Palette size={14} />
              Phase 2 Design System
            </button>
            <div className="flex items-center gap-1 text-xs">
              <Globe size={14} className="text-white/75" />
              {(['EN', 'KN', 'HI'] as const).map((lang) => (
                <button
                  key={lang}
                  onClick={() => {
                    setLanguage(lang);
                    showToast(`Language switched to ${lang} (Preview)`);
                  }}
                  className={`px-1.5 py-0.5 rounded cursor-pointer ${
                    language === lang ? 'bg-white text-[#14213D] font-bold' : 'text-white/80 hover:text-white'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Main Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E5E1D8]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6">
          {/* Desktop + Mobile Top Row */}
          <div className="flex items-center justify-between gap-3 h-16 sm:h-[72px]">
            {/* Mobile Menu + Brand Logo */}
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-[10px] text-[#14213D] hover:bg-[#FAF8F5] cursor-pointer"
                aria-label="Open menu"
              >
                <Menu size={22} />
              </button>

              <button
                onClick={() => navigate({ name: 'home' })}
                className="flex items-center gap-2.5 text-left cursor-pointer group"
              >
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-[10px] bg-[#0284C7] text-white flex items-center justify-center font-heading font-extrabold text-lg shadow-sm group-hover:bg-[#0369A1] transition-colors">
                  BO
                </div>
                <div>
                  <span className="block font-heading font-extrabold text-base sm:text-lg text-[#0C4A6E] leading-none">
                    {settings.storeName || 'Bellary Online'}
                  </span>
                  <span className="hidden sm:block text-[11px] font-medium text-[#5B6372] mt-0.5">
                    Trusted Local &amp; National Store
                  </span>
                </div>
              </button>
            </div>

            {/* Desktop Category Mega Menu Trigger + PIN Code */}
            <div className="hidden lg:flex items-center gap-2 shrink-0">
              <div
                className="relative"
                onMouseEnter={() => setMegaMenuOpen(true)}
                onMouseLeave={() => setMegaMenuOpen(false)}
              >
                <button
                  onClick={() => setMegaMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-[10px] text-sm font-semibold text-[#14213D] hover:bg-[#FAF8F5] cursor-pointer"
                  aria-expanded={megaMenuOpen}
                >
                  <LayoutGrid size={17} />
                  Categories
                  <ChevronDown size={15} className={`transition-transform ${megaMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {megaMenuOpen && (
                  <div className="absolute left-0 top-full pt-2 w-[640px] z-50">
                    <div className="bg-white rounded-[12px] border border-[#E5E1D8] shadow-[var(--shadow-elevated)] p-5 grid grid-cols-2 gap-3">
                      {categories.map((cat) => (
                        <button
                          key={cat.id}
                          onClick={() => {
                            setMegaMenuOpen(false);
                            navigate({ name: 'plp', categorySlug: cat.slug });
                          }}
                          className="flex items-center gap-3 p-2.5 rounded-[10px] hover:bg-[#FAF8F5] text-left transition-colors cursor-pointer"
                        >
                          <img
                            src={cat.imageUrl}
                            alt={cat.name}
                            className="w-12 h-12 rounded-lg object-cover bg-[#F3EFE8] shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold text-sm text-[#14213D] truncate">{cat.name}</div>
                            <div className="text-xs text-[#5B6372] truncate">{cat.tagline}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={() => setPinModalOpen(true)}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] hover:border-[#2456E6] text-left cursor-pointer transition-colors"
              >
                <MapPin size={16} className="text-[#2456E6] shrink-0" />
                <div className="leading-tight">
                  <span className="block text-[11px] text-[#5B6372]">Deliver to</span>
                  <span className="block text-xs font-bold text-[#14213D] tabular-nums">
                    {pinCheck?.serviceable ? pinCheck.pinCode : 'Set PIN'}
                  </span>
                </div>
              </button>
            </div>

            {/* Wide Desktop Search */}
            <div className="hidden md:block flex-1 max-w-xl relative">
              <form onSubmit={handleSearchSubmit} className="relative">
                <Search
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5B6372] pointer-events-none"
                />
                <input
                  type="search"
                  value={searchTerm}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search headphones, cookware, cotton kurtas, oil..."
                  aria-label="Search products"
                  className="w-full h-11 pl-10 pr-24 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm text-[#1F2430] placeholder:text-[#5B6372] focus:bg-white focus:border-[#2456E6] focus:outline-none transition-colors"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 top-1.5 bottom-1.5 px-3.5 rounded-[8px] bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#0369A1] cursor-pointer"
                >
                  Search
                </button>
              </form>

              {/* Live Search Suggestions */}
              {searchFocused && (searchTerm.trim() || recentSearches.length > 0) && (
                <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-[12px] border border-[#E5E1D8] shadow-[var(--shadow-elevated)] p-3 z-50">
                  {searchTerm.trim() ? (
                    suggestions.length > 0 ? (
                      <div className="space-y-1">
                        <div className="px-2 py-1 text-xs font-semibold text-[#5B6372] uppercase tracking-wider">
                          Matching Products
                        </div>
                        {suggestions.map((item) => (
                          <button
                            key={item.id}
                            onMouseDown={() => {
                              recordSearch(item.name);
                              navigate({ name: 'pdp', productSlug: item.slug });
                            }}
                            className="w-full flex items-center gap-3 p-2 rounded-[10px] hover:bg-[#FAF8F5] text-left cursor-pointer"
                          >
                            <img
                              src={item.images[0]}
                              alt={item.name}
                              className="w-10 h-10 rounded-md object-cover bg-[#F3EFE8] shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium text-[#1F2430] truncate">{item.name}</div>
                              <div className="text-xs text-[#5B6372]">{item.categoryName}</div>
                            </div>
                            <div className="text-sm font-bold text-[#14213D] tabular-nums">
                              {formatInr(item.price)}
                            </div>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="p-4 text-center text-sm text-[#5B6372]">
                        No exact matches for "{searchTerm}". Try searching "Cotton", "Oil", or "Charger".
                      </div>
                    )
                  ) : (
                    <div>
                      <div className="px-2 py-1 text-xs font-semibold text-[#5B6372] uppercase tracking-wider">
                        Recent Searches
                      </div>
                      <div className="flex flex-wrap gap-2 p-2">
                        {recentSearches.map((term) => (
                          <button
                            key={term}
                            onMouseDown={() => {
                              setSearchTerm(term);
                              navigate({ name: 'plp', searchQuery: term });
                            }}
                            className="px-3 py-1.5 rounded-full bg-[#FAF8F5] border border-[#E5E1D8] text-xs font-medium text-[#1F2430] hover:border-[#2456E6] cursor-pointer"
                          >
                            {term}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Actions: Account, Wishlist, Cart */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                onClick={() => navigate({ name: 'account' })}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2.5 rounded-[10px] text-sm font-medium text-[#1F2430] hover:bg-[#FAF8F5] cursor-pointer"
              >
                <User size={19} />
                <span className="hidden xl:inline">Account</span>
              </button>

              <button
                onClick={() => showToast(`${wishlistIds.length} saved items in your Wishlist`)}
                className="relative inline-flex items-center justify-center sm:gap-1.5 w-11 h-11 sm:w-auto sm:px-3 rounded-[10px] text-sm font-medium text-[#1F2430] hover:bg-[#FAF8F5] cursor-pointer"
                aria-label="Wishlist"
              >
                <Heart size={19} />
                <span className="hidden xl:inline">Wishlist</span>
                {wishlistIds.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 sm:static inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#2456E6] text-white text-[11px] font-bold tabular-nums">
                    {wishlistIds.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => setIsCartOpen(true)}
                className="relative inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-[10px] bg-[#0284C7] text-white text-sm font-semibold hover:bg-[#0369A1] cursor-pointer transition-colors shadow-xs"
                aria-label="Open Cart"
              >
                <ShoppingBag size={18} />
                <span className="hidden sm:inline">Cart</span>
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#F59E0B] text-[#14213D] text-xs font-extrabold tabular-nums">
                  {cartCount}
                </span>
              </button>
            </div>
          </div>

          {/* Mobile Always-Visible Search Row */}
          <div className="md:hidden pb-3">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5B6372] pointer-events-none"
              />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search products, categories..."
                aria-label="Search products on mobile"
                className="w-full h-11 pl-10 pr-20 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm text-[#1F2430] focus:bg-white focus:border-[#2456E6] focus:outline-none"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1.5 bottom-1.5 px-3 rounded-[8px] bg-[#0284C7] text-white text-xs font-semibold"
              >
                Go
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* 3. Mobile Bottom Navigation Bar (hidden on PDP so sticky purchase bar covers nothing) */}
      {route.name !== 'pdp' && (
        <nav
          aria-label="Mobile bottom navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#E5E1D8] px-2 pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-5 h-16">
            {[
              {
                label: 'Home',
                icon: Home,
                active: route.name === 'home',
                onClick: () => navigate({ name: 'home' }),
              },
              {
                label: 'Categories',
                icon: LayoutGrid,
                active: route.name === 'plp',
                onClick: () => navigate({ name: 'plp' }),
              },
              {
                label: 'Search',
                icon: Search,
                active: false,
                onClick: () => navigate({ name: 'plp', searchQuery: '' }),
              },
              {
                label: 'Wishlist',
                icon: Heart,
                active: false,
                onClick: () => showToast(`${wishlistIds.length} saved items in Wishlist`),
              },
              {
                label: 'Account',
                icon: User,
                active: route.name === 'account',
                onClick: () => navigate({ name: 'account' }),
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  onClick={item.onClick}
                  className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium cursor-pointer ${
                    item.active ? 'text-[#2456E6] font-semibold' : 'text-[#5B6372]'
                  }`}
                >
                  <Icon size={20} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* 4. Mobile Slide-Out Menu Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-[#14213D]/50" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-80 max-w-[85vw] bg-white h-full flex flex-col shadow-xl">
            <div className="flex items-center justify-between p-4 border-b border-[#E5E1D8]">
              <span className="font-heading font-bold text-lg text-[#14213D]">Bellary Online</span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-[#FAF8F5]"
                aria-label="Close menu"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-4 space-y-4 overflow-y-auto flex-1">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setPinModalOpen(true);
                }}
                className="w-full flex items-center gap-3 p-3 rounded-[10px] bg-[#FAF8F5] border border-[#E5E1D8] text-left"
              >
                <MapPin size={18} className="text-[#2456E6]" />
                <div>
                  <div className="text-xs text-[#5B6372]">Delivery PIN Code</div>
                  <div className="text-sm font-bold text-[#14213D]">
                    {pinCheck?.pinCode} — {pinCheck?.estimateText}
                  </div>
                </div>
              </button>

              <div>
                <div className="text-xs font-bold text-[#5B6372] uppercase tracking-wider mb-2">
                  Shop by Category
                </div>
                <div className="space-y-1">
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => {
                        setMobileMenuOpen(false);
                        navigate({ name: 'plp', categorySlug: cat.slug });
                      }}
                      className="w-full flex items-center justify-between px-3 py-3 rounded-[10px] text-sm font-medium text-[#1F2430] hover:bg-[#FAF8F5]"
                    >
                      <span>{cat.name}</span>
                      <span className="text-xs text-[#5B6372]">{cat.productCount}</span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate({ name: 'design-system' });
                }}
                className="w-full flex items-center gap-2 px-3 py-3 rounded-[10px] bg-[#14213D]/5 text-[#14213D] text-sm font-semibold"
              >
                <Palette size={17} />
                View Phase 2 Design System
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. PIN Code Delivery Check Modal */}
      {pinModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-[#14213D]/50" onClick={() => setPinModalOpen(false)} />
          <div className="relative w-full max-w-md bg-white rounded-[12px] border border-[#E5E1D8] p-6 shadow-[var(--shadow-elevated)]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-heading font-bold text-lg text-[#14213D]">Check Delivery PIN Code</h3>
              <button
                onClick={() => setPinModalOpen(false)}
                className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-[#FAF8F5] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-sm text-[#5B6372] mb-4">
              Enter your 6-digit Indian PIN code to see real delivery speed and charges.
            </p>
            <form onSubmit={handlePinSubmit} className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 583101"
                className="flex-1 h-12 px-3.5 rounded-[10px] border border-[#E5E1D8] text-base font-semibold tabular-nums focus:border-[#2456E6] focus:outline-none"
              />
              <Button type="submit" variant="primary">
                Check
              </Button>
            </form>
            {pinCheck && (
              <div
                className={`mt-4 p-3 rounded-[10px] text-sm ${
                  pinCheck.serviceable
                    ? 'bg-[#137A46]/10 text-[#137A46]'
                    : 'bg-[#C62828]/10 text-[#C62828]'
                }`}
              >
                {pinCheck.serviceable ? (
                  <>
                    <div className="font-bold">{pinCheck.areaName}</div>
                    <div>
                      {pinCheck.estimateText} • Free above {formatInr(pinCheck.freeAbove)}
                    </div>
                  </>
                ) : (
                  <div>{pinCheck.estimateText}</div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 6. Slide-Over Side Cart Drawer */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-[#14213D]/50" onClick={() => setIsCartOpen(false)} />
          <div className="relative w-full max-w-md bg-white h-full flex flex-col shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-[#E5E1D8]">
              <div className="flex items-center gap-2">
                <ShoppingBag size={20} className="text-[#14213D]" />
                <h2 className="font-heading font-bold text-lg text-[#14213D]">
                  Your Cart ({cartCount})
                </h2>
              </div>
              <button
                onClick={() => setIsCartOpen(false)}
                className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-[#FAF8F5] cursor-pointer"
                aria-label="Close cart"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {cart.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <div className="w-14 h-14 mx-auto rounded-full bg-[#FAF8F5] flex items-center justify-center text-[#5B6372]">
                    <ShoppingBag size={24} />
                  </div>
                  <div className="font-heading font-bold text-base text-[#14213D]">Your cart is empty</div>
                  <p className="text-sm text-[#5B6372]">
                    Add products to see delivery estimates and total savings.
                  </p>
                  <Button
                    variant="primary"
                    onClick={() => {
                      setIsCartOpen(false);
                      navigate({ name: 'plp' });
                    }}
                  >
                    Explore Products
                  </Button>
                </div>
              ) : (
                cart.map((item) => {
                  const unitPrice = item.variant?.price ?? item.product.price;
                  return (
                    <div
                      key={`${item.product.id}-${item.variant?.id ?? 'base'}`}
                      className="flex gap-3 p-3 rounded-[12px] border border-[#E5E1D8] bg-[#FAF8F5]/50"
                    >
                      <div className="w-20 shrink-0 rounded-lg overflow-hidden">
                        <SafeImage
                          src={item.product.images[0]}
                          alt={item.product.name}
                          aspectRatio="1:1"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-[#14213D] line-clamp-2">
                          {item.product.name}
                        </div>
                        {item.variant && (
                          <div className="text-xs text-[#5B6372] mt-0.5">Option: {item.variant.label}</div>
                        )}
                        <div className="text-sm font-bold text-[#14213D] mt-1 tabular-nums">
                          {formatInr(unitPrice)}
                        </div>
                        <div className="flex items-center justify-between mt-2">
                          <div className="inline-flex items-center border border-[#E5E1D8] rounded-lg bg-white">
                            <button
                              onClick={() =>
                                updateCartQty(item.product.id, item.variant?.id, item.quantity - 1)
                              }
                              className="w-8 h-8 flex items-center justify-center text-[#14213D] hover:bg-[#FAF8F5] cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              <Minus size={14} />
                            </button>
                            <span className="w-8 text-center text-sm font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() =>
                                updateCartQty(item.product.id, item.variant?.id, item.quantity + 1)
                              }
                              className="w-8 h-8 flex items-center justify-center text-[#14213D] hover:bg-[#FAF8F5] cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                          <button
                            onClick={() => removeFromCart(item.product.id, item.variant?.id)}
                            className="p-2 text-[#5B6372] hover:text-[#C62828] cursor-pointer"
                            aria-label="Remove item"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-5 border-t border-[#E5E1D8] bg-[#FAF8F5] space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#5B6372]">Subtotal (inclusive of taxes)</span>
                  <span className="font-heading font-extrabold text-lg text-[#14213D] tabular-nums">
                    {formatInr(cartSubtotal)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <Button
                    variant="cart"
                    onClick={() => {
                      setIsCartOpen(false);
                      navigate({ name: 'cart' });
                    }}
                  >
                    View Full Cart
                  </Button>
                  <Button
                    variant="buy"
                    onClick={() => {
                      setIsCartOpen(false);
                      navigate({ name: 'checkout' });
                    }}
                  >
                    Proceed to Checkout
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
