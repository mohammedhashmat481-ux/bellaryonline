import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useCatalog } from '../context/CatalogContext';
import { HomeAd } from '../types/store';
import { Badge, Button, formatInr, SafeImage } from '../components/ui/DesignPrimitives';
import { ProductCard } from '../components/product/ProductCard';

function useCountdown(targetIso?: string) {
  const [remaining, setRemaining] = useState('');
  useEffect(() => {
    if (!targetIso) return;
    const tick = () => {
      const diff = new Date(targetIso).getTime() - Date.now();
      if (diff <= 0) {
        setRemaining('Ended');
        return;
      }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setRemaining(`${String(h).padStart(2, '0')}h : ${String(m).padStart(2, '0')}m : ${String(s).padStart(2, '0')}s`);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [targetIso]);
  return remaining;
}

export const HomePage: React.FC = () => {
  const { navigate, recentlyViewedIds, showToast } = useStore();
  const { categories, products, homeAds, offers, loading } = useCatalog();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);

  const todaysDeals = products.filter(
    (p) => Boolean(p.dealEndsAt) && new Date(p.dealEndsAt as string).getTime() > Date.now()
  );
  const trending = products.filter((p) => p.isTrending);
  const bestSellers = products.filter((p) => p.isBestSeller);
  const featured = products.filter((p) => p.isFeatured);
  const newArrivals = products.filter((p) => p.isNewArrival);
  const featuredAndNew = [...featured, ...newArrivals].filter(
    (p, idx, arr) => arr.findIndex((x) => x.id === p.id) === idx
  );
  const upcomingOffers = offers.filter((o) => o.isUpcoming);
  const recentlyViewed = products.filter((p) => recentlyViewedIds.includes(p.id));
  const verifiedReviews = products.flatMap((p) => p.reviews).slice(0, 2);
  const dealCountdown = useCountdown(todaysDeals[0]?.dealEndsAt);

  const spotlightAds = homeAds.filter((a) => a.slot === 'spotlight').slice(0, 1);
  const sideAds = homeAds.filter((a) => a.slot === 'side').slice(0, 2);
  const miniAds = homeAds.filter((a) => a.slot === 'mini').slice(0, 4);

  const openAd = (ad: HomeAd) => {
    if (ad.linkType === 'product' && ad.linkValue) {
      navigate({ name: 'pdp', productSlug: ad.linkValue });
    } else if (ad.linkType === 'category') {
      navigate({ name: 'plp', categorySlug: ad.linkValue || undefined });
    } else if (ad.linkType === 'booking') {
      navigate({ name: 'booking' });
    } else if (ad.linkType === 'url' && ad.linkValue) {
      window.open(ad.linkValue, '_blank', 'noopener,noreferrer');
    } else {
      navigate({ name: 'plp' });
    }
  };

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) {
      showToast('Please enter your email address first.');
      return;
    }
    if (!consentChecked) {
      showToast('Please tick the consent box if you want to receive offers.');
      return;
    }
    showToast('Subscribed! You can unsubscribe anytime.');
    setNewsletterEmail('');
    setConsentChecked(false);
  };

  return (
    <main className="space-y-12 sm:space-y-16 pb-10">
      {/* 1. Category Shortcuts */}
      {categories.length > 0 && (
        <section aria-label="Category shortcuts" className="bg-white border-b border-[#E5E1D8]">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-4">
            <div className="flex items-start gap-4 sm:gap-6 overflow-x-auto no-scrollbar">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => navigate({ name: 'plp', categorySlug: cat.slug })}
                  className="flex flex-col items-center gap-2 shrink-0 w-20 sm:w-24 group cursor-pointer"
                >
                  <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-[15%] overflow-hidden border-2 border-[#E5E1D8] group-hover:border-[#2456E6] transition-colors bg-[#F3EFE8] flex items-center justify-center">
                    <span className="font-heading font-extrabold text-lg text-[#14213D]/40" aria-hidden="true">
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
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <span className="text-xs sm:text-[13px] font-semibold text-[#14213D] text-center leading-tight line-clamp-2 min-h-[2.2rem] group-hover:text-[#0284C7]">
                    {cat.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 2. Featured Product Ads & Offer Sub-Sections (Bento Ad Grid) */}
      {(spotlightAds.length > 0 || sideAds.length > 0 || miniAds.length > 0) && (
        <section
          aria-label="Featured product ads and top offers"
          className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-3.5 sm:space-y-4"
        >
          {(spotlightAds.length > 0 || sideAds.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-3.5 sm:gap-4">
              {spotlightAds.map((ad) => (
                <div
                  key={ad.id}
                  onClick={() => openAd(ad)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openAd(ad);
                    }
                  }}
                  className="md:col-span-2 lg:col-span-6 rounded-[16px] bg-gradient-to-br from-[#F0F9FF] via-[#E0F2FE] to-[#BAE6FD] text-[#0C4A6E] overflow-hidden border border-[#BAE6FD] shadow-[var(--shadow-soft)] hover:shadow-[var(--shadow-elevated)] transition-all grid grid-cols-1 sm:grid-cols-12 cursor-pointer group"
                >
                  <div className="sm:col-span-7 p-5 sm:p-7 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white text-[#0284C7] text-[11px] font-extrabold tracking-wide shadow-2xs border border-[#BAE6FD]">
                          <Sparkles size={12} />
                          {ad.tag}
                        </span>
                        {ad.discountBadge && <Badge tone="offer">{ad.discountBadge}</Badge>}
                      </div>
                      <h1 className="font-heading font-extrabold text-xl sm:text-2xl lg:text-[26px] leading-snug text-[#0C4A6E] group-hover:text-[#0284C7] transition-colors">
                        {ad.title}
                      </h1>
                      {ad.subtitle && (
                        <p className="text-xs sm:text-sm text-[#0C4A6E]/80 leading-relaxed">{ad.subtitle}</p>
                      )}
                    </div>

                    <div className="space-y-3 pt-1">
                      {ad.price !== null && (
                        <div className="flex items-baseline gap-2.5">
                          <span className="font-heading font-extrabold text-2xl sm:text-3xl text-[#0C4A6E] tabular-nums">
                            {ad.pricePrefix ? `${ad.pricePrefix} ` : ''}
                            {formatInr(ad.price)}
                          </span>
                          {ad.compareAtPrice && ad.compareAtPrice > ad.price && (
                            <span className="text-xs sm:text-sm text-[#0C4A6E]/60 line-through tabular-nums">
                              30d low: {formatInr(ad.compareAtPrice)}
                            </span>
                          )}
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[10px] bg-[#0284C7] group-hover:bg-[#0369A1] text-white font-bold text-xs sm:text-sm shadow-sm transition-colors">
                          {ad.ctaText}
                          <ArrowRight size={15} />
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate({ name: 'plp' });
                          }}
                          className="px-3.5 py-2.5 rounded-[10px] bg-white/90 border border-[#BAE6FD] text-xs font-bold text-[#0C4A6E] hover:bg-white cursor-pointer"
                        >
                          All Deals
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="sm:col-span-5 relative min-h-[190px] sm:min-h-[240px] bg-[#E0F2FE] overflow-hidden">
                    <img
                      src={ad.imageUrl}
                      alt={ad.title}
                      loading="eager"
                      fetchPriority="high"
                      decoding="async"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-500"
                    />
                  </div>
                </div>
              ))}

              {sideAds.map((ad) => (
                <button
                  key={ad.id}
                  type="button"
                  onClick={() => openAd(ad)}
                  className="lg:col-span-3 rounded-[16px] bg-white border border-[#E5E1D8] overflow-hidden shadow-[var(--shadow-soft)] hover:border-[#0284C7] hover:shadow-[var(--shadow-elevated)] hover:-translate-y-0.5 transition-all flex flex-col justify-between text-left cursor-pointer group"
                >
                  <div className="relative h-32 w-full bg-[#F0F9FF] overflow-hidden">
                    <img
                      src={ad.imageUrl}
                      alt={ad.title}
                      loading="eager"
                      decoding="async"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-500"
                    />
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-white/95 text-[#0284C7] text-[10px] font-extrabold uppercase tracking-wider shadow-2xs">
                        {ad.tag}
                      </span>
                      {ad.isSponsored && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-white/90 text-[#5B6372]">
                          Sponsored
                        </span>
                      )}
                    </div>
                    {ad.discountBadge && (
                      <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-[#C62828] text-white text-[10px] font-extrabold shadow-2xs">
                        {ad.discountBadge}
                      </span>
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-2.5 w-full">
                    <div>
                      <h2 className="font-heading font-bold text-sm sm:text-base text-[#14213D] leading-snug line-clamp-2 group-hover:text-[#0284C7]">
                        {ad.title}
                      </h2>
                      {ad.subtitle && (
                        <p className="text-xs text-[#5B6372] line-clamp-1 mt-0.5">{ad.subtitle}</p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F0ECE3] w-full">
                      {ad.price !== null && (
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-heading font-extrabold text-lg text-[#0C4A6E] tabular-nums">
                            {ad.pricePrefix ? `${ad.pricePrefix} ` : ''}
                            {formatInr(ad.price)}
                          </span>
                          {ad.compareAtPrice && ad.compareAtPrice > ad.price && (
                            <span className="text-xs text-[#5B6372] line-through tabular-nums">
                              {formatInr(ad.compareAtPrice)}
                            </span>
                          )}
                        </div>
                      )}
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F0F9FF] text-xs font-bold text-[#0284C7] group-hover:bg-[#0284C7] group-hover:text-white transition-colors shrink-0">
                        {ad.ctaText} <ArrowRight size={12} />
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {miniAds.length > 0 && (
            <div className="grid grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {miniAds.map((ad) => (
                <button
                  key={ad.id}
                  type="button"
                  onClick={() => openAd(ad)}
                  className="rounded-[14px] bg-white border border-[#E5E1D8] p-3 flex items-center gap-3 shadow-[var(--shadow-soft)] hover:border-[#0284C7] hover:bg-[#F0F9FF]/40 hover:shadow-[var(--shadow-elevated)] transition-all text-left cursor-pointer group"
                >
                  <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-[10px] overflow-hidden bg-[#F0F9FF] border border-[#E0F2FE] shrink-0">
                    <img
                      src={ad.imageUrl}
                      alt={ad.title}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#2456E6] truncate">
                        {ad.tag}
                      </span>
                      {ad.isSponsored ? (
                        <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-[#FAF8F5] text-[#5B6372] shrink-0">
                          Ad
                        </span>
                      ) : ad.discountBadge ? (
                        <span className="text-[10px] font-bold text-[#C62828] shrink-0">
                          {ad.discountBadge}
                        </span>
                      ) : null}
                    </div>
                    <div className="font-heading font-bold text-xs sm:text-sm text-[#14213D] truncate group-hover:text-[#2456E6] mt-0.5">
                      {ad.title}
                    </div>
                    {ad.price !== null && (
                      <div className="flex items-baseline gap-1.5 mt-1">
                        <span className="font-heading font-extrabold text-sm text-[#14213D] tabular-nums">
                          {ad.pricePrefix ? `${ad.pricePrefix} ` : ''}
                          {formatInr(ad.price)}
                        </span>
                        {ad.compareAtPrice && ad.compareAtPrice > ad.price && (
                          <span className="text-[11px] text-[#5B6372] line-through tabular-nums">
                            {formatInr(ad.compareAtPrice)}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 3. Trust Strip */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: Truck, title: 'Fast Local & India Delivery', desc: 'Check exact arrival by PIN code' },
            { icon: ShieldCheck, title: '100% Genuine & Warrantied', desc: 'Verified brands & clear origin' },
            { icon: RefreshCw, title: 'Easy Trackable Returns', desc: 'Simple step-by-step pickup' },
            { icon: CheckCircle2, title: 'Honest 30-Day Pricing', desc: 'No fake countdowns or hidden fees' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3.5 p-4 rounded-[12px] bg-white border border-[#E5E1D8] shadow-[var(--shadow-soft)]"
              >
                <div className="w-10 h-10 rounded-[10px] bg-[#2456E6]/10 text-[#2456E6] flex items-center justify-center shrink-0">
                  <Icon size={20} />
                </div>
                <div>
                  <h2 className="font-heading font-bold text-sm text-[#14213D]">{item.title}</h2>
                  <p className="text-xs text-[#5B6372] mt-0.5">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {loading && products.length === 0 ? (
        <section className="max-w-[1320px] mx-auto px-4 sm:px-6 grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-4 gap-4 animate-pulse">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-80 rounded-[14px] bg-[#E5E1D8]/50" />
          ))}
        </section>
      ) : null}

      {/* 4. Today's Deals & Special Offers */}
      {todaysDeals.length > 0 && (
        <section className="max-w-[1320px] mx-auto px-4 sm:px-6">
          <div className="rounded-[16px] bg-gradient-to-br from-white via-[#FFFDF9] to-[#F9F2E3] border border-[#E5DEC9] p-4 sm:p-6 lg:p-7 shadow-[var(--shadow-soft)] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#C62828] mb-1">
                  <span className="w-2 h-2 rounded-full bg-[#C62828] animate-pulse" />
                  Limited-Time Price Drops
                </span>
                <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-[#14213D]">
                  Today&apos;s Deals &amp; Special Offers
                </h2>
                <p className="text-sm text-[#5B6372] mt-0.5">
                  Verified savings compared to the lowest price in the last 30 days.
                </p>
              </div>
              {dealCountdown && (
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[10px] bg-[#0284C7] text-white font-semibold text-xs sm:text-sm tabular-nums shadow-sm">
                  <Clock size={15} className="text-[#FEF08A]" />
                  <span>Ends in</span>
                  <span className="text-[#FEF08A] font-extrabold">{dealCountdown}</span>
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
              {todaysDeals.slice(0, 4).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. Trending Products */}
      {trending.length > 0 && (
        <section className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-5">
          <div className="flex items-end justify-between gap-3">
            <div>
              <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[#2456E6] mb-1">
                Popular This Week
              </span>
              <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-[#14213D]">
                Trending Now
              </h2>
              <p className="text-sm text-[#5B6372] mt-0.5">Most viewed and ordered by shoppers across India.</p>
            </div>
            <Button variant="ghost" onClick={() => navigate({ name: 'plp' })}>
              View All <ArrowRight size={15} />
            </Button>
          </div>
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {trending.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 6. Shop by Category */}
      {categories.length > 0 && (
        <section className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-5">
          <div>
            <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-[#14213D]">
              Shop by Category
            </h2>
            <p className="text-sm text-[#5B6372] mt-1">Browse clearly organised departments.</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => navigate({ name: 'plp', categorySlug: cat.slug })}
                className="group bg-white rounded-[12px] border border-[#E5E1D8] overflow-hidden shadow-[var(--shadow-soft)] hover:shadow-[var(--shadow-elevated)] transition-all text-left flex flex-col cursor-pointer"
              >
                <SafeImage src={cat.imageUrl} alt={cat.name} aspectRatio="1:1" />
                <div className="p-3.5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="font-heading font-bold text-sm text-[#14213D] group-hover:text-[#2456E6]">
                      {cat.name}
                    </div>
                    <div className="text-xs text-[#5B6372] mt-1 line-clamp-2">{cat.tagline}</div>
                  </div>
                  <div className="text-xs font-semibold text-[#2456E6] mt-2 inline-flex items-center gap-1">
                    Explore <ArrowRight size={13} />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 7. Best Sellers */}
      {bestSellers.length > 0 && (
        <section className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-5">
          <div className="flex items-end justify-between gap-3">
            <div>
              <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[#F59E0B] mb-1">
                Most Loved by Customers
              </span>
              <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-[#14213D]">Best Sellers</h2>
              <p className="text-sm text-[#5B6372] mt-0.5">Top-rated essentials with verified reviews.</p>
            </div>
            <Button variant="ghost" onClick={() => navigate({ name: 'plp' })}>
              See All <ArrowRight size={15} />
            </Button>
          </div>
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {bestSellers.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 8. Featured & New Arrivals (fallback to all products if no flags set) */}
      {(featuredAndNew.length > 0 || products.length > 0) && (
        <section className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-5">
          <div className="flex items-end justify-between gap-3">
            <div>
              <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[#137A46] mb-1">
                Fresh &amp; Curated
              </span>
              <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-[#14213D]">
                {featuredAndNew.length > 0 ? 'Featured & New Arrivals' : 'All Products'}
              </h2>
              <p className="text-sm text-[#5B6372] mt-0.5">Handpicked additions for home, wardrobe and daily care.</p>
            </div>
            <Button variant="ghost" onClick={() => navigate({ name: 'plp' })}>
              Browse All <ArrowRight size={15} />
            </Button>
          </div>
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {(featuredAndNew.length > 0 ? featuredAndNew : products).slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 10. Upcoming Deals */}
      {upcomingOffers.length > 0 && (
        <section className="max-w-[1320px] mx-auto px-4 sm:px-6">
          <div className="rounded-[12px] bg-white border border-[#E5E1D8] p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-[var(--shadow-soft)]">
            <div className="space-y-2">
              <Badge tone="navy">
                <CalendarClock size={14} />
                Upcoming Deal
              </Badge>
              <h2 className="font-heading font-extrabold text-xl sm:text-2xl text-[#14213D]">
                {upcomingOffers[0].title}
              </h2>
              <p className="text-sm text-[#5B6372]">{upcomingOffers[0].subtitle}</p>
              <p className="text-xs font-semibold text-[#2456E6]">
                Starts {new Date(upcomingOffers[0].startsAt).toLocaleDateString('en-IN')}
                {upcomingOffers[0].code ? ` • Code: ${upcomingOffers[0].code}` : ''}
              </p>
            </div>
            <Button
              variant="secondary"
              onClick={() =>
                navigate({ name: 'plp', categorySlug: upcomingOffers[0].categorySlug })
              }
            >
              View Deal
            </Button>
          </div>
        </section>
      )}

      {/* 11. Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <section className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-5">
          <h2 className="font-heading font-extrabold text-2xl text-[#14213D]">Recently Viewed</h2>
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {recentlyViewed.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 12. Why Shop With Us & 13. Verified Customer Reviews */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className={`${verifiedReviews.length > 0 ? 'lg:col-span-5' : 'lg:col-span-12'} bg-gradient-to-br from-[#0284C7] to-[#0369A1] text-white rounded-[12px] p-6 sm:p-8 space-y-4`}>
          <h2 className="font-heading font-extrabold text-2xl">Why Shop With Bellary Online?</h2>
          <ul className="space-y-3 text-sm text-white/85">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 size={18} className="text-[#F59E0B] shrink-0 mt-0.5" />
              <span>Every product lists country of origin, warranty and return window upfront.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 size={18} className="text-[#F59E0B] shrink-0 mt-0.5" />
              <span>Easy words, large buttons and clear step-by-step order tracking.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 size={18} className="text-[#F59E0B] shrink-0 mt-0.5" />
              <span>Human support via phone, email and WhatsApp when you need help.</span>
            </li>
          </ul>
        </div>

        {verifiedReviews.length > 0 && (
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {verifiedReviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 shadow-[var(--shadow-soft)] flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-0.5 text-[#F59E0B]">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          size={14}
                          className={n <= rev.rating ? 'fill-current' : 'text-[#D6D1C7]'}
                        />
                      ))}
                    </div>
                    <Badge tone="success">Verified Buyer</Badge>
                  </div>
                  <h3 className="font-heading font-bold text-sm text-[#14213D]">{rev.title}</h3>
                  <p className="text-sm text-[#5B6372] leading-relaxed">{rev.body}</p>
                </div>
                <div className="text-xs font-semibold text-[#14213D]">
                  {rev.author} • {rev.city}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 14. Newsletter (Unticked Consent Choice) */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6">
        <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-6 sm:p-10 shadow-[var(--shadow-soft)] max-w-3xl mx-auto text-center space-y-4">
          <h2 className="font-heading font-extrabold text-2xl text-[#14213D]">
            Get Real Price Drops &amp; New Arrivals
          </h2>
          <p className="text-sm text-[#5B6372]">
            No spam. Only genuine festival offers and restock alerts.
          </p>
          <form onSubmit={handleNewsletter} className="space-y-3 max-w-md mx-auto">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                aria-label="Email address for newsletter"
                className="flex-1 h-12 px-4 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm focus:bg-white focus:border-[#2456E6] focus:outline-none"
              />
              <Button type="submit" variant="primary">
                Subscribe
              </Button>
            </div>
            <label className="flex items-start gap-2.5 text-left text-xs text-[#5B6372] cursor-pointer">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-[#E5E1D8] text-[#2456E6]"
              />
              <span>
                I agree to receive store updates and offers from Bellary Online (you can opt out anytime).
              </span>
            </label>
          </form>
        </div>
      </section>
    </main>
  );
};
