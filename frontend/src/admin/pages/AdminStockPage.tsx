import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Edit3,
  Minus,
  PackageX,
  Plus,
  Search,
} from 'lucide-react';
import { adminApi } from '../../lib/api';
import { Button, formatInr } from '../../components/ui/DesignPrimitives';
import { navigateAdmin } from '../adminRouter';
import {
  EmptyState,
  PageHeader,
  SelectInput,
  useAdminToast,
} from '../components/AdminUI';

interface StockVariant {
  id: string;
  sku: string;
  title: string;
  price: number;
  salePrice: number | null;
  costPrice: number | null;
  stockQty: number;
}

interface StockItem {
  id: string;
  sku: string;
  name: string;
  brand: string | null;
  isActive: boolean;
  category: { id: string; name: string; slug: string };
  imageUrl: string | null;
  basePrice: number;
  salePrice: number | null;
  costPrice: number | null;
  stockQty: number;
  effectiveStock: number;
  lowStockThreshold: number;
  stockStatus: 'in' | 'low' | 'out';
  retailValue: number;
  costValue: number;
  variants: StockVariant[];
}

interface StockSummary {
  totalProducts: number;
  totalUnits: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalRetailValue: number;
  totalCostValue: number;
  missingCostCount: number;
}

interface DraftRow {
  stockQty: number;
  lowStockThreshold: number;
  costPrice: string;
  variants: Record<string, { stockQty: number; costPrice: string }>;
}

