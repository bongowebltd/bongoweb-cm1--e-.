import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit3, Plus, Save, X } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ImageUploadButton } from '../../components/admin/ImageUploadButton';
import { apiFetch } from '../../lib/api';
import type { Category } from '../../types';

export function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => apiFetch<Category[]>('/api/admin/categories'),
  });

  const [editing, setEditing] = useState<Partial<Category> | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openNew = () => {
    setError(null);
    setEditing({
      nameBn: '',
      nameEn: '',
      slug: '',
      description: '',
      imageUrl: '/src/assets/images/cat_offers_banner_1795280858921.jpg',
      sortOrder: categories.length + 1,
      isActive: true,
      isArchived: false,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setError(null);
    setSaving(true);
    try {
      if (editing.id) {
        await apiFetch(`/api/admin/categories/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(editing),
        });
      } else {
        await apiFetch('/api/admin/categories', {
          method: 'POST',
          body: JSON.stringify(editing),
        });
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-categories'] }),
        queryClient.invalidateQueries({ queryKey: ['storefront'] }),
      ]);
      setEditing(null);
    } catch (err: any) {
      setError(err.message || 'সেভ করতে সমস্যা হয়েছে');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#181818]">Categories</h1>
            <p className="text-sm text-slate-500">
              Recommended image size: 800 × 800 pixels
            </p>
          </div>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#173568] hover:bg-[#10264D] text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Add Category
          </button>
        </div>

        {editing && (
          <form
            onSubmit={handleSave}
            className="p-5 sm:p-6 rounded-2xl bg-white border border-[#173568]/30 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="font-bold text-[#173568]">
                {editing.id ? 'Edit Category' : 'New Category'}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 text-xs text-red-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Bengali Name *
                </label>
                <input
                  type="text"
                  required
                  value={editing.nameBn || ''}
                  onChange={(e) =>
                    setEditing({ ...editing, nameBn: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  English Name *
                </label>
                <input
                  type="text"
                  required
                  value={editing.nameEn || ''}
                  onChange={(e) =>
                    setEditing({ ...editing, nameEn: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  URL Slug *
                </label>
                <input
                  type="text"
                  required
                  value={editing.slug || ''}
                  onChange={(e) =>
                    setEditing({ ...editing, slug: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Sort Order
                </label>
                <input
                  type="number"
                  value={editing.sortOrder ?? 0}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      sortOrder: Number(e.target.value),
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Description
              </label>
              <input
                type="text"
                value={editing.description || ''}
                onChange={(e) =>
                  setEditing({ ...editing, description: e.target.value })
                }
                className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {editing.imageUrl && (
                <img
                  src={editing.imageUrl}
                  alt="Preview"
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-xl object-cover border border-slate-200"
                />
              )}
              <ImageUploadButton
                folder="categories"
                label="Upload Category Image (800×800)"
                onUploaded={(url) => setEditing({ ...editing, imageUrl: url })}
              />

              <label className="flex items-center gap-2 text-sm ml-auto">
                <input
                  type="checkbox"
                  checked={editing.isActive ?? true}
                  onChange={(e) =>
                    setEditing({ ...editing, isActive: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#173568]"
                />
                Active
              </label>

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={editing.isArchived ?? false}
                  onChange={(e) =>
                    setEditing({ ...editing, isArchived: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#173568]"
                />
                Archived
              </label>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#173568] text-white text-sm font-bold"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Category'}
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoading
            ? null
            : categories.map((cat) => (
                <div
                  key={cat.id}
                  className="p-4 rounded-2xl bg-white border border-slate-200 flex items-center gap-4"
                >
                  <img
                    src={cat.imageUrl}
                    alt={cat.nameBn}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-xl object-cover bg-[#EFF3FA] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-[#181818] truncate">
                      {cat.nameBn}
                    </p>
                    <p className="text-xs text-slate-500">
                      /{cat.slug} · Order #{cat.sortOrder}
                    </p>
                    <p className="text-[11px] font-semibold mt-1">
                      {cat.isArchived ? (
                        <span className="text-red-600">Archived</span>
                      ) : cat.isActive ? (
                        <span className="text-emerald-700">Active</span>
                      ) : (
                        <span className="text-slate-400">Disabled</span>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditing(cat)}
                    className="p-2 rounded-xl bg-[#EFF3FA] text-[#173568] hover:bg-[#DDE7F8]"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                </div>
              ))}
        </div>
      </div>
    </AdminLayout>
  );
}
