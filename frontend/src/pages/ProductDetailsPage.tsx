import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  ChevronRight,
  Heart,
  MapPin,
  Minus,
  Plus,
  RefreshCw,
  Ruler,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Truck,
  X,
  ZoomIn,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useCatalog } from '../context/CatalogContext';
import { Product } from '../types/store';
import { getCategoryTheme } from '../utils/categoryTheme';
import {
  Badge,
  Button,
  formatInr,
  PriceDisplay,
  RatingStars,
  SafeImage,
} from '../components/ui/DesignPrimitives';
import { ProductCard } from '../components/product/ProductCard';

export const ProductDetailsPage: React.FC<{ productSlug: string }> = ({ productSlug }) => {
  const {
    navigate,
    addToCart,
    wishlistIds,
    toggleWishlist,
    compareIds,
    toggleCompare,
    pinCheck,
    setPinCode,
    showToast,
  } = useStore();
  const { products, getProductBySlug } = useCatalog();

  const cached = products.find((p) => p.slug === productSlug) ?? null;
  const [product, setProduct] = useState<Product | null>(cached);
  const [loading, setLoading] = useState(!cached);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState<string | undefined>(
    cached?.variants?.find((v) => v.stockQty > 0)?.id ?? cached?.variants?.[0]?.id
  );
  const [qty, setQty] = useState(1);
  const [pinInput, setPinInput] = useState(pinCheck?.pinCode ?? '583101');
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(!cached);
    setSelectedImageIdx(0);
    setQty(1);
    getProductBySlug(productSlug).then((loaded) => {
      if (!active) return;
      setProduct(loaded);
      setSelectedVariantId(
        loaded?.variants?.find((v) => v.stockQty > 0)?.id ?? loaded?.variants?.[0]?.id
      );
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [productSlug, getProductBySlug]);

  if (loading && !product) {
    return (
      <main className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 animate-pulse grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6 aspect-square rounded-[12px] bg-[#E5E1D8]/60" />
        <div className="lg:col-span-6 space-y-4">
          <div className="h-8 w-2/3 rounded bg-[#E5E1D8]/60" />
          <div className="h-12 w-1/3 rounded bg-[#E5E1D8]/60" />
          <div className="h-40 rounded-[12px] bg-[#E5E1D8]/50" />
        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-heading font-extrabold text-2xl text-[#14213D]">Product not found</h1>
        <p className="text-sm text-[#5B6372]">
          This item may have been removed or is currently unavailable.
        </p>
        <Button variant="buy" onClick={() => navigate({ name: 'plp' })}>
          Back to shop
        </Button>
      </main>
    );
  }

  const activeVariant = product.variants?.find((v) => v.id === selectedVariantId);
  const activePrice = activeVariant?.price ?? product.price;
  const activePrior = activeVariant?.prior30DayLowestPrice ?? product.prior30DayLowestPrice;
  const activeStock = activeVariant ? activeVariant.stockQty : product.stockQty;
  const isWishlisted = wishlistIds.includes(product.id);
  const isCompared = compareIds.includes(product.id);

  const relatedProducts = products
    .filter((p) => p.id !== product.id && (p.categorySlug === product.categorySlug || p.isBestSeller))
    .slice(0, 4);

  const handlePinCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    await setPinCode(pinInput);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: product.name, url: window.location.href });
        return;
      } catch {
        // user cancelled share
      }
    }
    showToast('Product link copied for sharing');
  };

  return (
    <main className="max-w-[1320px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-12 pb-28 md:pb-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-[#5B6372]">
        <button onClick={() => navigate({ name: 'home' })} className="hover:text-[#2456E6] cursor-pointer">
          Home
        </button>
        <ChevronRight size={14} />
        {(() => {
          const catTheme = getCategoryTheme(product.categorySlug);
          return (
            <button
              onClick={() => navigate({ name: 'plp', categorySlug: product.categorySlug })}
              style={{
                backgroundColor: catTheme.bgStrong,
                borderColor: catTheme.border,
                color: catTheme.text,
              }}
              className="px-2.5 py-0.5 rounded-full border font-semibold transition-colors duration-200 hover:opacity-90 cursor-pointer"
            >
              {product.categoryName}
            </button>
          );
        })()}
        <ChevronRight size={14} />
        <span className="font-semibold text-[#14213D] truncate max-w-[260px] sm:max-w-md">{product.name}</span>
      </nav>

      {/* Main Product Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Gallery */}
        <div className="lg:col-span-6 space-y-3 lg:sticky lg:top-24">
          <div
            onClick={() => setZoomed((z) => !z)}
            className="relative rounded-[12px] overflow-hidden border border-[#E5E1D8] bg-white cursor-zoom-in group"
          >
            <div className={`transition-transform duration-300 ${zoomed ? 'scale-125' : 'scale-100'}`}>
              <SafeImage
                src={product.images[selectedImageIdx] ?? product.images[0]}
                alt={product.name}
                aspectRatio={product.aspectRatio}
              />
            </div>
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 text-[#14213D] text-xs font-semibold shadow-sm">
              <ZoomIn size={14} />
              {zoomed ? 'Click to reset' : 'Click to zoom'}
            </span>
          </div>

          {product.images.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto no-scrollbar">
              {product.images.map((img, idx) => (
                <button
                  key={img}
                  onClick={() => {
                    setSelectedImageIdx(idx);
                    setZoomed(false);
                  }}
                  className={`w-20 h-20 rounded-[10px] overflow-hidden border-2 shrink-0 cursor-pointer transition-colors ${
                    selectedImageIdx === idx ? 'border-[#2456E6]' : 'border-[#E5E1D8]'
                  }`}
                >
                  <img src={img} alt={`${product.name} view ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Purchase & Details */}
        <div className="lg:col-span-6 space-y-6 bg-white rounded-[12px] border border-[#E5E1D8] p-5 sm:p-7 shadow-[var(--shadow-soft)]">
          <div className="space-y-2.5 border-b border-[#E5E1D8] pb-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#2456E6]">
                {product.brand}
              </span>
              {activeStock > 0 ? (
                <Badge tone="success">In Stock ({activeStock} available)</Badge>
              ) : (
                <Badge tone="offer">Out of Stock</Badge>
              )}
            </div>

            <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-[#14213D] leading-snug">
              {product.name}
            </h1>

            <RatingStars rating={product.rating} count={product.reviewCount} size="md" />
          </div>

          {/* Price + 30-Day Prior Price + Tax Note */}
          <div className="space-y-1.5">
            <PriceDisplay price={activePrice} prior30DayLowestPrice={activePrior} size="pdp" />
            <p className="text-xs text-[#5B6372]">
              {product.gstRate && product.gstRate > 0
                ? product.taxInclusive
                  ? `Inclusive of all taxes (incl. ${product.gstRate}% GST).`
                  : `+ ${product.gstRate}% GST extra at checkout.`
                : product.taxInclusive
                ? 'Inclusive of all taxes (0% GST).'
                : 'Plus applicable taxes.'}{' '}
              Prior crossed-out price reflects the lowest price in the last 30 days.
            </p>
          </div>

          {/* Large Variant Selectors */}
          {product.variants && product.variants.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#14213D]">
                  Select Option: <span className="text-[#2456E6]">{activeVariant?.label}</span>
                </span>
                {product.categorySlug === 'fashion' && (
                  <button
                    onClick={() => setSizeGuideOpen(true)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2456E6] hover:underline cursor-pointer"
                  >
                    <Ruler size={14} />
                    Size Guide
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2.5">
                {product.variants.map((v) => {
                  const selected = v.id === activeVariant?.id;
                  const disabled = v.stockQty <= 0;
                  return (
                    <button
                      key={v.id}
                      disabled={disabled}
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`min-h-[46px] px-4 py-2 rounded-[10px] border-2 text-sm font-semibold inline-flex items-center gap-2 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:line-through ${
                        selected
                          ? 'border-[#2456E6] bg-[#2456E6]/8 text-[#14213D]'
                          : 'border-[#E5E1D8] bg-white text-[#1F2430] hover:border-[#14213D]'
                      }`}
                    >
                      {v.colorHex && (
                        <span
                          className="w-4 h-4 rounded-full border border-black/15"
                          style={{ backgroundColor: v.colorHex }}
                        />
                      )}
                      {v.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity + Primary Actions */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center gap-3">
              <span className="text-sm font-bold text-[#14213D]">Quantity:</span>
              <div className="inline-flex items-center border border-[#E5E1D8] rounded-[10px] bg-[#FAF8F5]">
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-11 h-11 flex items-center justify-center text-[#14213D] hover:bg-white rounded-l-[10px] cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus size={16} />
                </button>
                <span className="w-10 text-center font-bold text-base tabular-nums">{qty}</span>
                <button
                  onClick={() => setQty((q) => Math.min(Math.max(1, activeStock), q + 1))}
                  className="w-11 h-11 flex items-center justify-center text-[#14213D] hover:bg-white rounded-r-[10px] cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Button
                variant="cart"
                fullWidth
                disabled={activeStock <= 0}
                onClick={() => addToCart(product, activeVariant, qty, true)}
              >
                <ShoppingCart size={18} />
                Add to Cart
              </Button>
              <Button
                variant="buy"
                fullWidth
                disabled={activeStock <= 0}
                onClick={() => {
                  addToCart(product, activeVariant, qty, false);
                  navigate({ name: 'checkout' });
                }}
              >
                Buy Now
              </Button>
            </div>

            {/* Secondary Actions: Wishlist, Compare, Share */}
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                onClick={() => toggleWishlist(product.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border text-xs font-semibold cursor-pointer ${
                  isWishlisted
                    ? 'border-[#C62828] bg-[#C62828]/8 text-[#C62828]'
                    : 'border-[#E5E1D8] text-[#1F2430] hover:bg-[#FAF8F5]'
                }`}
              >
                <Heart size={15} className={isWishlisted ? 'fill-current' : ''} />
                {isWishlisted ? 'Saved in Wishlist' : 'Wishlist'}
              </button>
              <button
                onClick={() => toggleCompare(product.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border text-xs font-semibold cursor-pointer ${
                  isCompared
                    ? 'border-[#2456E6] bg-[#2456E6]/8 text-[#2456E6]'
                    : 'border-[#E5E1D8] text-[#1F2430] hover:bg-[#FAF8F5]'
                }`}
              >
                <ArrowLeftRight size={15} />
                {isCompared ? 'In Compare' : 'Compare'}
              </button>
              <button
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-[#E5E1D8] text-xs font-semibold text-[#1F2430] hover:bg-[#FAF8F5] cursor-pointer"
              >
                <Share2 size={15} />
                Share
              </button>
            </div>
          </div>

          {/* PIN Code Delivery Check */}
          <div className="rounded-[12px] bg-[#FAF8F5] border border-[#E5E1D8] p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#14213D]">
              <MapPin size={17} className="text-[#2456E6]" />
              Check Delivery &amp; COD Availability
            </div>
            <form onSubmit={handlePinCheck} className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit PIN"
                className="flex-1 h-11 px-3.5 rounded-[10px] border border-[#E5E1D8] bg-white text-sm font-semibold tabular-nums focus:border-[#2456E6] focus:outline-none"
              />
              <Button type="submit" variant="primary" className="!min-h-[44px]">
                Check
              </Button>
            </form>
            {product.freeDelivery && (
              <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#137A46] bg-[#137A46]/10 px-3 py-1.5 rounded-lg">
                <Truck size={15} />
                Free Delivery on this product
              </div>
            )}
            {product.codAvailable === false && (
              <div className="text-xs font-semibold text-[#C62828]">
                Cash on Delivery not available for this product (Prepaid only)
              </div>
            )}
            {pinCheck && (
              <div className="text-xs sm:text-sm space-y-1">
                {pinCheck.serviceable ? (
                  <>
                    <div className="font-bold text-[#137A46] flex items-center gap-1.5">
                      <CheckCircle2 size={15} />
                      {pinCheck.estimateText} ({pinCheck.areaName})
                    </div>
                    <div className="text-[#5B6372]">
                      Delivery:{' '}
                      {product.freeDelivery || activePrice >= pinCheck.freeAbove
                        ? 'FREE'
                        : formatInr(Math.max(pinCheck.deliveryFee, product.deliveryCharge ?? 0))}{' '}
                      (Free above {formatInr(pinCheck.freeAbove)}) •{' '}
                      {pinCheck.codAvailable && product.codAvailable !== false
                        ? 'Cash on Delivery available'
                        : 'Prepaid only'}
                    </div>
                  </>
                ) : (
                  <div className="text-[#C62828] font-medium">{pinCheck.estimateText}</div>
                )}
              </div>
            )}
          </div>

          {/* Return, Warranty, Payment & Origin */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#1F2430] pt-1">
            <div className="flex items-start gap-2.5 p-3 rounded-[10px] bg-[#FAF8F5]">
              <RefreshCw size={16} className="text-[#2456E6] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">
                  {product.returnable === false
                    ? 'Non-Returnable Item'
                    : `${product.returnWindowDays}-Day Return Policy`}
                </div>
                <div className="text-[#5B6372]">{product.returnShippingNote}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5 p-3 rounded-[10px] bg-[#FAF8F5]">
              <ShieldCheck size={16} className="text-[#137A46] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">Warranty &amp; Origin</div>
                <div className="text-[#5B6372]">
                  {product.warrantySummary} • Origin: {product.countryOfOrigin}
                </div>
              </div>
            </div>
          </div>
          {product.importerDetails && (
            <p className="text-xs text-[#5B6372]">
              <strong>Importer:</strong> {product.importerDetails}
            </p>
          )}
        </div>
      </section>

      {/* Description, Specifications, FAQs & Reviews */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-6 space-y-3">
            <h2 className="font-heading font-bold text-xl text-[#14213D]">About this product</h2>
            <p className="text-sm sm:text-base text-[#1F2430] leading-relaxed">{product.description}</p>
          </div>

          <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-6 space-y-4">
            <h2 className="font-heading font-bold text-xl text-[#14213D]">Specifications</h2>
            <div className="divide-y divide-[#E5E1D8]">
              {product.specs.map((spec) => (
                <div key={spec.label} className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1 text-sm">
                  <span className="font-semibold text-[#5B6372]">{spec.label}</span>
                  <span className="sm:col-span-2 font-medium text-[#14213D]">{spec.value}</span>
                </div>
              ))}
            </div>
          </div>

          {product.faqs.length > 0 && (
            <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-6 space-y-4">
              <h2 className="font-heading font-bold text-xl text-[#14213D]">Common Questions</h2>
              <div className="space-y-3">
                {product.faqs.map((faq) => (
                  <div key={faq.q} className="p-3.5 rounded-[10px] bg-[#FAF8F5]">
                    <div className="font-heading font-bold text-sm text-[#14213D]">{faq.q}</div>
                    <p className="text-sm text-[#5B6372] mt-1">{faq.a}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white rounded-[12px] border border-[#E5E1D8] p-6 space-y-4 h-fit">
          <div className="flex items-center justify-between">
            <h2 className="font-heading font-bold text-xl text-[#14213D]">Verified Reviews</h2>
            <RatingStars rating={product.rating} count={product.reviewCount} />
          </div>
          {product.reviews.length === 0 ? (
            <p className="text-sm text-[#5B6372]">
              No written reviews yet for this item. Verified buyers can add a review after delivery.
            </p>
          ) : (
            <div className="space-y-4">
              {product.reviews.map((rev) => (
                <div key={rev.id} className="p-4 rounded-[10px] bg-[#FAF8F5] space-y-2">
                  <div className="flex items-center justify-between">
                    <RatingStars rating={rev.rating} />
                    <Badge tone="success">Verified</Badge>
                  </div>
                  <div className="font-heading font-bold text-sm text-[#14213D]">{rev.title}</div>
                  <p className="text-sm text-[#1F2430]">{rev.body}</p>
                  <div className="text-xs text-[#5B6372]">
                    {rev.author} • {rev.city} • {rev.date}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Related Products */}
      <section className="space-y-5">
        <h2 className="font-heading font-extrabold text-2xl text-[#14213D]">Related Products</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {relatedProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* Sticky Mobile Purchase Bar (replaces bottom nav on PDP so nothing is covered) */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#E5E1D8] p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(20,33,61,0.08)]">
        <div className="grid grid-cols-2 gap-2.5">
          <Button
            variant="cart"
            disabled={activeStock <= 0}
            onClick={() => addToCart(product, activeVariant, qty, true)}
          >
            Add to Cart
          </Button>
          <Button
            variant="buy"
            disabled={activeStock <= 0}
            onClick={() => {
              addToCart(product, activeVariant, qty, false);
              navigate({ name: 'checkout' });
            }}
          >
            Buy Now • {formatInr(activePrice)}
          </Button>
        </div>
      </div>

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-[#14213D]/50" onClick={() => setSizeGuideOpen(false)} />
          <div className="relative w-full max-w-md bg-white rounded-[12px] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-lg text-[#14213D]">Size Guide (Inches)</h3>
              <button onClick={() => setSizeGuideOpen(false)} className="p-1.5 rounded-lg hover:bg-[#FAF8F5]">
                <X size={18} />
              </button>
            </div>
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E1D8] text-[#5B6372]">
                  <th className="py-2">Size</th>
                  <th className="py-2">Chest</th>
                  <th className="py-2">Length</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E1D8]">
                {[
                  ['S', '38"', '40"'],
                  ['M', '40"', '41"'],
                  ['L', '42"', '42"'],
                  ['XL', '44"', '43"'],
                ].map(([s, c, l]) => (
                  <tr key={s}>
                    <td className="py-2 font-bold">{s}</td>
                    <td className="py-2">{c}</td>
                    <td className="py-2">{l}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
};
