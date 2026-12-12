import React, { useEffect, useState } from 'react';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import { adminApi, ApiError } from '../../lib/api';
import {
  ConfirmDialog,
  EmptyState,
  Field,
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

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  aspectRatio: '1:1' | '4:5';
  sortOrder: number;
  isActive: boolean;
  productCount: number;
}

export const AdminCategoriesPage: React.FC = () => {
  const { toast } = useAdminToast();
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmDel, setConfirmDel] = useState<CategoryRow | null>(null);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [aspectRatio, setAspectRatio] = useState<'1:1' | '4:5'>('4:5');
  const [sortOrder, setSortOrder] = useState('0');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminApi.get<{ categories: CategoryRow[] }>('/admin/categories');
      setCategories(res.categories);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Failed to load categories', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openModal = (cat?: CategoryRow) => {
    setEditing(cat ?? null);
    setName(cat?.name ?? '');
    setSlug(cat?.slug ?? '');
    setDescription(cat?.description ?? '');
    setImageUrl(cat?.imageUrl ?? '');
    setAspectRatio(cat?.aspectRatio === '1:1' ? '1:1' : '4:5');
    setSortOrder(String(cat?.sortOrder ?? categories.length + 1));
    setIsActive(cat?.isActive ?? true);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return toast('Category name is required', 'error');
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim() || undefined,
        description: description.trim() || null,
        imageUrl: imageUrl.trim() || null,
        aspectRatio,
        sortOrder: Number(sortOrder) || 0,
        isActive,
      };
      if (editing) {
        await adminApi.put(`/admin/categories/${editing.id}`, payload);
        toast('Category updated');
      } else {
        await adminApi.post('/admin/categories', payload);
        toast('Category created');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not save category', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDel) return;
    try {
      await adminApi.delete(`/admin/categories/${confirmDel.id}`);
      toast('Category deleted');
      setConfirmDel(null);
      load();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Delete blocked', 'error');
      setConfirmDel(null);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Categories"
        subtitle="Organise your products into clear storefront departments."
        actions={
          <button
            type="button"
            onClick={() => openModal()}
            className="min-h-[44px] px-4 rounded-[10px] bg-[#F59E0B] hover:bg-[#D98806] text-[#14213D] font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus size={18} /> Add Category
          </button>
        }
      />

      {loading ? (
        <div className="h-60 rounded-[12px] bg-[#E5E1D8]/50 animate-pulse" />
      ) : categories.length === 0 ? (
        <EmptyState
          title="No categories yet"
          description="Create your first product category to organise items."
          actionLabel="+ Add Category"
          onAction={() => openModal()}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="bg-white rounded-[12px] border border-[#E5E1D8] p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <div className="w-16 h-16 rounded-[10px] bg-[#F3EFE8] overflow-hidden shrink-0 border border-[#E5E1D8]">
                  {cat.imageUrl && (
                    <img src={cat.imageUrl} alt={cat.name} className="w-full h-full object-cover" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-heading font-bold text-base text-[#14213D] truncate">{cat.name}</h3>
                    <StatusBadge status={cat.isActive ? 'ACTIVE' : 'DRAFT'} />
                  </div>
                  <div className="text-xs text-[#5B6372] mt-0.5">
                    /{cat.slug} • {cat.productCount} product(s) • {cat.aspectRatio}
                  </div>
                  {cat.description && (
                    <p className="text-xs text-[#5B6372] mt-1 line-clamp-2">{cat.description}</p>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E5E1D8]">
                <button
                  type="button"
                  onClick={() => openModal(cat)}
                  className="px-3 py-1.5 rounded-lg border border-[#E5E1D8] text-xs font-semibold text-[#14213D] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 size={13} /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDel(cat)}
                  className="px-3 py-1.5 rounded-lg border border-[#C62828]/30 text-xs font-semibold text-[#C62828] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 size={13} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-[#14213D]/55" onClick={() => setModalOpen(false)} />
          <form
            onSubmit={handleSave}
            className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-[12px] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-heading font-bold text-lg text-[#14213D]">
                {editing ? 'Edit Category' : 'Add Category'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5">
                <X size={18} />
              </button>
            </div>

            <Field label="Category Name" required>
              <TextInput value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Slug" helper="Auto-generated if empty">
                <TextInput value={slug} onChange={(e) => setSlug(e.target.value)} />
              </Field>
              <Field label="Sort Order">
                <NumberInput value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
              </Field>
            </div>
            <Field label="Image Aspect Ratio">
              <SelectInput
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value as '1:1' | '4:5')}
              >
                <option value="4:5">4:5 (Fashion, Home, Tall)</option>
                <option value="1:1">1:1 (Square — Electronics, Groceries)</option>
              </SelectInput>
            </Field>
            <Field label="Description">
              <TextArea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
            </Field>
            <Field label="Category Photo">
              <ImageUploader
                maxImages={1}
                images={imageUrl ? [{ url: imageUrl }] : []}
                onChange={(imgs) => setImageUrl(imgs[0]?.url || '')}
              />
            </Field>
            <Toggle label="Active (visible on storefront)" checked={isActive} onChange={setIsActive} />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[44px] px-4 rounded-[10px] border border-[#E5E1D8] text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] px-5 rounded-[10px] bg-[#F59E0B] text-[#14213D] font-bold text-sm cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Category'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDel)}
        title="Delete Category?"
        message={`Delete "${confirmDel?.name}"? Categories with assigned products cannot be deleted.`}
        confirmLabel="Delete"
        danger
        onConfirm={handleDelete}
        onCancel={() => setConfirmDel(null)}
      />
    </div>
  );
};
