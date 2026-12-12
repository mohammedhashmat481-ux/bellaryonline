import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { adminApi, apiPost, ApiError } from '../../lib/api';
import { formatInr } from '../../components/ui/DesignPrimitives';
import { PublicSettings } from '../../types/store';
import {
  Field,
  MoneyInput,
  NumberInput,
  PageHeader,
  SelectInput,
  StatusBadge,
  TextArea,
  TextInput,
  Toggle,
  useAdminToast,
} from '../components/AdminUI';
import { ImageUploader } from '../components/ImageUploader';

/* ---------------- OFFERS & COUPONS ---------------- */
interface OfferRow {
  id: string;
  code: string | null;
  title: string;
  description: string;
  discountType: 'PERCENT' | 'FLAT';
  discountVal: number;
  minOrderValue: number | null;
  usageLimit: number | null;
  usedCount: number;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
}

export const AdminOffersPage: React.FC = () => {
  const { toast } = useAdminToast();
  const [offers, setOffers] = useState<OfferRow[]>([]);
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [discountType, setDiscountType] = useState<'PERCENT' | 'FLAT'>('PERCENT');
  const [discountVal, setDiscountVal] = useState('10');
  const [minOrderValue, setMinOrderValue] = useState('499');
  const [usageLimit, setUsageLimit] = useState('');
  const [endsAt, setEndsAt] = useState(() =>
    new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
  );

  const load = () => {
    adminApi
      .get<{ offers: OfferRow[] }>('/admin/offers')
      .then((res) => setOffers(res.offers))
      .catch(() => {});
  };
  useEffect(load, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return toast('Offer title is required', 'error');
    try {
      await adminApi.post('/admin/offers', {
        code: code.trim() || null,
        title: title.trim(),
        description: title.trim(),
        discountType,
        discountVal: Number(discountVal) || 10,
        minOrderValue: minOrderValue ? Number(minOrderValue) : null,
        usageLimit: usageLimit ? Number(usageLimit) : null,
        startsAt: new Date().toISOString(),
        endsAt: new Date(`${endsAt}T23:59:59Z`).toISOString(),
        isActive: true,
      });
      setCode('');
      setTitle('');
      toast('Offer created');
      load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Failed to create offer', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Offers & Coupons" subtitle="Create percentage or flat discount coupon codes." />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleCreate}
          className="lg:col-span-5 bg-white rounded-[12px] border border-[#E5E1D8] p-5 space-y-3 h-fit"
        >
          <h2 className="font-heading font-bold text-base text-[#14213D]">Create Coupon / Offer</h2>
          <Field label="Coupon Code (e.g. BELLARY10)">
            <TextInput value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
          </Field>
          <Field label="Title" required>
            <TextInput value={title} onChange={(e) => setTitle(e.target.value)} placeholder="10% Off Festival Sale" />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Discount Type">
              <SelectInput value={discountType} onChange={(e) => setDiscountType(e.target.value as 'PERCENT' | 'FLAT')}>
                <option value="PERCENT">Percentage (%)</option>
                <option value="FLAT">Flat (₹)</option>
              </SelectInput>
            </Field>
            <Field label="Value">
              <NumberInput value={discountVal} onChange={(e) => setDiscountVal(e.target.value)} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Min Order (₹)">
              <MoneyInput value={minOrderValue} onChange={(e) => setMinOrderValue(e.target.value)} />
            </Field>
            <Field label="Usage Limit">
              <NumberInput value={usageLimit} onChange={(e) => setUsageLimit(e.target.value)} placeholder="Unlimited" />
            </Field>
          </div>
          <Field label="Valid Until">
            <TextInput type="date" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
          </Field>
          <button
            type="submit"
            className="w-full min-h-[44px] rounded-[10px] bg-[#F59E0B] text-[#14213D] font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus size={16} /> Create Offer
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {offers.map((o) => (
            <div
              key={o.id}
              className="bg-white rounded-[12px] border border-[#E5E1D8] p-4 flex items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  {o.code && (
                    <code className="px-2 py-0.5 rounded bg-[#14213D] text-[#F59E0B] text-xs font-extrabold">
                      {o.code}
                    </code>
                  )}
                  <StatusBadge status={o.isActive ? 'ACTIVE' : 'DRAFT'} />
                </div>
                <div className="font-heading font-bold text-sm text-[#14213D] mt-1">{o.title}</div>
                <div className="text-xs text-[#5B6372]">
                  {o.discountType === 'PERCENT' ? `${o.discountVal}% OFF` : `${formatInr(o.discountVal)} OFF`} • Used {o.usedCount}
                  {o.usageLimit ? `/${o.usageLimit}` : ''} • Ends {o.endsAt.slice(0, 10)}
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await adminApi.delete(`/admin/offers/${o.id}`);
                  load();
                }}
                className="p-2 text-[#C62828] cursor-pointer"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ---------------- HOMEPAGE ADS ---------------- */
interface HomeAdRow {
  id: string;
  slot: 'spotlight' | 'side' | 'mini';
  tag: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  price: number | null;
  compareAtPrice: number | null;
  pricePrefix: string | null;
  discountBadge: string | null;
  ctaText: string;
  linkType: 'product' | 'category' | 'booking' | 'url';
  linkValue: string | null;
  isSponsored: boolean;
  isActive: boolean;
  sortOrder: number;
}

const SLOT_LIMITS: Record<'spotlight' | 'side' | 'mini', number> = {
  spotlight: 1,
  side: 2,
  mini: 4,
};

export const AdminHomeAdsPage: React.FC = () => {
  const { toast } = useAdminToast();
  const [ads, setAds] = useState<HomeAdRow[]>([]);
  const [productChoices, setProductChoices] = useState<{ slug: string; name: string }[]>([]);
  const [slot, setSlot] = useState<'spotlight' | 'side' | 'mini'>('side');
  const [tag, setTag] = useState('Featured Deal');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [price, setPrice] = useState('');
  const [compareAtPrice, setCompareAtPrice] = useState('');
  const [discountBadge, setDiscountBadge] = useState('');
  const [ctaText, setCtaText] = useState('Shop Now');
  const [linkType, setLinkType] = useState<'product' | 'category' | 'booking' | 'url'>('product');
  const [linkValue, setLinkValue] = useState('');
  const [isSponsored, setIsSponsored] = useState(false);

  const load = () => {
    adminApi.get<{ ads: HomeAdRow[] }>('/admin/home-ads').then((r) => setAds(r.ads)).catch(() => {});
  };
  useEffect(() => {
    load();
    adminApi
      .get<{ items: { slug: string; name: string }[] }>('/admin/products?limit=50')
      .then((r) => setProductChoices(r.items))
      .catch(() => {});
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !imageUrl.trim()) return toast('Title and Image are required', 'error');
    try {
      await adminApi.post('/admin/home-ads', {
        slot,
        tag: tag.trim(),
        title: title.trim(),
        subtitle: subtitle.trim() || null,
        imageUrl: imageUrl.trim(),
        price: price ? Number(price) : null,
        compareAtPrice: compareAtPrice ? Number(compareAtPrice) : null,
        discountBadge: discountBadge.trim() || null,
        ctaText: ctaText.trim() || 'Shop Now',
        linkType,
        linkValue: linkValue.trim() || null,
        isSponsored,
        isActive: true,
        sortOrder: ads.filter((a) => a.slot === slot).length + 1,
      });
      setTitle('');
      setSubtitle('');
      setImageUrl('');
      toast('Home Ad added');
      load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Failed to add home ad', 'error');
    }
  };

  const moveAd = async (group: HomeAdRow[], idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= group.length) return;
    const copy = [...group];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    await adminApi.post('/admin/home-ads/reorder', { orderedIds: copy.map((c) => c.id) });
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Homepage Ads (Bento Grid)"
        subtitle="Manage the Spotlight (max 1), Side (max 2), and Mini (max 4) product ad sub-sections."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleCreate}
          className="lg:col-span-5 bg-white rounded-[12px] border border-[#E5E1D8] p-5 space-y-3 h-fit"
        >
          <h2 className="font-heading font-bold text-base text-[#14213D]">Add Homepage Ad</h2>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Slot">
              <SelectInput value={slot} onChange={(e) => setSlot(e.target.value as 'spotlight' | 'side' | 'mini')}>
                <option value="spotlight">Spotlight (1 max)</option>
                <option value="side">Side Card (2 max)</option>
                <option value="mini">Mini Tile (4 max)</option>
              </SelectInput>
            </Field>
            <Field label="Tag Label">
              <TextInput value={tag} onChange={(e) => setTag(e.target.value)} />
            </Field>
          </div>
          <Field label="Title" required>
            <TextInput value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="Subtitle">
            <TextInput value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
          </Field>
          <Field label="Ad Photo" required>
            <ImageUploader
              maxImages={1}
              images={imageUrl ? [{ url: imageUrl }] : []}
              onChange={(imgs) => setImageUrl(imgs[0]?.url || '')}
            />
          </Field>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Price">
              <MoneyInput value={price} onChange={(e) => setPrice(e.target.value)} />
            </Field>
            <Field label="Compare">
              <MoneyInput value={compareAtPrice} onChange={(e) => setCompareAtPrice(e.target.value)} />
            </Field>
            <Field label="Badge">
              <TextInput value={discountBadge} onChange={(e) => setDiscountBadge(e.target.value)} placeholder="25% OFF" />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Link Type">
              <SelectInput value={linkType} onChange={(e) => setLinkType(e.target.value as 'product' | 'category' | 'booking' | 'url')}>
                <option value="product">Product</option>
                <option value="category">Category Slug</option>
                <option value="booking">Booking Page</option>
                <option value="url">External URL</option>
              </SelectInput>
            </Field>
            <Field label="CTA Text">
              <TextInput value={ctaText} onChange={(e) => setCtaText(e.target.value)} />
            </Field>
          </div>
          {linkType === 'product' ? (
            <Field label="Choose Product">
              <SelectInput value={linkValue} onChange={(e) => setLinkValue(e.target.value)}>
                <option value="">-- Select Product --</option>
                {productChoices.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.name}
                  </option>
                ))}
              </SelectInput>
            </Field>
          ) : linkType !== 'booking' ? (
            <Field label="Link Target (slug or URL)">
              <TextInput value={linkValue} onChange={(e) => setLinkValue(e.target.value)} />
            </Field>
          ) : null}
          <Toggle label="Mark as Sponsored (Ad)" checked={isSponsored} onChange={setIsSponsored} />
          <button
            type="submit"
            className="w-full min-h-[44px] rounded-[10px] bg-[#F59E0B] text-[#14213D] font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus size={16} /> Save Ad
          </button>
        </form>

        <div className="lg:col-span-7 space-y-6">
          {(['spotlight', 'side', 'mini'] as const).map((s) => {
            const group = ads.filter((a) => a.slot === s);
            const limit = SLOT_LIMITS[s];
            return (
              <div key={s} className="bg-white rounded-[12px] border border-[#E5E1D8] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-heading font-bold text-sm uppercase text-[#14213D]">
                    {s} Slot ({group.filter((g) => g.isActive).length}/{limit} shown)
                  </h3>
                  {group.filter((g) => g.isActive).length > limit && (
                    <span className="text-xs font-bold text-[#C62828]">
                      Extras beyond {limit} are hidden on storefront
                    </span>
                  )}
                </div>
                {group.map((ad, idx) => (
                  <div
                    key={ad.id}
                    className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E5E1D8] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={ad.imageUrl} alt={ad.title} className="w-12 h-12 rounded-lg object-cover shrink-0" />
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-[#14213D] truncate">{ad.title}</div>
                        <div className="text-xs text-[#5B6372]">
                          {ad.tag} {ad.price !== null ? `• ${formatInr(ad.price)}` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button type="button" onClick={() => moveAd(group, idx, -1)} className="p-1.5">
                        <ArrowUp size={14} />
                      </button>
                      <button type="button" onClick={() => moveAd(group, idx, 1)} className="p-1.5">
                        <ArrowDown size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminApi.delete(`/admin/home-ads/${ad.id}`);
                          load();
                        }}
                        className="p-1.5 text-[#C62828]"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ---------------- DELIVERY ZONES ---------------- */
interface ZoneRow {
  id: string;
  name: string;
  pinPrefix: string;
  fee: number;
  freeAbove: number;
  etaMinDays: number;
  etaMaxDays: number;
  codAvailable: boolean;
  isActive: boolean;
}

export const AdminDeliveryPage: React.FC = () => {
  const { toast } = useAdminToast();
  const [zones, setZones] = useState<ZoneRow[]>([]);
  const [name, setName] = useState('');
  const [pinPrefix, setPinPrefix] = useState('');
  const [fee, setFee] = useState('49');
  const [freeAbove, setFreeAbove] = useState('499');
  const [etaMinDays, setEtaMinDays] = useState('1');
  const [etaMaxDays, setEtaMaxDays] = useState('3');
  const [codAvailable, setCodAvailable] = useState(true);

  const [testPin, setTestPin] = useState('583101');
  const [testResult, setTestResult] = useState<string | null>(null);

  const load = () => {
    adminApi.get<{ zones: ZoneRow[] }>('/admin/delivery-zones').then((r) => setZones(r.zones)).catch(() => {});
  };
  useEffect(load, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !pinPrefix.trim()) return toast('Zone name & PIN prefix required', 'error');
    try {
      await adminApi.post('/admin/delivery-zones', {
        name: name.trim(),
        pinPrefix: pinPrefix.trim(),
        fee: Number(fee) || 0,
        freeAbove: Number(freeAbove) || 0,
        etaMinDays: Number(etaMinDays) || 1,
        etaMaxDays: Number(etaMaxDays) || 3,
        codAvailable,
        isActive: true,
        sortOrder: zones.length + 1,
      });
      setName('');
      setPinPrefix('');
      toast('Delivery zone saved');
      load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not save zone', 'error');
    }
  };

  const runPinTest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiPost<{ areaName: string; feeInr: number; freeAboveInr: number; estimateText: string; codAvailable: boolean }>(
        '/delivery/check',
        { pinCode: testPin, subtotalInr: 200 }
      );
      setTestResult(
        `${res.areaName} — Fee ₹${res.feeInr} (Free above ₹${res.freeAboveInr}) • ${res.estimateText} • ${
          res.codAvailable ? 'COD OK' : 'No COD'
        }`
      );
    } catch (err) {
      setTestResult(err instanceof ApiError ? err.message : 'Test failed');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Delivery Zones & PIN Rules"
        subtitle="Configure regional fees, free delivery thresholds, and Cash on Delivery availability."
      />

      <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-4 flex flex-wrap items-center gap-3">
        <form onSubmit={runPinTest} className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold text-[#14213D]">Test a PIN code:</span>
          <TextInput
            value={testPin}
            maxLength={6}
            onChange={(e) => setTestPin(e.target.value.replace(/\D/g, ''))}
            className="!w-32"
          />
          <button
            type="submit"
            className="min-h-[44px] px-4 rounded-[10px] bg-[#14213D] text-white text-xs font-bold cursor-pointer"
          >
            Test
          </button>
        </form>
        {testResult && <span className="text-sm font-semibold text-[#137A46]">{testResult}</span>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleCreate}
          className="lg:col-span-5 bg-white rounded-[12px] border border-[#E5E1D8] p-5 space-y-3 h-fit"
        >
          <h2 className="font-heading font-bold text-base text-[#14213D]">Add Delivery Zone</h2>
          <Field label="Zone Name" required>
            <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Ballari Local" />
          </Field>
          <Field label="PIN Prefix" helper="Use * for all other PIN codes" required>
            <TextInput value={pinPrefix} onChange={(e) => setPinPrefix(e.target.value)} placeholder="583 or *" />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Delivery Fee">
              <MoneyInput value={fee} onChange={(e) => setFee(e.target.value)} />
            </Field>
            <Field label="Free Above">
              <MoneyInput value={freeAbove} onChange={(e) => setFreeAbove(e.target.value)} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Min Days">
              <NumberInput value={etaMinDays} onChange={(e) => setEtaMinDays(e.target.value)} />
            </Field>
            <Field label="Max Days">
              <NumberInput value={etaMaxDays} onChange={(e) => setEtaMaxDays(e.target.value)} />
            </Field>
          </div>
          <Toggle label="COD Allowed in Zone" checked={codAvailable} onChange={setCodAvailable} />
          <button
            type="submit"
            className="w-full min-h-[44px] rounded-[10px] bg-[#F59E0B] text-[#14213D] font-bold text-sm cursor-pointer"
          >
            Save Delivery Zone
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {zones.map((z) => (
            <div
              key={z.id}
              className="bg-white rounded-[12px] border border-[#E5E1D8] p-4 flex items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <code className="px-2 py-0.5 rounded bg-[#14213D] text-[#F59E0B] text-xs font-extrabold">
                    {z.pinPrefix}
                  </code>
                  <strong className="text-sm text-[#14213D]">{z.name}</strong>
                </div>
                <div className="text-xs text-[#5B6372] mt-1">
                  Fee {formatInr(z.fee)} • Free above {formatInr(z.freeAbove)} • {z.etaMinDays}–{z.etaMaxDays} days •{' '}
                  {z.codAvailable ? 'COD OK' : 'Prepaid'}
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await adminApi.delete(`/admin/delivery-zones/${z.id}`);
                  load();
                }}
                className="p-2 text-[#C62828] cursor-pointer"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ---------------- STORE SETTINGS (ADMIN ONLY) ---------------- */
export const AdminSettingsPage: React.FC = () => {
  const { toast } = useAdminToast();
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [staff, setStaff] = useState<{ id: string; email: string; fullName: string; role: string }[]>([]);
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffPass, setNewStaffPass] = useState('');
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');

  useEffect(() => {
    adminApi.get<{ settings: PublicSettings }>('/admin/settings').then((r) => setSettings(r.settings)).catch(() => {});
    adminApi.get<{ users: { id: string; email: string; fullName: string; role: string }[] }>('/admin/users').then((r) => setStaff(r.users)).catch(() => {});
  }, []);

  if (!settings) {
    return <div className="h-80 rounded-[12px] bg-[#E5E1D8]/50 animate-pulse" />;
  }

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await adminApi.put<{ settings: PublicSettings }>('/admin/settings', settings);
      setSettings(res.settings);
      toast('Store settings saved');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Save failed', 'error');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Store Settings"
        subtitle="Configure store details, contact info, legal compliance, global delivery & COD rules, and staff."
      />

      <form onSubmit={saveSettings} className="space-y-6">
        <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 sm:p-6 space-y-4">
          <h2 className="font-heading font-bold text-base text-[#14213D]">Store &amp; Announcement Bar</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Store Name">
              <TextInput
                value={settings.storeName}
                onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
              />
            </Field>
            <Field label="Announcement Bar Text">
              <TextInput
                value={settings.announcement}
                onChange={(e) => setSettings({ ...settings, announcement: e.target.value })}
              />
            </Field>
          </div>
          <Toggle
            label="Maintenance Mode"
            checked={settings.maintenanceMode}
            onChange={(v) => setSettings({ ...settings, maintenanceMode: v })}
          />
        </div>

        <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 sm:p-6 space-y-4">
          <h2 className="font-heading font-bold text-base text-[#14213D]">Contact &amp; Legal Compliance</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Phone">
              <TextInput
                value={settings.phone}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
              />
            </Field>
            <Field label="WhatsApp">
              <TextInput
                value={settings.whatsapp}
                onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })}
              />
            </Field>
            <Field label="Support Email">
              <TextInput
                value={settings.email}
                onChange={(e) => setSettings({ ...settings, email: e.target.value })}
              />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Legal Entity Name">
              <TextInput
                value={settings.legalName}
                onChange={(e) => setSettings({ ...settings, legalName: e.target.value })}
              />
            </Field>
            <Field label="Registered Address">
              <TextArea
                rows={2}
                value={settings.address}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Grievance Officer Name">
              <TextInput
                value={settings.grievanceOfficer.name}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    grievanceOfficer: { ...settings.grievanceOfficer, name: e.target.value },
                  })
                }
              />
            </Field>
            <Field label="Grievance Email">
              <TextInput
                value={settings.grievanceOfficer.email}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    grievanceOfficer: { ...settings.grievanceOfficer, email: e.target.value },
                  })
                }
              />
            </Field>
            <Field label="Grievance Phone">
              <TextInput
                value={settings.grievanceOfficer.phone}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    grievanceOfficer: { ...settings.grievanceOfficer, phone: e.target.value },
                  })
                }
              />
            </Field>
          </div>
        </div>

        <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 sm:p-6 space-y-4">
          <h2 className="font-heading font-bold text-base text-[#14213D]">Global Delivery &amp; Payments</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Free Delivery Above (₹)">
              <MoneyInput
                value={settings.globalFreeDeliveryAbove}
                onChange={(e) =>
                  setSettings({ ...settings, globalFreeDeliveryAbove: Number(e.target.value) || 0 })
                }
              />
            </Field>
            <Field label="Default Delivery Fee (₹)">
              <MoneyInput
                value={settings.defaultDeliveryFee}
                onChange={(e) =>
                  setSettings({ ...settings, defaultDeliveryFee: Number(e.target.value) || 0 })
                }
              />
            </Field>
            <Field label="COD Max Order Value (₹)">
              <MoneyInput
                value={settings.codMaxOrderValue}
                onChange={(e) =>
                  setSettings({ ...settings, codMaxOrderValue: Number(e.target.value) || 0 })
                }
              />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Toggle
              label="Cash on Delivery Enabled Globally"
              checked={settings.codEnabled}
              onChange={(v) => setSettings({ ...settings, codEnabled: v })}
            />
            <Toggle
              label="Allow Guest Checkout"
              checked={settings.guestCheckout}
              onChange={(v) => setSettings({ ...settings, guestCheckout: v })}
            />
          </div>
        </div>

        <button
          type="submit"
          className="min-h-[48px] px-6 rounded-[10px] bg-[#F59E0B] hover:bg-[#D98806] text-[#14213D] font-bold text-sm cursor-pointer"
        >
          Save All Store Settings
        </button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 space-y-3">
          <h2 className="font-heading font-bold text-base text-[#14213D]">Staff &amp; Admin Users</h2>
          <div className="space-y-2">
            {staff.map((u) => (
              <div key={u.id} className="flex justify-between text-sm py-1.5 border-b border-[#E5E1D8]">
                <span>
                  <strong>{u.fullName}</strong> ({u.email})
                </span>
                <StatusBadge status={u.role} />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
            <TextInput placeholder="Name" value={newStaffName} onChange={(e) => setNewStaffName(e.target.value)} />
            <TextInput placeholder="Email" value={newStaffEmail} onChange={(e) => setNewStaffEmail(e.target.value)} />
            <TextInput type="password" placeholder="Password (8+ chars)" value={newStaffPass} onChange={(e) => setNewStaffPass(e.target.value)} />
          </div>
          <button
            type="button"
            onClick={async () => {
              try {
                await adminApi.post('/admin/users', {
                  fullName: newStaffName,
                  email: newStaffEmail,
                  password: newStaffPass,
                  role: 'STAFF',
                });
                toast('Staff member added');
                setNewStaffEmail('');
                setNewStaffName('');
                setNewStaffPass('');
                const r = await adminApi.get<{ users: { id: string; email: string; fullName: string; role: string }[] }>('/admin/users');
                setStaff(r.users);
              } catch (err) {
                toast(err instanceof ApiError ? err.message : 'Failed', 'error');
              }
            }}
            className="min-h-[42px] px-4 rounded-[10px] bg-[#14213D] text-white text-xs font-bold cursor-pointer"
          >
            Add Staff Member
          </button>
        </div>

        <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 space-y-3 h-fit">
          <h2 className="font-heading font-bold text-base text-[#14213D]">Change My Password</h2>
          <TextInput
            type="password"
            placeholder="Current Password"
            value={currPass}
            onChange={(e) => setCurrPass(e.target.value)}
          />
          <TextInput
            type="password"
            placeholder="New Password (8+ characters)"
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
          />
          <button
            type="button"
            onClick={async () => {
              try {
                await adminApi.patch('/admin/me/password', {
                  currentPassword: currPass,
                  newPassword: newPass,
                });
                toast('Password updated');
                setCurrPass('');
                setNewPass('');
              } catch (err) {
                toast(err instanceof ApiError ? err.message : 'Failed', 'error');
              }
            }}
            className="min-h-[42px] px-4 rounded-[10px] bg-[#14213D] text-white text-xs font-bold cursor-pointer"
          >
            Update Password
          </button>
        </div>
      </div>
    </div>
  );
};
