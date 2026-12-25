import React, { useEffect, useState } from 'react';
import { ArrowLeft, Plus, Save, Trash2 } from 'lucide-react';
import { adminApi, ApiError } from '../../lib/api';
import { navigateAdmin } from '../adminRouter';
import {
  Field,
  MoneyInput,
  NumberInput,
  PageHeader,
  SelectInput,
  TextArea,
  TextInput,
  Toggle,
  useAdminToast,
} from '../components/AdminUI';
import { ImageUploader, UploadedImageItem } from '../components/ImageUploader';
import { AdminProductPreview } from '../components/AdminProductPreview';
import { formatInr } from '../../components/ui/DesignPrimitives';
import { computePriceGstBreakdown, GST_SLABS } from '../../utils/gst';

interface VariantFormRow {
  id?: string;
  title: string;
  size: string;
  colorName: string;
  colorHex: string;
  price: string;
  salePrice: string;
  stockQty: string;
  sku: string;
  isActive: boolean;
}

interface CategoryOption {
  id: string;
  name: string;
  aspectRatio: string;
}

export const AdminProductEditorPage: React.FC<{ productId?: string }> = ({ productId }) => {
  const { toast } = useAdminToast();
  const isEdit = Boolean(productId);

  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  // Basic
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [sku, setSku] = useState('');
  const [brand, setBrand] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [shortSummary, setShortSummary] = useState('');
  const [description, setDescription] = useState('');
  const [tagsText, setTagsText] = useState('');

  // Images
  const [images, setImages] = useState<UploadedImageItem[]>([]);

  // Pricing
  const [basePrice, setBasePrice] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [saleEndsAt, setSaleEndsAt] = useState('');
  const [taxInclusive, setTaxInclusive] = useState(true);
  const [gstRate, setGstRate] = useState<number>(5);
  const [hsnCode, setHsnCode] = useState('');

  // Inventory & Variants
  const [stockQty, setStockQty] = useState('10');
  const [lowStockThreshold, setLowStockThreshold] = useState('5');
  const [variants, setVariants] = useState<VariantFormRow[]>([]);

  // Delivery & Returns
  const [freeDelivery, setFreeDelivery] = useState(false);
  const [deliveryCharge, setDeliveryCharge] = useState('');
  const [codAvailable, setCodAvailable] = useState(true);
  const [weightGrams, setWeightGrams] = useState('');
  const [returnable, setReturnable] = useState(true);
  const [returnWindowDays, setReturnWindowDays] = useState('7');
  const [returnShippingNote, setReturnShippingNote] = useState('');
  const [warrantySummary, setWarrantySummary] = useState('');
  const [countryOfOrigin, setCountryOfOrigin] = useState('India');
  const [importerDetails, setImporterDetails] = useState('');

  // Visibility & Badges
  const [isFeatured, setIsFeatured] = useState(false);
  const [isTrending, setIsTrending] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(false);
  const [isSponsored, setIsSponsored] = useState(false);
  const [sortOrder, setSortOrder] = useState('0');

  // Specs & FAQs
  const [specs, setSpecs] = useState<{ label: string; value: string }[]>([]);
  const [faqs, setFaqs] = useState<{ q: string; a: string }[]>([]);

  // SEO
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  useEffect(() => {
    adminApi
      .get<{ categories: CategoryOption[] }>('/admin/categories')
      .then((res) => {
        setCategories(res.categories);
        if (!isEdit && res.categories[0]) {
          setCategoryId(res.categories[0].id);
        }
      })
      .catch(() => {});
  }, [isEdit]);

  useEffect(() => {
    if (!productId) return;
    setLoading(true);
    adminApi
      .get<{
        product: {
          name: string;
          slug: string;
          sku: string;
          brand: string | null;
          categoryId: string;
          shortSummary: string | null;
          description: string;
          tags: string[];
          basePrice: number;
          salePrice: number | null;
          costPrice?: number | null;
          saleEndsAt: string | null;
          taxInclusive: boolean;
          gstRate?: number | null;
          hsnCode?: string | null;
          stockQty: number;
          lowStockThreshold: number;
          freeDelivery: boolean;
          deliveryCharge: number | null;
          codAvailable: boolean;
          weightGrams: number | null;
          returnable: boolean;
          returnWindowDays: number;
          returnShippingNote: string | null;
          warrantySummary: string | null;
          countryOfOrigin: string | null;
          importerDetails: string | null;
          isFeatured: boolean;
          isTrending: boolean;
          isBestSeller: boolean;
          isNewArrival: boolean;
          isSponsored: boolean;
          sortOrder: number;
          metaTitle: string | null;
          metaDescription: string | null;
          images: { url: string; alt: string }[];
          variants: {
            id: string;
            sku: string;
            title: string;
            colorHex: string | null;
            attributes: Record<string, string>;
            price: number;
            salePrice: number | null;
            stockQty: number;
            isActive: boolean;
          }[];
          specs: { label: string; value: string }[] | null;
          faqs: { q: string; a: string }[] | null;
        };
      }>(`/admin/products/${productId}`)
      .then(({ product: p }) => {
        setName(p.name);
        setSlug(p.slug);
        setSku(p.sku);
        setBrand(p.brand || '');
        setCategoryId(p.categoryId);
        setShortSummary(p.shortSummary || '');
        setDescription(p.description);
        setTagsText((p.tags || []).join(', '));
        setImages((p.images || []).map((i) => ({ url: i.url, alt: i.alt })));
        setBasePrice(String(p.basePrice));
        setSalePrice(p.salePrice ? String(p.salePrice) : '');
        setCostPrice(p.costPrice !== undefined && p.costPrice !== null ? String(p.costPrice) : '');
        setSaleEndsAt(p.saleEndsAt ? p.saleEndsAt.slice(0, 16) : '');
        setTaxInclusive(p.taxInclusive);
        setGstRate(p.gstRate !== undefined && p.gstRate !== null ? Number(p.gstRate) : 0);
        setHsnCode(p.hsnCode ?? '');
        setStockQty(String(p.stockQty));
        setLowStockThreshold(String(p.lowStockThreshold));
        setFreeDelivery(p.freeDelivery);
        setDeliveryCharge(p.deliveryCharge !== null ? String(p.deliveryCharge) : '');
        setCodAvailable(p.codAvailable);
        setWeightGrams(p.weightGrams !== null ? String(p.weightGrams) : '');
        setReturnable(p.returnable);
        setReturnWindowDays(String(p.returnWindowDays));
        setReturnShippingNote(p.returnShippingNote || '');
        setWarrantySummary(p.warrantySummary || '');
        setCountryOfOrigin(p.countryOfOrigin || 'India');
        setImporterDetails(p.importerDetails || '');
        setIsFeatured(p.isFeatured);
        setIsTrending(p.isTrending);
        setIsBestSeller(p.isBestSeller);
        setIsNewArrival(p.isNewArrival);
        setIsSponsored(p.isSponsored);
        setSortOrder(String(p.sortOrder));
        setMetaTitle(p.metaTitle || '');
        setMetaDescription(p.metaDescription || '');
        setSpecs(Array.isArray(p.specs) ? p.specs : []);
        setFaqs(Array.isArray(p.faqs) ? p.faqs : []);
        setVariants(
          (p.variants || []).map((v) => ({
            id: v.id,
            title: v.title,
            size: v.attributes?.size || '',
            colorName: v.attributes?.color || '',
            colorHex: v.colorHex || v.attributes?.colorHex || '#14213D',
            price: String(v.price),
            salePrice: v.salePrice ? String(v.salePrice) : '',
            stockQty: String(v.stockQty),
            sku: v.sku,
            isActive: v.isActive,
          }))
        );
        setDirty(false);
      })
      .catch((err) => toast(err instanceof ApiError ? err.message : 'Failed to load product', 'error'))
      .finally(() => setLoading(false));
  }, [productId]);

  const mark = <T,>(setter: React.Dispatch<React.SetStateAction<T>>) => (val: T) => {
    setDirty(true);
    setter(val);
  };

  const mrpNum = Number(basePrice) || 0;
  const saleNum = salePrice ? Number(salePrice) : null;
  const costNum = costPrice.trim() !== '' ? Number(costPrice) : null;
  const discountPct =
    saleNum && mrpNum > saleNum ? Math.round(((mrpNum - saleNum) / mrpNum) * 100) : 0;

  const handleSave = async (publish: boolean) => {
    if (!name.trim()) return toast('Product name is required', 'error');
    if (!sku.trim()) return toast('SKU is required', 'error');
    if (!categoryId) return toast('Please choose a category', 'error');
    if (mrpNum <= 0) return toast('MRP / Base Price must be greater than ₹0', 'error');
    if (!description.trim()) return toast('Description is required', 'error');

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim() || undefined,
        sku: sku.trim(),
        brand: brand.trim() || null,
        categoryId,
        shortSummary: shortSummary.trim() || null,
        description: description.trim(),
        tags: tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        basePrice: mrpNum,
        salePrice: saleNum && saleNum > 0 ? saleNum : null,
        costPrice: costNum !== null && !Number.isNaN(costNum) && costNum >= 0 ? costNum : null,
        saleEndsAt: saleEndsAt ? new Date(saleEndsAt).toISOString() : null,
        stockQty: Number(stockQty) || 0,
        lowStockThreshold: Number(lowStockThreshold) || 5,
        freeDelivery,
        deliveryCharge: !freeDelivery && deliveryCharge ? Number(deliveryCharge) : null,
        codAvailable,
        returnable,
        returnWindowDays: Number(returnWindowDays) || 7,
        returnShippingNote: returnShippingNote.trim() || null,
        warrantySummary: warrantySummary.trim() || null,
        countryOfOrigin: countryOfOrigin.trim() || 'India',
        importerDetails: importerDetails.trim() || null,
        weightGrams: weightGrams ? Number(weightGrams) : null,
        taxInclusive,
        gstRate: Number(gstRate) || 0,
        hsnCode: hsnCode.trim() || null,
        isActive: publish,
        isFeatured,
        isTrending,
        isBestSeller,
        isNewArrival,
        isSponsored,
        sortOrder: Number(sortOrder) || 0,
        metaTitle: metaTitle.trim() || null,
        metaDescription: metaDescription.trim() || null,
        images,
        variants: variants.map((v) => ({
          ...(v.id ? { id: v.id } : {}),
          title: v.title.trim(),
          sku: v.sku.trim(),
          size: v.size.trim() || null,
          colorName: v.colorName.trim() || null,
          colorHex: v.colorHex || null,
          price: Number(v.price) || mrpNum,
          salePrice: v.salePrice ? Number(v.salePrice) : null,
          stockQty: Number(v.stockQty) || 0,
          isActive: v.isActive,
        })),
        specs: specs.filter((s) => s.label.trim() && s.value.trim()),
        faqs: faqs.filter((f) => f.q.trim() && f.a.trim()),
      };

      if (isEdit && productId) {
        await adminApi.put(`/admin/products/${productId}`, payload);
        toast(publish ? 'Product updated & published' : 'Saved as draft');
      } else {
        await adminApi.post('/admin/products', payload);
        toast(publish ? 'Product created & published' : 'Draft product created');
      }
      setDirty(false);
      navigateAdmin('/admin/products');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-96 rounded-[12px] bg-[#E5E1D8]/50 animate-pulse" />;
  }

  return (
    <div className="space-y-6 pb-24">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => navigateAdmin('/admin/products')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2456E6] hover:underline cursor-pointer"
        >
          <ArrowLeft size={16} /> Back to Products
        </button>
      </div>

      <PageHeader
        title={isEdit ? `Edit: ${name || 'Product'}` : 'Add New Product'}
        subtitle="Fill in pricing, photos, stock, delivery, and Cash on Delivery rules."
      />

      {/* Sticky Section Nav */}
      <nav className="sticky top-14 lg:top-0 z-20 bg-[#FAF8F5]/95 backdrop-blur-sm py-2 border-b border-[#E5E1D8] flex gap-2 overflow-x-auto no-scrollbar text-xs font-semibold">
        {[
          ['#sec-basic', 'Basic Info'],
          ['#sec-images', 'Images'],
          ['#sec-pricing', 'Pricing'],
          ['#sec-inventory', 'Inventory & Variants'],
          ['#sec-delivery', 'Delivery & Returns'],
          ['#sec-visibility', 'Badges'],
          ['#sec-specs', 'Specs & FAQs'],
          ['#sec-seo', 'SEO'],
        ].map(([href, label]) => (
          <a
            key={href}
            href={href}
            className="px-3 py-1.5 rounded-full bg-white border border-[#E5E1D8] text-[#14213D] hover:border-[#2456E6] whitespace-nowrap"
          >
            {label}
          </a>
        ))}
      </nav>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-6">
          {/* 1. Basic Info */}
          <section id="sec-basic" className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 sm:p-6 space-y-4">
            <h2 className="font-heading font-bold text-lg text-[#14213D]">1. Basic Information</h2>
            <Field label="Product Name" required>
              <TextInput
                value={name}
                onChange={(e) => mark(setName)(e.target.value)}
                placeholder="e.g. Studio Quiet ANC Wireless Headphones"
              />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="URL Slug" helper="Leave blank to auto-generate from name">
                <TextInput
                  value={slug}
                  onChange={(e) => mark(setSlug)(e.target.value)}
                  placeholder="auto-generated-from-name"
                />
              </Field>
              <Field label="SKU (Unique Code)" required>
                <TextInput
                  value={sku}
                  onChange={(e) => mark(setSku)(e.target.value)}
                  placeholder="e.g. BO-EL-101"
                />
              </Field>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Brand">
                <TextInput
                  value={brand}
                  onChange={(e) => mark(setBrand)(e.target.value)}
                  placeholder="e.g. Kaveri Sound"
                />
              </Field>
              <Field label="Category" required>
                <SelectInput
                  value={categoryId}
                  onChange={(e) => mark(setCategoryId)(e.target.value)}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </SelectInput>
              </Field>
            </div>
            <Field label="Short Summary">
              <TextInput
                value={shortSummary}
                onChange={(e) => mark(setShortSummary)(e.target.value)}
                placeholder="One-line highlight shown in search and quick view"
              />
            </Field>
            <Field label="Full Description" required>
              <TextArea
                rows={4}
                value={description}
                onChange={(e) => mark(setDescription)(e.target.value)}
                placeholder="Describe key features, material, and usage clearly..."
              />
            </Field>
            <Field label="Tags" helper="Comma-separated keywords (e.g. wireless, bluetooth, travel)">
              <TextInput
                value={tagsText}
                onChange={(e) => mark(setTagsText)(e.target.value)}
                placeholder="wireless, fast-charge"
              />
            </Field>
          </section>

          {/* 2. Images */}
          <section id="sec-images" className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 sm:p-6 space-y-4">
            <h2 className="font-heading font-bold text-lg text-[#14213D]">2. Product Images</h2>
            <ImageUploader
              images={images}
              onChange={(next) => {
                setDirty(true);
                setImages(next);
              }}
            />
          </section>

          {/* 3. Pricing & GST */}
          <section id="sec-pricing" className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 sm:p-6 space-y-5">
            <h2 className="font-heading font-bold text-lg text-[#14213D]">3. Pricing, GST &amp; Deals</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="MRP / Base Price" required>
                <MoneyInput
                  value={basePrice}
                  onChange={(e) => mark(setBasePrice)(e.target.value)}
                  placeholder="3999"
                />
              </Field>
              <Field
                label="Selling / Sale Price"
                helper={discountPct > 0 ? `Discount: ${discountPct}% off MRP` : 'Leave blank if no discount'}
              >
                <MoneyInput
                  value={salePrice}
                  onChange={(e) => mark(setSalePrice)(e.target.value)}
                  placeholder="2999"
                />
              </Field>
              <Field
                label="Cost / Purchase Price"
                helper="Used for Profit & Loss reports (hidden from customers)"
              >
                <MoneyInput
                  value={costPrice}
                  onChange={(e) => mark(setCostPrice)(e.target.value)}
                  placeholder="2200"
                />
              </Field>
            </div>

            {/* Indian GST Configuration (WooCommerce-style Inclusive / Exclusive) */}
            <div className="rounded-[12px] border border-[#DCE7F2] bg-[#F8FBFE] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-heading font-bold text-sm text-[#0C4A6E]">
                    GST Tax Settings (India)
                  </h3>
                  <p className="text-xs text-[#5B6372]">
                    Choose the GST slab and whether your entered price already includes GST or adds GST extra at checkout.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#E0F2FE] text-[#0284C7] text-[11px] font-bold">
                  {gstRate === 0
                    ? 'GST Exempt (0%)'
                    : `${gstRate}% GST • ${taxInclusive ? 'Inclusive' : '+ Extra at Checkout'}`}
                </span>
              </div>

              {/* Quick GST Slab Selector */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#14213D]">GST Rate Slab</label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {GST_SLABS.map((slab) => {
                    const active = gstRate === slab.rate;
                    return (
                      <button
                        key={slab.rate}
                        type="button"
                        onClick={() => mark(setGstRate)(slab.rate)}
                        className={`p-2.5 rounded-[10px] border text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-[#0284C7] text-white border-[#0284C7] shadow-xs'
                            : 'bg-white text-[#14213D] border-[#E5E1D8] hover:border-[#0284C7]'
                        }`}
                      >
                        <div className="font-heading font-extrabold text-xs">{slab.label}</div>
                        <div
                          className={`text-[10px] mt-0.5 leading-tight ${
                            active ? 'text-white/85' : 'text-[#5B6372]'
                          }`}
                        >
                          {slab.hint}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Price Mode: Inclusive vs Exclusive of GST + HSN Code */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
                <div className="lg:col-span-8 space-y-2">
                  <label className="block text-xs font-bold text-[#14213D]">
                    How should GST be applied to your Selling Price?
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => mark(setTaxInclusive)(true)}
                      className={`p-3 rounded-[10px] border text-left transition-all cursor-pointer ${
                        taxInclusive
                          ? 'bg-[#E0F2FE]/80 border-[#0284C7] ring-2 ring-[#0284C7]/15'
                          : 'bg-white border-[#E5E1D8] hover:border-[#0284C7]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-[#0C4A6E]">
                          Including GST (Recommended)
                        </span>
                        <span
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                            taxInclusive ? 'border-[#0284C7]' : 'border-[#CBD5E1]'
                          }`}
                        >
                          {taxInclusive && <span className="w-2 h-2 rounded-full bg-[#0284C7]" />}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#5B6372] mt-1">
                        Selling price already includes GST (Indian MRP style). Customer pays exact price.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => mark(setTaxInclusive)(false)}
                      className={`p-3 rounded-[10px] border text-left transition-all cursor-pointer ${
                        !taxInclusive
                          ? 'bg-[#E0F2FE]/80 border-[#0284C7] ring-2 ring-[#0284C7]/15'
                          : 'bg-white border-[#E5E1D8] hover:border-[#0284C7]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-[#0C4A6E]">
                          Excluding GST (+ GST Extra)
                        </span>
                        <span
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                            !taxInclusive ? 'border-[#0284C7]' : 'border-[#CBD5E1]'
                          }`}
                        >
                          {!taxInclusive && <span className="w-2 h-2 rounded-full bg-[#0284C7]" />}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#5B6372] mt-1">
                        Selling price is before tax. GST ({gstRate}%) is added on top at checkout.
                      </p>
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-4">
                  <Field
                    label="HSN / SAC Code"
                    helper="Optional (e.g. 2106 sweets, 0709 veg, 6205 clothes)"
                  >
                    <TextInput
                      value={hsnCode}
                      onChange={(e) => mark(setHsnCode)(e.target.value)}
                      placeholder="e.g. 2106"
                      maxLength={20}
                    />
                  </Field>
                </div>
              </div>

              {/* Live GST & Profit Breakdown Preview */}
              {(() => {
                const effectiveSell = saleNum && saleNum > 0 ? saleNum : mrpNum;
                if (effectiveSell <= 0) return null;
                const breakdown = computePriceGstBreakdown(effectiveSell, gstRate, taxInclusive, costNum);
                return (
                  <div className="rounded-[10px] bg-white border border-[#DCE7F2] p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <div className="text-[10.5px] font-semibold text-[#5B6372]">Taxable Base Value</div>
                      <div className="font-heading font-bold text-sm text-[#14213D] tabular-nums mt-0.5">
                        {formatInr(breakdown.taxableBase)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10.5px] font-semibold text-[#5B6372]">
                        GST ({gstRate}%)
                      </div>
                      <div className="font-heading font-bold text-sm text-[#0284C7] tabular-nums mt-0.5">
                        {formatInr(breakdown.gstAmount)}
                      </div>
                      {gstRate > 0 && (
                        <div className="text-[10px] text-[#64748B] tabular-nums">
                          CGST {gstRate / 2}% ({formatInr(breakdown.cgst)}) + SGST {gstRate / 2}% (
                          {formatInr(breakdown.sgst)})
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="text-[10.5px] font-semibold text-[#5B6372]">Customer Pays</div>
                      <div className="font-heading font-extrabold text-sm text-[#0C4A6E] tabular-nums mt-0.5">
                        {formatInr(breakdown.customerPays)}
                      </div>
                      <div className="text-[10px] text-[#64748B]">
                        {taxInclusive ? 'Inclusive of GST' : '+ GST added at checkout'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10.5px] font-semibold text-[#5B6372]">Est. Net Profit / Unit</div>
                      {breakdown.netProfit !== null ? (
                        <>
                          <div
                            className={`font-heading font-extrabold text-sm tabular-nums mt-0.5 ${
                              breakdown.netProfit >= 0 ? 'text-[#137A46]' : 'text-[#C62828]'
                            }`}
                          >
                            {breakdown.netProfit >= 0 ? '+' : '-'}
                            {formatInr(Math.abs(breakdown.netProfit))}
                          </div>
                          <div className="text-[10px] text-[#64748B]">Base value − Cost price</div>
                        </>
                      ) : (
                        <div className="text-[11px] text-[#64748B] mt-0.5">Enter Cost Price</div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <Field
                label="Deal End Date & Time"
                helper="Optional — shows a real countdown in Today's Deals"
              >
                <TextInput
                  type="datetime-local"
                  value={saleEndsAt}
                  onChange={(e) => mark(setSaleEndsAt)(e.target.value)}
                />
              </Field>
              <p className="text-xs text-[#5B6372] bg-[#FAF8F5] p-3 rounded-lg border border-[#E5E1D8]">
                Note: Strike-through price shown to customers is automatically computed as the lowest price in the last 30 days (Indian e-commerce rule).
              </p>
            </div>
          </section>

          {/* 4. Inventory & Variants */}
          <section id="sec-inventory" className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading font-bold text-lg text-[#14213D]">4. Inventory &amp; Variants</h2>
              <button
                type="button"
                onClick={() => {
                  setDirty(true);
                  setVariants((prev) => [
                    ...prev,
                    {
                      title: '',
                      size: '',
                      colorName: '',
                      colorHex: '#14213D',
                      price: basePrice || '999',
                      salePrice: salePrice || '',
                      stockQty: '10',
                      sku: `${sku || 'SKU'}-V${prev.length + 1}`,
                      isActive: true,
                    },
                  ]);
                }}
                className="px-3 py-2 rounded-[10px] bg-[#14213D] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus size={14} /> Add Variant
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field
                label="Simple Stock Quantity"
                helper={
                  variants.length > 0
                    ? 'When variants exist, total variant stock is used automatically.'
                    : 'Available units for this product'
                }
              >
                <NumberInput
                  min={0}
                  value={stockQty}
                  onChange={(e) => mark(setStockQty)(e.target.value)}
                />
              </Field>
              <Field label="Low Stock Alert Threshold">
                <NumberInput
                  min={0}
                  value={lowStockThreshold}
                  onChange={(e) => mark(setLowStockThreshold)(e.target.value)}
                />
              </Field>
            </div>

            {variants.length > 0 && (
              <div className="space-y-3 pt-2">
                {variants.map((v, idx) => (
                  <div
                    key={v.id || idx}
                    className="p-3.5 rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#14213D]">Variant #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setDirty(true);
                          setVariants((prev) => prev.filter((_, i) => i !== idx));
                        }}
                        className="text-xs text-[#C62828] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 size={13} /> Remove
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <TextInput
                        placeholder="Option Title (e.g. M / Navy)"
                        value={v.title}
                        onChange={(e) => {
                          setDirty(true);
                          const next = [...variants];
                          next[idx].title = e.target.value;
                          setVariants(next);
                        }}
                      />
                      <TextInput
                        placeholder="Variant SKU"
                        value={v.sku}
                        onChange={(e) => {
                          setDirty(true);
                          const next = [...variants];
                          next[idx].sku = e.target.value;
                          setVariants(next);
                        }}
                      />
                      <TextInput
                        placeholder="Size (optional)"
                        value={v.size}
                        onChange={(e) => {
                          setDirty(true);
                          const next = [...variants];
                          next[idx].size = e.target.value;
                          setVariants(next);
                        }}
                      />
                      <div className="flex gap-2">
                        <input
                          type="color"
                          value={v.colorHex || '#14213D'}
                          onChange={(e) => {
                            setDirty(true);
                            const next = [...variants];
                            next[idx].colorHex = e.target.value;
                            setVariants(next);
                          }}
                          className="w-11 h-11 rounded-[10px] border border-[#E5E1D8] bg-white p-1 cursor-pointer"
                          title="Colour Swatch"
                        />
                        <TextInput
                          placeholder="Colour Name"
                          value={v.colorName}
                          onChange={(e) => {
                            setDirty(true);
                            const next = [...variants];
                            next[idx].colorName = e.target.value;
                            setVariants(next);
                          }}
                        />
                      </div>
                      <MoneyInput
                        placeholder="MRP"
                        value={v.price}
                        onChange={(e) => {
                          setDirty(true);
                          const next = [...variants];
                          next[idx].price = e.target.value;
                          setVariants(next);
                        }}
                      />
                      <MoneyInput
                        placeholder="Sale Price"
                        value={v.salePrice}
                        onChange={(e) => {
                          setDirty(true);
                          const next = [...variants];
                          next[idx].salePrice = e.target.value;
                          setVariants(next);
                        }}
                      />
                      <NumberInput
                        min={0}
                        placeholder="Stock"
                        value={v.stockQty}
                        onChange={(e) => {
                          setDirty(true);
                          const next = [...variants];
                          next[idx].stockQty = e.target.value;
                          setVariants(next);
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 5. Delivery & Returns */}
          <section id="sec-delivery" className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 sm:p-6 space-y-4">
            <h2 className="font-heading font-bold text-lg text-[#14213D]">5. Delivery, COD &amp; Returns</h2>
            <div className="space-y-3 p-4 rounded-[10px] bg-[#FAF8F5] border border-[#E5E1D8]">
              <Toggle
                label="Free Delivery on This Product"
                description="When ON, delivery fee is ₹0 regardless of PIN code or order total"
                checked={freeDelivery}
                onChange={(v) => mark(setFreeDelivery)(v)}
              />
              {!freeDelivery && (
                <Field
                  label="Extra / Override Delivery Charge (Optional)"
                  helper="Leave blank to use the customer's PIN-code delivery zone fee"
                >
                  <MoneyInput
                    value={deliveryCharge}
                    onChange={(e) => mark(setDeliveryCharge)(e.target.value)}
                    placeholder="Zone default"
                  />
                </Field>
              )}
              <Toggle
                label="Cash on Delivery (COD) Available"
                description="Turn OFF for high-value or made-to-order prepaid-only products"
                checked={codAvailable}
                onChange={(v) => mark(setCodAvailable)(v)}
              />
              <Toggle
                label="Returnable Product"
                checked={returnable}
                onChange={(v) => mark(setReturnable)(v)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="Return Window (Days)">
                <NumberInput
                  min={0}
                  value={returnWindowDays}
                  onChange={(e) => mark(setReturnWindowDays)(e.target.value)}
                />
              </Field>
              <Field label="Weight (grams)">
                <NumberInput
                  min={0}
                  value={weightGrams}
                  onChange={(e) => mark(setWeightGrams)(e.target.value)}
                  placeholder="e.g. 450"
                />
              </Field>
              <Field label="Country of Origin">
                <TextInput
                  value={countryOfOrigin}
                  onChange={(e) => mark(setCountryOfOrigin)(e.target.value)}
                />
              </Field>
            </div>

            {countryOfOrigin.trim().toLowerCase() !== 'india' && (
              <Field label="Importer Name & Address (Required for Imports)">
                <TextInput
                  value={importerDetails}
                  onChange={(e) => mark(setImporterDetails)(e.target.value)}
                  placeholder="Legal importer name and Indian address"
                />
              </Field>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Return Shipping Note">
                <TextInput
                  value={returnShippingNote}
                  onChange={(e) => mark(setReturnShippingNote)(e.target.value)}
                  placeholder="e.g. Free pickup within 7 days"
                />
              </Field>
              <Field label="Warranty Summary">
                <TextInput
                  value={warrantySummary}
                  onChange={(e) => mark(setWarrantySummary)(e.target.value)}
                  placeholder="e.g. 1 Year Manufacturer Warranty"
                />
              </Field>
            </div>
          </section>

          {/* 6. Visibility & Badges */}
          <section id="sec-visibility" className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 sm:p-6 space-y-3">
            <h2 className="font-heading font-bold text-lg text-[#14213D]">6. Homepage Visibility &amp; Badges</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Toggle label="Featured" checked={isFeatured} onChange={(v) => mark(setIsFeatured)(v)} />
              <Toggle label="Trending Now" checked={isTrending} onChange={(v) => mark(setIsTrending)(v)} />
              <Toggle label="Best Seller" checked={isBestSeller} onChange={(v) => mark(setIsBestSeller)(v)} />
              <Toggle label="New Arrival" checked={isNewArrival} onChange={(v) => mark(setIsNewArrival)(v)} />
              <Toggle
                label="Sponsored Listing"
                description="Labelled 'Ad' on storefront"
                checked={isSponsored}
                onChange={(v) => mark(setIsSponsored)(v)}
              />
              <Field label="Sort Order">
                <NumberInput value={sortOrder} onChange={(e) => mark(setSortOrder)(e.target.value)} />
              </Field>
            </div>
          </section>

          {/* 7. Specs & FAQs */}
          <section id="sec-specs" className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-heading font-bold text-lg text-[#14213D]">7. Specifications &amp; FAQs</h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDirty(true);
                    setSpecs((s) => [...s, { label: '', value: '' }]);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#E5E1D8] text-xs font-bold cursor-pointer"
                >
                  + Spec
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDirty(true);
                    setFaqs((f) => [...f, { q: '', a: '' }]);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#E5E1D8] text-xs font-bold cursor-pointer"
                >
                  + FAQ
                </button>
              </div>
            </div>

            {specs.map((sp, i) => (
              <div key={i} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <div className="sm:col-span-5">
                  <TextInput
                    placeholder="Spec name (e.g. Weight)"
                    value={sp.label}
                    onChange={(e) => {
                      const next = [...specs];
                      next[i].label = e.target.value;
                      setSpecs(next);
                    }}
                  />
                </div>
                <div className="sm:col-span-6">
                  <TextInput
                    placeholder="Value (e.g. 245 g)"
                    value={sp.value}
                    onChange={(e) => {
                      const next = [...specs];
                      next[i].value = e.target.value;
                      setSpecs(next);
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setSpecs(specs.filter((_, idx) => idx !== i))}
                  className="p-2 text-[#C62828] cursor-pointer"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}

            {faqs.map((fq, i) => (
              <div key={i} className="p-3 rounded-lg bg-[#FAF8F5] space-y-2">
                <div className="flex gap-2">
                  <TextInput
                    placeholder="Question"
                    value={fq.q}
                    onChange={(e) => {
                      const next = [...faqs];
                      next[i].q = e.target.value;
                      setFaqs(next);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setFaqs(faqs.filter((_, idx) => idx !== i))}
                    className="p-2 text-[#C62828] cursor-pointer"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                <TextInput
                  placeholder="Answer"
                  value={fq.a}
                  onChange={(e) => {
                    const next = [...faqs];
                    next[i].a = e.target.value;
                    setFaqs(next);
                  }}
                />
              </div>
            ))}
          </section>

          {/* 8. SEO */}
          <section id="sec-seo" className="bg-white rounded-[12px] border border-[#E5E1D8] p-5 sm:p-6 space-y-4">
            <h2 className="font-heading font-bold text-lg text-[#14213D]">8. Search Engine (SEO)</h2>
            <Field label={`Meta Title (${metaTitle.length}/60)`}>
              <TextInput
                maxLength={70}
                value={metaTitle}
                onChange={(e) => mark(setMetaTitle)(e.target.value)}
                placeholder={name || 'Product title'}
              />
            </Field>
            <Field label={`Meta Description (${metaDescription.length}/160)`}>
              <TextArea
                rows={2}
                maxLength={170}
                value={metaDescription}
                onChange={(e) => mark(setMetaDescription)(e.target.value)}
                placeholder={shortSummary || 'Short description for Google search'}
              />
            </Field>
            <div className="p-3.5 rounded-lg bg-[#FAF8F5] border border-[#E5E1D8] space-y-0.5">
              <div className="text-xs text-[#137A46]">bellaryonline.qelvora.in/product/{slug || 'your-product'}</div>
              <div className="text-sm font-bold text-[#2456E6]">{metaTitle || name || 'Product Title'}</div>
              <div className="text-xs text-[#5B6372] line-clamp-2">
                {metaDescription || shortSummary || 'Product description snippet.'}
              </div>
            </div>
          </section>
        </div>

        {/* Live Desktop Preview */}
        <aside className="hidden xl:block xl:col-span-4 sticky top-16 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-[#5B6372]">
            Live Storefront Card Preview
          </div>
          <AdminProductPreview
            name={name}
            brand={brand}
            imageUrl={images[0]?.url}
            basePrice={mrpNum}
            salePrice={saleNum}
            freeDelivery={freeDelivery}
            codAvailable={codAvailable}
            isBestSeller={isBestSeller}
            isNewArrival={isNewArrival}
          />
        </aside>
      </div>

      {/* Sticky Save Bar */}
      <div className="fixed bottom-0 inset-x-0 lg:left-64 z-30 bg-white border-t border-[#E5E1D8] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shadow-lg">
        <span className="text-xs font-semibold text-[#5B6372]">
          {dirty ? 'You have unsaved changes' : 'All changes saved'}
        </span>
        <div className="flex gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(false)}
            className="min-h-[44px] px-4 rounded-[10px] border-2 border-[#14213D] text-[#14213D] font-bold text-sm hover:bg-[#FAF8F5] cursor-pointer disabled:opacity-50"
          >
            Save as Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(true)}
            className="min-h-[44px] px-5 rounded-[10px] bg-[#F59E0B] hover:bg-[#D98806] text-[#14213D] font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Save size={16} />
            {saving ? 'Saving...' : 'Save & Publish'}
          </button>
        </div>
      </div>
    </div>
  );
};