export const AdminStockPage: React.FC = () => {
  const { toast } = useAdminToast();
  const [items, setItems] = useState<StockItem[]>([]);
  const [summary, setSummary] = useState<StockSummary | null>(null);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [filter, setFilter] = useState<'all' | 'in' | 'low' | 'out'>('all');
  const [drafts, setDrafts] = useState<Record<string, DraftRow>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('q', search.trim());
      if (categoryId !== 'all') qs.set('category', categoryId);
      if (filter !== 'all') qs.set('filter', filter);

      const [stockRes, catRes] = await Promise.all([
        adminApi.get<{ items: StockItem[]; summary: StockSummary }>(`/admin/stock?${qs.toString()}`),
        adminApi.get<{ categories: { id: string; name: string }[] }>('/admin/categories'),
      ]);

      setItems(stockRes.items);
      setSummary(stockRes.summary);
      setCategories(catRes.categories);

      const nextDrafts: Record<string, DraftRow> = {};
      for (const item of stockRes.items) {
        const varDrafts: Record<string, { stockQty: number; costPrice: string }> = {};
        for (const v of item.variants) {
          varDrafts[v.id] = {
            stockQty: v.stockQty,
            costPrice: v.costPrice !== null ? String(v.costPrice) : '',
          };
        }
        nextDrafts[item.id] = {
          stockQty: item.stockQty,
          lowStockThreshold: item.lowStockThreshold,
          costPrice: item.costPrice !== null ? String(item.costPrice) : '',
          variants: varDrafts,
        };
      }
      setDrafts(nextDrafts);
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, categoryId, filter, toast]);

  useEffect(() => {
    const t = window.setTimeout(load, 200);
    return () => window.clearTimeout(t);
  }, [load]);

  const updateDraft = (productId: string, patch: Partial<DraftRow>) => {
    setDrafts((prev) => ({
      ...prev,
      [productId]: { ...prev[productId], ...patch },
    }));
  };

  const updateVariantDraft = (
    productId: string,
    variantId: string,
    patch: Partial<{ stockQty: number; costPrice: string }>
  ) => {
    setDrafts((prev) => ({
      ...prev,
      [productId]: {
        ...prev[productId],
        variants: {
          ...prev[productId]?.variants,
          [variantId]: {
            ...prev[productId]?.variants?.[variantId],
            ...patch,
          },
        },
      },
    }));
  };

  const saveRow = async (item: StockItem) => {
    const d = drafts[item.id];
    if (!d) return;
    setSavingId(item.id);
    try {
      const parsedCost = d.costPrice.trim() === '' ? null : Number(d.costPrice);
      if (parsedCost !== null && (Number.isNaN(parsedCost) || parsedCost < 0)) {
        toast('Enter a valid non-negative cost price.', 'error');
        setSavingId(null);
        return;
      }

      const payload = {
        stockQty: Math.max(0, Math.round(d.stockQty)),
        lowStockThreshold: Math.max(0, Math.round(d.lowStockThreshold)),
        costPrice: parsedCost,
        variants: item.variants.map((v) => {
          const vd = d.variants[v.id];
          const vCost = vd?.costPrice.trim() === '' ? null : Number(vd?.costPrice);
          return {
            id: v.id,
            stockQty: Math.max(0, Math.round(vd?.stockQty ?? v.stockQty)),
            costPrice: vCost !== null && !Number.isNaN(vCost) && vCost >= 0 ? vCost : null,
          };
        }),
      };

      await adminApi.patch(`/admin/stock/${item.id}`, payload);
      toast(`Stock updated for "${item.name}".`);
      load();
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stock & Cost Inventory"
        subtitle="Update stock quantities, low-stock alert levels, and cost prices for Profit & Loss tracking."
        actions={
          <Button variant="primary" onClick={() => navigateAdmin('/admin/reports')}>
            View Profit &amp; Loss Reports →
          </Button>
        }
      />

      {/* KPI Summary Cards */}
      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-4 shadow-2xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#5B6372]">
              Total Products
            </div>
            <div className="font-heading font-extrabold text-2xl text-[#14213D] mt-1 tabular-nums">
              {summary.totalProducts}
            </div>
            <div className="text-xs text-[#5B6372] mt-1 tabular-nums">
              {summary.totalUnits} total units
            </div>
          </div>

          <div className="bg-white rounded-[12px] border border-[#E5E1D8] border-l-4 border-l-[#F59E0B] p-4 shadow-2xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#5B6372]">
              Low Stock
            </div>
            <div className="font-heading font-extrabold text-2xl text-[#B45309] mt-1 tabular-nums">
              {summary.lowStockCount}
            </div>
            <button
              type="button"
              onClick={() => setFilter(filter === 'low' ? 'all' : 'low')}
              className="text-xs font-semibold text-[#2456E6] hover:underline mt-1 cursor-pointer"
            >
              {filter === 'low' ? 'Show all' : 'Filter low stock'}
            </button>
          </div>

          <div className="bg-white rounded-[12px] border border-[#E5E1D8] border-l-4 border-l-[#C62828] p-4 shadow-2xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#5B6372]">
              Out of Stock
            </div>
            <div className="font-heading font-extrabold text-2xl text-[#C62828] mt-1 tabular-nums">
              {summary.outOfStockCount}
            </div>
            <button
              type="button"
              onClick={() => setFilter(filter === 'out' ? 'all' : 'out')}
              className="text-xs font-semibold text-[#2456E6] hover:underline mt-1 cursor-pointer"
            >
              {filter === 'out' ? 'Show all' : 'Filter out of stock'}
            </button>
          </div>

          <div className="bg-white rounded-[12px] border border-[#E5E1D8] border-l-4 border-l-[#0284C7] p-4 shadow-2xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#5B6372]">
              Stock Retail Value
            </div>
            <div className="font-heading font-extrabold text-xl text-[#14213D] mt-1 tabular-nums">
              {formatInr(summary.totalRetailValue)}
            </div>
            <div className="text-xs text-[#5B6372] mt-1">At current selling price</div>
          </div>

          <div className="bg-white rounded-[12px] border border-[#E5E1D8] border-l-4 border-l-[#137A46] p-4 shadow-2xs col-span-2 lg:col-span-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#5B6372]">
              Stock Cost Value
            </div>
            <div className="font-heading font-extrabold text-xl text-[#137A46] mt-1 tabular-nums">
              {formatInr(summary.totalCostValue)}
            </div>
            <div className="text-xs text-[#5B6372] mt-1">
              {summary.missingCostCount > 0
                ? `${summary.missingCostCount} missing cost`
                : 'All costs configured'}
            </div>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between shadow-2xs">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5B6372]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name, SKU, or brand..."
            className="w-full h-10 pl-9 pr-3 rounded-[9px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm focus:bg-white focus:border-[#2456E6] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SelectInput
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="!w-auto min-w-[160px]"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </SelectInput>

          <div className="inline-flex rounded-[9px] border border-[#E5E1D8] bg-[#FAF8F5] p-0.5">
            {(
              [
                { key: 'all', label: 'All' },
                { key: 'in', label: 'In Stock' },
                { key: 'low', label: 'Low' },
                { key: 'out', label: 'Out' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`px-3 py-1.5 rounded-[7px] text-xs font-semibold cursor-pointer transition-colors ${
                  filter === tab.key
                    ? 'bg-[#14213D] text-white'
                    : 'text-[#5B6372] hover:text-[#14213D]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Stock Table */}
      <div className="bg-white rounded-[12px] border border-[#E5E1D8] overflow-hidden shadow-2xs">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#5B6372]">Loading stock inventory...</div>
        ) : items.length === 0 ? (
          <EmptyState
            title="No matching stock items"
            description="Adjust your search or stock filter to see products."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#FAF8F5] border-b border-[#E5E1D8] text-left text-[11px] font-bold uppercase tracking-wider text-[#5B6372]">
                <tr>
                  <th className="py-3 px-4">Product &amp; SKU</th>
                  <th className="py-3 px-3">Selling Price</th>
                  <th className="py-3 px-3">Cost Price (₹)</th>
                  <th className="py-3 px-3">Stock Qty</th>
                  <th className="py-3 px-3">Low Alert</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE3]">
                {items.map((item) => {
                  const d = drafts[item.id];
                  const hasVariants = item.variants.length > 0;
                  const sellPrice = item.salePrice ?? item.basePrice;
                  const costNum = d?.costPrice.trim() ? Number(d.costPrice) : null;
                  const unitMargin =
                    costNum !== null && !Number.isNaN(costNum) ? sellPrice - costNum : null;

                  return (
                    <React.Fragment key={item.id}>
                      <tr className="hover:bg-[#FAF8F5]/60">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            {item.imageUrl ? (
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                className="w-10 h-10 rounded-lg object-cover border border-[#E5E1D8] shrink-0"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-[#F3EFE8] flex items-center justify-center text-xs font-bold text-[#14213D]/50 shrink-0">
                                {item.name.charAt(0)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="font-semibold text-[#14213D] truncate max-w-[240px]">
                                {item.name}
                              </div>
                              <div className="text-xs text-[#5B6372]">
                                {item.sku} • {item.category.name}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-3 tabular-nums">
                          <div className="font-bold text-[#14213D]">{formatInr(sellPrice)}</div>
                          {unitMargin !== null && (
                            <div
                              className={`text-[11px] font-semibold ${
                                unitMargin >= 0 ? 'text-[#137A46]' : 'text-[#C62828]'
                              }`}
                            >
                              {unitMargin >= 0 ? '+' : ''}
                              {formatInr(unitMargin)} / unit
                            </div>
                          )}
                        </td>

                        <td className="py-3 px-3">
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            placeholder="Set cost"
                            value={d?.costPrice ?? ''}
                            onChange={(e) => updateDraft(item.id, { costPrice: e.target.value })}
                            className="w-24 h-9 px-2.5 rounded-lg border border-[#E5E1D8] bg-white text-sm tabular-nums focus:border-[#2456E6] focus:outline-none"
                          />
                        </td>

                        <td className="py-3 px-3">
                          {hasVariants ? (
                            <span className="text-xs font-semibold text-[#5B6372] tabular-nums">
                              {item.effectiveStock} across {item.variants.length} variants
                            </span>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraft(item.id, {
                                    stockQty: Math.max(0, (d?.stockQty ?? 0) - 1),
                                  })
                                }
                                className="w-8 h-8 rounded-lg border border-[#E5E1D8] bg-white hover:bg-[#FAF8F5] flex items-center justify-center cursor-pointer"
                                aria-label="Decrease stock"
                              >
                                <Minus size={13} />
                              </button>
                              <input
                                type="number"
                                min={0}
                                value={d?.stockQty ?? 0}
                                onChange={(e) =>
                                  updateDraft(item.id, {
                                    stockQty: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="w-16 h-8 px-2 text-center rounded-lg border border-[#E5E1D8] bg-white text-sm font-bold tabular-nums focus:border-[#2456E6] focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraft(item.id, { stockQty: (d?.stockQty ?? 0) + 1 })
                                }
                                className="w-8 h-8 rounded-lg border border-[#E5E1D8] bg-white hover:bg-[#FAF8F5] flex items-center justify-center cursor-pointer"
                                aria-label="Increase stock"
                              >
                                <Plus size={13} />
                              </button>
                            </div>
                          )}
                        </td>

                        <td className="py-3 px-3">
                          <input
                            type="number"
                            min={0}
                            value={d?.lowStockThreshold ?? 5}
                            onChange={(e) =>
                              updateDraft(item.id, {
                                lowStockThreshold: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-16 h-8 px-2 text-center rounded-lg border border-[#E5E1D8] bg-white text-xs tabular-nums focus:border-[#2456E6] focus:outline-none"
                          />
                        </td>

                        <td className="py-3 px-3">
                          {item.stockStatus === 'out' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#C62828]/10 text-[#C62828]">
                              <PackageX size={11} /> Out of Stock
                            </span>
                          ) : item.stockStatus === 'low' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F59E0B]/15 text-[#B45309]">
                              <AlertTriangle size={11} /> Low ({item.effectiveStock})
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#137A46]/10 text-[#137A46]">
                              In Stock ({item.effectiveStock})
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              variant="primary"
                              className="!min-h-[34px] !py-1.5 !px-3 !text-xs"
                              disabled={savingId === item.id}
                              onClick={() => saveRow(item)}
                            >
                              <Check size={13} />
                              {savingId === item.id ? 'Saving...' : 'Save'}
                            </Button>
                            <button
                              type="button"
                              onClick={() => navigateAdmin(`/admin/products/${item.id}`)}
                              title="Edit full product"
                              className="p-2 rounded-lg border border-[#E5E1D8] text-[#5B6372] hover:text-[#14213D] hover:bg-[#FAF8F5] cursor-pointer"
                            >
                              <Edit3 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Variant sub-rows if any */}
                      {hasVariants &&
                        item.variants.map((v) => {
                          const vd = d?.variants?.[v.id];
                          const vSell = v.salePrice ?? v.price;
                          return (
                            <tr key={v.id} className="bg-[#FAF8F5]/40 text-xs">
                              <td className="py-2 pl-16 pr-4 text-[#5B6372]">
                                <span className="font-semibold text-[#14213D]">{v.title}</span>{' '}
                                <span className="text-[11px]">({v.sku})</span>
                              </td>
                              <td className="py-2 px-3 tabular-nums font-medium text-[#14213D]">
                                {formatInr(vSell)}
                              </td>
                              <td className="py-2 px-3">
                                <input
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  placeholder="Variant cost"
                                  value={vd?.costPrice ?? ''}
                                  onChange={(e) =>
                                    updateVariantDraft(item.id, v.id, { costPrice: e.target.value })
                                  }
                                  className="w-24 h-8 px-2 rounded-lg border border-[#E5E1D8] bg-white text-xs tabular-nums focus:border-[#2456E6] focus:outline-none"
                                />
                              </td>
                              <td className="py-2 px-3">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateVariantDraft(item.id, v.id, {
                                        stockQty: Math.max(0, (vd?.stockQty ?? 0) - 1),
                                      })
                                    }
                                    className="w-7 h-7 rounded-md border border-[#E5E1D8] bg-white hover:bg-[#FAF8F5] flex items-center justify-center cursor-pointer"
                                  >
                                    <Minus size={12} />
                                  </button>
                                  <input
                                    type="number"
                                    min={0}
                                    value={vd?.stockQty ?? 0}
                                    onChange={(e) =>
                                      updateVariantDraft(item.id, v.id, {
                                        stockQty: Math.max(0, Number(e.target.value) || 0),
                                      })
                                    }
                                    className="w-14 h-7 px-1.5 text-center rounded-md border border-[#E5E1D8] bg-white text-xs font-bold tabular-nums"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateVariantDraft(item.id, v.id, {
                                        stockQty: (vd?.stockQty ?? 0) + 1,
                                      })
                                    }
                                    className="w-7 h-7 rounded-md border border-[#E5E1D8] bg-white hover:bg-[#FAF8F5] flex items-center justify-center cursor-pointer"
                                  >
                                    <Plus size={12} />
                                  </button>
                                </div>
                              </td>
                              <td className="py-2 px-3 text-[#5B6372]">—</td>
                              <td className="py-2 px-3">
                                {v.stockQty <= 0 ? (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#C62828]/10 text-[#C62828]">
                                    Out
                                  </span>
                                ) : v.stockQty <= item.lowStockThreshold ? (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#F59E0B]/15 text-[#B45309]">
                                    Low
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#137A46]/10 text-[#137A46]">
                                    OK
                                  </span>
                                )}
                              </td>
                              <td className="py-2 px-4 text-right text-[11px] text-[#5B6372]">
                                Save via parent row
                              </td>
                            </tr>
                          );
                        })}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
