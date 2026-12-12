import React from 'react';
import { MessageCircle, ShieldCheck, Truck } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useCatalog } from '../../context/CatalogContext';

export const Footer: React.FC = () => {
  const { route, navigate, showToast } = useStore();
  const { categories, settings } = useCatalog();

  const hasContactInfo = Boolean(settings.phone || settings.whatsapp || settings.email);
  const hasLegalInfo = Boolean(
    settings.legalName ||
      settings.address ||
      settings.grievanceOfficer?.name ||
      settings.grievanceOfficer?.email ||
      settings.grievanceOfficer?.phone
  );

  return (
    <>
      <footer className="bg-[#14213D] text-white mt-16 pb-20 md:pb-8">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-12 pb-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-white/15">
            {/* Brand Column */}
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-[10px] bg-[#F59E0B] text-[#14213D] flex items-center justify-center font-heading font-extrabold text-base">
                  BO
                </div>
                <span className="font-heading font-extrabold text-lg">
                  {settings.storeName || 'Bellary Online'}
                </span>
              </div>
              <p className="text-sm text-white/75 leading-relaxed">
                A clear, trustworthy multi-category store built for first-time and everyday Indian shoppers.
              </p>
              <div className="flex items-center gap-2 text-xs text-white/80 pt-1">
                <ShieldCheck size={16} className="text-[#F59E0B] shrink-0" />
                <span>Transparent 30-day prior pricing &amp; easy returns</span>
              </div>
              {hasContactInfo && (
                <div className="text-xs text-white/80 space-y-1 pt-1">
                  {settings.phone && <div>Phone: {settings.phone}</div>}
                  {settings.whatsapp && <div>WhatsApp: {settings.whatsapp}</div>}
                  {settings.email && <div>Email: {settings.email}</div>}
                </div>
              )}
            </div>

            {/* Shop & Categories */}
            <div>
              <h3 className="font-heading font-bold text-sm uppercase tracking-wider text-[#F59E0B] mb-3">
                Shop &amp; Categories
              </h3>
              <ul className="space-y-2 text-sm text-white/80">
                <li>
                  <button onClick={() => navigate({ name: 'plp' })} className="hover:text-white cursor-pointer">
                    All Products
                  </button>
                </li>
                {categories.slice(0, 5).map((c) => (
                  <li key={c.id}>
                    <button
                      onClick={() => navigate({ name: 'plp', categorySlug: c.slug })}
                      className="hover:text-white cursor-pointer"
                    >
                      {c.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Customer Help */}
            <div>
              <h3 className="font-heading font-bold text-sm uppercase tracking-wider text-[#F59E0B] mb-3">
                Customer Support
              </h3>
              <ul className="space-y-2 text-sm text-white/80">
                <li>
                  <button onClick={() => navigate({ name: 'track-order' })} className="hover:text-white cursor-pointer">
                    Track My Order
                  </button>
                </li>
                <li>
                  <button onClick={() => navigate({ name: 'booking' })} className="hover:text-white cursor-pointer">
                    Book a Home Service
                  </button>
                </li>
                <li>
                  <button onClick={() => navigate({ name: 'returns' })} className="hover:text-white cursor-pointer">
                    Returns &amp; Refunds
                  </button>
                </li>
                {['Shipping Policy', 'FAQ & Help'].map((label) => (
                  <li key={label}>
                    <button
                      onClick={() => showToast(`${label} details configurable in Admin Settings`)}
                      className="hover:text-white cursor-pointer"
                    >
                      {label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Compliance & Payment Info */}
            <div className="space-y-3">
              <h3 className="font-heading font-bold text-sm uppercase tracking-wider text-[#F59E0B]">
                Legal &amp; Delivery Info
              </h3>
              {hasLegalInfo ? (
                <div className="text-xs text-white/75 leading-relaxed space-y-1">
                  {settings.legalName && <div className="font-semibold text-white">{settings.legalName}</div>}
                  {settings.address && <div>{settings.address}</div>}
                  {settings.grievanceOfficer?.name && (
                    <div>
                      Grievance Officer: {settings.grievanceOfficer.name}
                      {settings.grievanceOfficer.email ? ` (${settings.grievanceOfficer.email})` : ''}
                      {settings.grievanceOfficer.phone ? ` • ${settings.grievanceOfficer.phone}` : ''}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-white/75 leading-relaxed">
                  Transparent pricing, easy returns, and fast delivery across Ballari &amp; India.
                </p>
              )}
              <div className="flex items-center gap-2 text-xs text-white/85">
                <Truck size={15} className="text-[#F59E0B] shrink-0" />
                <span>
                  UPI • Cards • Net Banking{settings.codEnabled ? ' • Cash on Delivery' : ''}
                </span>
              </div>
              <div className="flex flex-wrap gap-2 pt-1 text-xs text-white/70">
                <span>Privacy (DPDP)</span>
                <span>•</span>
                <span>Terms</span>
                <span>•</span>
                <span>Self-Audit</span>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/65">
            <span>© {new Date().getFullYear()} {settings.storeName || 'Bellary Online'}.</span>
            <span>Built on Node.js + Express + React + TypeScript + PostgreSQL</span>
          </div>
        </div>
      </footer>

      <button
        onClick={() => {
          if (settings.whatsapp) {
            window.open(`https://wa.me/${settings.whatsapp.replace(/\D/g, '')}`, '_blank', 'noopener');
          } else if (settings.phone) {
            window.location.href = `tel:${settings.phone}`;
          } else {
            showToast('Support contact details can be set in Admin Settings');
          }
        }}
        className={`fixed right-4 z-30 inline-flex items-center gap-2 min-h-[46px] px-4 rounded-full bg-[#14213D] text-white text-sm font-semibold shadow-lg border border-white/15 hover:bg-[#1E3158] cursor-pointer transition-all ${
          route.name === 'pdp' ? 'bottom-24 md:bottom-6' : 'bottom-20 md:bottom-6'
        }`}
        aria-label="Talk to Us"
      >
        <MessageCircle size={18} className="text-[#F59E0B]" />
        <span className="hidden sm:inline">Talk to Us</span>
      </button>
    </>
  );
};
