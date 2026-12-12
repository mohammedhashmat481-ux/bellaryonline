import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiGet, ApiError } from '../lib/api';
import {
  HERO_AD_TILES,
  PREVIEW_CATEGORIES,
  PREVIEW_OFFERS,
  PREVIEW_PRODUCTS,
} from '../data/mockCatalog';
import { Category, HomeAd, OfferBanner, Product, PublicSettings } from '../types/store';

export const DEFAULT_PUBLIC_SETTINGS: PublicSettings = {
  storeName: 'Bellary Online',
  announcement: 'Free delivery above ₹499 in Ballari & Vijayanagara • 100% Genuine Products',
  phone: '',
  whatsapp: '',
  email: '',
  legalName: '',
  address: '',
  grievanceOfficer: { name: '', email: '', phone: '' },
  codEnabled: true,
  codMaxOrderValue: 10000,
  globalFreeDeliveryAbove: 499,
  defaultDeliveryFee: 49,
  guestCheckout: true,
  maintenanceMode: false,
  socialLinks: { instagram: '', facebook: '', youtube: '' },
};

const PREVIEW_HOME_ADS: HomeAd[] = HERO_AD_TILES.map((t, i) => ({
  id: t.id,
  slot: t.slot,
  tag: t.tag,
  title: t.title,
  subtitle: t.subtitle,
  imageUrl: t.imageUrl,
  price: t.price,
  compareAtPrice: t.prior30DayPrice ?? null,
  pricePrefix: t.pricePrefix,
  discountBadge: t.discountBadge,
  ctaText: t.ctaText,
  linkType: t.target.type === 'pdp' ? 'product' : t.target.type === 'plp' ? 'category' : 'booking',
  linkValue:
    t.target.type === 'pdp'
      ? t.target.productSlug
      : t.target.type === 'plp'
      ? t.target.categorySlug ?? ''
      : '',
  isSponsored: Boolean(t.isSponsored),
  sortOrder: i,
}));

interface CatalogContextValue {
  categories: Category[];
  products: Product[];
  homeAds: HomeAd[];
  offers: OfferBanner[];
  settings: PublicSettings;
  loading: boolean;
  error: string | null;
  isPreviewData: boolean;
  getProductBySlug: (slug: string) => Promise<Product | null>;
  refreshCatalog: () => Promise<void>;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

export const CatalogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [homeAds, setHomeAds] = useState<HomeAd[]>([]);
  const [offers, setOffers] = useState<OfferBanner[]>([]);
  const [settings, setSettings] = useState<PublicSettings>(DEFAULT_PUBLIC_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPreviewData, setIsPreviewData] = useState(false);

  const loadCatalog = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const [catRes, prodRes, adsRes, setRes, offRes] = await Promise.all([
        apiGet<{ categories: Category[] }>('/categories', signal),
        apiGet<{ items: Product[] }>('/products?limit=48', signal),
        apiGet<{ ads: HomeAd[] }>('/home-ads', signal),
        apiGet<{ settings: PublicSettings }>('/settings/public', signal),
        apiGet<{ offers: Array<{ id: string; title: string; description: string; code?: string; startsAt: string; endsAt: string; categorySlug?: string; isUpcomingVisible?: boolean }> }>('/offers/public', signal).catch(() => ({ offers: [] })),
      ]);

      setCategories(catRes.categories);
      setProducts(prodRes.items);
      setHomeAds(adsRes.ads);
      setSettings({ ...DEFAULT_PUBLIC_SETTINGS, ...setRes.settings });
      const now = Date.now();
      setOffers(
        offRes.offers.map((o) => ({
          id: o.id,
          title: o.title,
          subtitle: o.description,
          code: o.code,
          startsAt: o.startsAt,
          endsAt: o.endsAt,
          categorySlug: o.categorySlug,
          isUpcoming: new Date(o.startsAt).getTime() > now && o.isUpcomingVisible !== false,
        }))
      );
      setIsPreviewData(false);
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      const isFallbackTrigger =
        err instanceof ApiError && (err.status === 0 || err.status >= 500 || err.status === 404);
      if (isFallbackTrigger) {
        setCategories(PREVIEW_CATEGORIES);
        setProducts(PREVIEW_PRODUCTS);
        setHomeAds(PREVIEW_HOME_ADS);
        setOffers(PREVIEW_OFFERS);
        setSettings(DEFAULT_PUBLIC_SETTINGS);
        setIsPreviewData(true);
      } else {
        setError((err as Error).message || 'Could not load catalog.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadCatalog(controller.signal);
    return () => controller.abort();
  }, [loadCatalog]);

  const getProductBySlug = useCallback(
    async (slug: string): Promise<Product | null> => {
      if (isPreviewData) {
        return PREVIEW_PRODUCTS.find((p) => p.slug === slug) ?? null;
      }
      try {
        const res = await apiGet<{ product: Product }>(`/products/${encodeURIComponent(slug)}`);
        return res.product;
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          return null;
        }
        return products.find((p) => p.slug === slug) ?? null;
      }
    },
    [isPreviewData, products]
  );

  return (
    <CatalogContext.Provider
      value={{
        categories,
        products,
        homeAds,
        offers,
        settings,
        loading,
        error,
        isPreviewData,
        getProductBySlug,
        refreshCatalog: () => loadCatalog(),
      }}
    >
      {children}
    </CatalogContext.Provider>
  );
};

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used inside CatalogProvider');
  return ctx;
}
