import React, { useCallback, useEffect, useState } from 'react';
import { Copy, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { adminApi, ApiError } from '../../lib/api';
import { formatInr } from '../../components/ui/DesignPrimitives';
import { navigateAdmin } from '../adminRouter';
import {
  ConfirmDialog,
  EmptyState,
  PageHeader,
  Pagination,
  SelectInput,
  TextInput,
  Toggle,
  useAdminToast,
} from '../components/AdminUI';

interface AdminProductRow {
  id: string;
  name: string;
  sku: string;
  basePrice: number;
  salePrice: number | null;
  effectiveStock: number;
  lowStockThreshold: number;
  variantCount: number;
  thumbnail: string | null;
  isActive: boolean;
  isFeatured: boolean;
  freeDelivery: boolean;
  codAvailable: boolean;
  category: { id: string; name: string };
}

interface AdminCategoryOption {
  id: string;
  name: string;
}

export const AdminProductsPage: React.FC<{ initialLowStock?: boolean }> = ({ initialLowStock = false }) => {
  const { toast } = useAdminToast();
  const [items, setItems] = useState<AdminProductRow[]>([]);
  const [categories, setCategories] = useState<AdminCategoryOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [lowStockOnly, setLowStockOnly] = useState(initialLowStock);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmArchive, setConfirmArchive] = useState<AdminProductRow | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedQ(q);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(id);
  }, [q]);

  useEffect(() => {
    adminApi
      .get<{ categories: AdminCategoryOption[] }>('/admin/categories')
      .then((res) => setCategories(res.categories))
      .catch(() => {});
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
        status: statusFilter,
        ...(categoryFilter !== 'all' ? { category: categoryFilter } : {}),
        ...(debouncedQ ? { q: debouncedQ } : {}),
        ...(lowStockOnly ? { lowStock: '1' } : {}),
      });
      const res = await adminApi.get<{
        items: AdminProductRow[];
        totalPages: number;
      }>(`/admin/products?${params.toString()}`);
      setItems(res.items);
      setTotalPages(res.totalPages);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Failed to load products', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, categoryFilter, debouncedQ, lowStockOnly]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const quickToggle = async (
    row: AdminProductRow,
    field: 'isActive' | 'isFeatured' | 'freeDelivery' | 'codAvailable',
    val: boolean
  ) => {
    const prev = row[field];
    setItems((curr) => curr.map((p) => (p.id === row.id ? { ...p, [field]: val } : p)));
    try {
      await adminApi.patch(`/admin/products/${row.id}/quick`, { [field]: val });
      toast('Saved change');
    } catch (err) {
      setItems((curr) => curr.map((p) => (p.id === row.id ? { ...p, [field]: prev } : p)));
      toast(err instanceof ApiError ? err.message : 'Could not update product', 'error');
    }
  };

  const handleBulk = async (action: string) => {
    if (selectedIds.length === 0) return;
    try {
      const res = await adminApi.post<{ updatedCount: number }>('/admin/products/bulk', {
        ids: selectedIds,
        action,
      });
      toast(`Updated ${res.updatedCount} product(s)`);
      setSelectedIds([]);
      fetchProducts();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Bulk action failed', 'error');
    }
  };

  const handleDuplicate = async (row: AdminProductRow) => {
    try {
      await adminApi.post(`/admin/products/${row.id}/duplicate`);
      toast('Duplicated as Draft');
      fetchProducts();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Duplicate failed', 'error');
    }
  };

  const handleDeleteOrArchive = async () => {
    if (!confirmArchive) return;
    try {
      const res = await adminApi.delete<{ archived: boolean; deleted: boolean }>(
        `/admin/products/${confirmArchive.id}`
      );
      toast(res.archived ? 'Product archived (kept for existing orders)' : 'Product deleted');
      setConfirmArchive(null);
      fetchProducts();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not remove product', 'error');
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Products"
        subtitle="Toggle free delivery, Cash on Delivery, stock, and visibility in one click."
        actions={
          <button
            type="button"
            onClick={() => navigateAdmin('/admin/products/new')}
            className="min-h-[44px] px-4 rounded-[10px] bg-[#F59E0B] hover:bg-[#D98806] text-[#14213D] font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus size={18} /> Add Product
          </button>
        }
      />

      {/* Search & Filters */}
      <div className="bg-white rounded-[12px] border border-[#E5E1D8] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5B6372]" />
          <TextInput
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, SKU, brand..."
            className="pl-10"
          />
        </div>
        <SelectInput
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </SelectInput>
        <SelectInput
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">Active &amp; Drafts</option>
          <option value="active">Active Only</option>
          <option value="draft">Drafts Only</option>
          <option value="archived">Archived</option>
        </SelectInput>
        <label className="flex items-center gap-2.5 px-3 min-h-[44px] rounded-[10px] border border-[#E5E1D8] bg-[#FAF8F5] text-sm font-semibold text-[#14213D] cursor-pointer">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => {
              setLowStockOnly(e.target.checked);
              setPage(1);
            }}
            className="w-4 h-4 accent-[#C62828]"
          />
          Low Stock Only
        </label>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="bg-[#14213D] text-white rounded-[12px] p-3.5 flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-bold">{selectedIds.length} selected</span>
          <div className="flex flex-wrap gap-2">
            {[
              ['activate', 'Activate'],
              ['deactivate', 'Set Draft'],
              ['freeDeliveryOn', 'Free Delivery ON'],
              ['freeDeliveryOff', 'Free Delivery OFF'],
              ['feature', 'Feature'],
              ['archive', 'Archive'],
            ].map(([act, label]) => (
              <button
                key={act}
                type="button"
                onClick={() => handleBulk(act)}
                className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold cursor-pointer"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-20 rounded-[12px] bg-[#E5E1D8]/60" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title="No products match"
          description="Try clearing filters or add your first product to start selling."
          actionLabel="+ Add Product"
          onAction={() => navigateAdmin('/admin/products/new')}
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-white rounded-[12px] border border-[#E5E1D8] overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF8F5] border-b border-[#E5E1D8] text-xs uppercase text-[#5B6372]">
                <tr>
                  <th className="p-3.5 w-10">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === items.length && items.length > 0}
                      onChange={(e) =>
                        setSelectedIds(e.target.checked ? items.map((i) => i.id) : [])
                      }
                      className="w-4 h-4 accent-[#2456E6]"
                      aria-label="Select all products"
                    />
                  </th>
                  <th className="p-3.5">Product</th>
                  <th className="p-3.5">Price</th>
                  <th className="p-3.5">Stock</th>
                  <th className="p-3.5">Active</th>
                  <th className="p-3.5">Free Del.</th>
                  <th className="p-3.5">COD</th>
                  <th className="p-3.5">Featured</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E1D8]">
                {items.map((row) => {
                  const low = row.effectiveStock <= row.lowStockThreshold;
                  return (
                    <tr key={row.id} className="hover:bg-[#FAF8F5]/60">
                      <td className="p-3.5">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(row.id)}
                          onChange={() => toggleSelect(row.id)}
                          className="w-4 h-4 accent-[#2456E6]"
                          aria-label={`Select ${row.name}`}
                        />
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-lg bg-[#F3EFE8] overflow-hidden shrink-0 border border-[#E5E1D8]">
                            {row.thumbnail && (
                              <img src={row.thumbnail} alt={row.name} className="w-full h-full object-cover" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => navigateAdmin(`/admin/products/${row.id}`)}
                              className="font-heading font-bold text-[#14213D] hover:text-[#2456E6] text-left line-clamp-1 cursor-pointer"
                            >
                              {row.name}
                            </button>
                            <div className="text-xs text-[#5B6372]">
                              {row.sku} • {row.category?.name}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-3.5 tabular-nums">
                        <div className="font-bold text-[#14213D]">
                          {formatInr(row.salePrice ?? row.basePrice)}
                        </div>
                        {row.salePrice && row.basePrice > row.salePrice && (
                          <div className="text-xs text-[#5B6372] line-through">
                            {formatInr(row.basePrice)}
                          </div>
                        )}
                      </td>
                      <td className="p-3.5 tabular-nums">
                        <span className={`font-bold ${low ? 'text-[#C62828]' : 'text-[#137A46]'}`}>
                          {row.effectiveStock}
                        </span>
                        {row.variantCount > 0 && (
                          <span className="block text-[11px] text-[#5B6372]">
                            {row.variantCount} variants
                          </span>
                        )}
                      </td>
                      <td className="p-3.5">
                        <Toggle
                          checked={row.isActive}
                          onChange={(v) => quickToggle(row, 'isActive', v)}
                        />
                      </td>
                      <td className="p-3.5">
                        <Toggle
                          checked={row.freeDelivery}
                          onChange={(v) => quickToggle(row, 'freeDelivery', v)}
                        />
                      </td>
                      <td className="p-3.5">
                        <Toggle
                          checked={row.codAvailable}
                          onChange={(v) => quickToggle(row, 'codAvailable', v)}
                        />
                      </td>
                      <td className="p-3.5">
                        <Toggle
                          checked={row.isFeatured}
                          onChange={(v) => quickToggle(row, 'isFeatured', v)}
                        />
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => navigateAdmin(`/admin/products/${row.id}`)}
                            className="p-2 rounded-lg hover:bg-[#FAF8F5] text-[#2456E6] cursor-pointer"
                            title="Edit"
                          >
                            <Edit3 size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicate(row)}
                            className="p-2 rounded-lg hover:bg-[#FAF8F5] text-[#14213D] cursor-pointer"
                            title="Duplicate"
                          >
                            <Copy size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmArchive(row)}
                            className="p-2 rounded-lg hover:bg-[#C62828]/10 text-[#C62828] cursor-pointer"
                            title="Delete / Archive"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards (zero horizontal overflow at 320px) */}
          <div className="md:hidden space-y-3">
            {items.map((row) => (
              <div key={row.id} className="bg-white rounded-[12px] border border-[#E5E1D8] p-4 space-y-3">
                <div className="flex gap-3">
                  <div className="w-16 h-16 rounded-lg bg-[#F3EFE8] overflow-hidden shrink-0 border border-[#E5E1D8]">
                    {row.thumbnail && (
                      <img src={row.thumbnail} alt={row.name} className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => navigateAdmin(`/admin/products/${row.id}`)}
                      className="font-heading font-bold text-sm text-[#14213D] text-left line-clamp-2"
                    >
                      {row.name}
                    </button>
                    <div className="text-xs text-[#5B6372] mt-0.5">{row.sku}</div>
                    <div className="flex items-center gap-2 mt-1 text-xs">
                      <strong className="text-sm text-[#14213D] tabular-nums">
                        {formatInr(row.salePrice ?? row.basePrice)}
                      </strong>
                      <span
                        className={`font-bold tabular-nums ${
                          row.effectiveStock <= row.lowStockThreshold ? 'text-[#C62828]' : 'text-[#137A46]'
                        }`}
                      >
                        Stock: {row.effectiveStock}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#E5E1D8]">
                  <Toggle label="Active" checked={row.isActive} onChange={(v) => quickToggle(row, 'isActive', v)} />
                  <Toggle
                    label="Free Del."
                    checked={row.freeDelivery}
                    onChange={(v) => quickToggle(row, 'freeDelivery', v)}
                  />
                  <Toggle
                    label="COD"
                    checked={row.codAvailable}
                    onChange={(v) => quickToggle(row, 'codAvailable', v)}
                  />
                  <Toggle
                    label="Featured"
                    checked={row.isFeatured}
                    onChange={(v) => quickToggle(row, 'isFeatured', v)}
                  />
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => navigateAdmin(`/admin/products/${row.id}`)}
                    className="flex-1 min-h-[42px] rounded-[10px] bg-[#14213D] text-white text-xs font-bold"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(row)}
                    className="min-h-[42px] px-3 rounded-[10px] border border-[#E5E1D8] text-xs font-semibold"
                  >
                    Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmArchive(row)}
                    className="min-h-[42px] px-3 rounded-[10px] border border-[#C62828]/30 text-[#C62828] text-xs font-semibold"
                  >
                    Archive
                  </button>
                </div>
              </div>
            ))}
          </div>

          <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        </>
      )}

      <ConfirmDialog
        open={Boolean(confirmArchive)}
        title="Remove or Archive Product?"
        message={`If "${confirmArchive?.name}" has existing orders, it will be safely archived so order history stays intact. Otherwise it will be deleted permanently.`}
        confirmLabel="Confirm"
        danger
        onConfirm={handleDeleteOrArchive}
        onCancel={() => setConfirmArchive(null)}
      />
    </div>
  );
};
