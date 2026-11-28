import React from 'react';
import { ArrowLeft, CheckCircle2, ShoppingCart } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { PREVIEW_PRODUCTS } from '../data/mockCatalog';
import { Badge, Button, PriceDisplay, RatingStars } from '../components/ui/DesignPrimitives';
import { ProductCard } from '../components/product/ProductCard';

const PALETTE = [
  { role: 'Primary Navy', hex: '#14213D', use: 'Header, headings, primary text buttons' },
  { role: 'Action Blue', hex: '#2456E6', use: 'Links, active navigation, selected states' },
  { role: 'Accent Amber', hex: '#F59E0B', use: 'Buy Now CTA & key highlights (with navy text)' },
  { role: 'Background', hex: '#FAF8F5', use: 'Warm, calm page background' },
  { role: 'Surface', hex: '#FFFFFF', use: 'Product cards, forms, drawers, menus' },
  { role: 'Body Ink / Muted', hex: '#1F2430', use: 'Primary body copy (#5B6372 secondary)' },
  { role: 'Success', hex: '#137A46', use: 'Confirmations & In-Stock badges' },
  { role: 'Offer / Error', hex: '#C62828', use: 'Discounts & clear error messages' },
];

export const DesignSystemPage: React.FC = () => {
  const { navigate } = useStore();

  return (
    <main className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 space-y-12 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            onClick={() => navigate({ name: 'home' })}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2456E6] hover:underline mb-2 cursor-pointer"
          >
            <ArrowLeft size={16} />
            Back to Storefront Preview
          </button>
          <h1 className="font-heading font-extrabold text-3xl sm:text-4xl text-[#14213D]">
            Bellary Online — Phase 2 Design System
          </h1>
          <p className="text-sm sm:text-base text-[#5B6372] mt-1">
            Built with React, TypeScript &amp; Tailwind CSS. Accessible (WCAG 2.2 AA), calm, and mobile-first.
          </p>
        </div>
        <Badge tone="success">
          <CheckCircle2 size={14} />
          Ready for Approval
        </Badge>
      </div>

      {/* Color Palette */}
      <section className="space-y-4">
        <h2 className="font-heading font-bold text-2xl text-[#14213D]">1. Color Palette</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PALETTE.map((c) => (
            <div key={c.role} className="bg-white rounded-[12px] border border-[#E5E1D8] overflow-hidden shadow-[var(--shadow-soft)]">
              <div className="h-20 border-b border-[#E5E1D8]" style={{ backgroundColor: c.hex }} />
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <span className="font-heading font-bold text-sm text-[#14213D]">{c.role}</span>
                  <code className="text-xs font-mono bg-[#FAF8F5] px-2 py-0.5 rounded">{c.hex}</code>
                </div>
                <p className="text-xs text-[#5B6372] mt-1">{c.use}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Typography Scale */}
      <section className="bg-white rounded-[12px] border border-[#E5E1D8] p-6 sm:p-8 space-y-5 shadow-[var(--shadow-soft)]">
        <h2 className="font-heading font-bold text-2xl text-[#14213D]">2. Typography System</h2>
        <div className="space-y-4 divide-y divide-[#E5E1D8]">
          <div className="pt-2">
            <span className="text-xs font-mono text-[#5B6372]">H1 • Plus Jakarta Sans Extrabold</span>
            <p className="font-heading font-extrabold text-3xl sm:text-4xl text-[#14213D]">
              Quality essentials for everyday life
            </p>
          </div>
          <div className="pt-4">
            <span className="text-xs font-mono text-[#5B6372]">H2 • Plus Jakarta Sans Bold</span>
            <p className="font-heading font-bold text-2xl text-[#14213D]">
              Today&apos;s Deals &amp; Special Offers
            </p>
          </div>
          <div className="pt-4">
            <span className="text-xs font-mono text-[#5B6372]">Body • Inter 16px Regular (Line height 1.6)</span>
            <p className="text-base text-[#1F2430] max-w-2xl leading-relaxed">
              Clear labels, readable contrast, and plain words like Add to Cart, Buy Now, and Track My Order so any first-time shopper can buy with confidence.
            </p>
          </div>
        </div>
      </section>

      {/* Buttons & States */}
      <section className="bg-white rounded-[12px] border border-[#E5E1D8] p-6 sm:p-8 space-y-5 shadow-[var(--shadow-soft)]">
        <h2 className="font-heading font-bold text-2xl text-[#14213D]">3. Buttons (48px min-height, 10px radius)</h2>
        <div className="flex flex-wrap gap-3 items-center">
          <Button variant="buy">Buy Now (Accent Amber)</Button>
          <Button variant="cart">
            <ShoppingCart size={17} />
            Add to Cart (Navy Outline)
          </Button>
          <Button variant="primary">Primary Navy</Button>
          <Button variant="secondary">Action Blue</Button>
          <Button variant="ghost">Ghost / Filter</Button>
          <Button variant="primary" isLoading>
            Loading State
          </Button>
          <Button variant="buy" disabled>
            Disabled State
          </Button>
        </div>
        <div className="flex flex-wrap gap-2 pt-2">
          <Badge tone="offer">25% OFF</Badge>
          <Badge tone="success">In Stock</Badge>
          <Badge tone="navy">New Arrival</Badge>
          <Badge tone="amber">Warranty Included</Badge>
          <Badge tone="neutral">Neutral Tag</Badge>
        </div>
        <div className="pt-2 space-y-2">
          <RatingStars rating={4.8} count={318} size="md" />
          <PriceDisplay price={2999} prior30DayLowestPrice={3999} size="pdp" />
        </div>
      </section>

      {/* Sample Product Card */}
      <section className="space-y-4">
        <h2 className="font-heading font-bold text-2xl text-[#14213D]">4. Product Card Component</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {PREVIEW_PRODUCTS.slice(0, 4).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </main>
  );
};
