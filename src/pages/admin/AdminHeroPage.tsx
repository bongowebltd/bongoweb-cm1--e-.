import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit3, Plus, Save, Trash2, X } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ImageUploadButton } from '../../components/admin/ImageUploadButton';
import { apiFetch } from '../../lib/api';
import type { HeroSlide } from '../../types';

export function AdminHeroPage() {
  const queryClient = useQueryClient();
  const { data: slides = [] } = useQuery({
    queryKey: ['admin-hero'],
    queryFn: () => apiFetch<HeroSlide[]>('/api/admin/hero'),
  });

  const [editing, setEditing] = useState<Partial<HeroSlide> | null>(null);
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing({
      subtitle: 'আধুনিক পুরুষদের',
      title: 'স্টাইলিশ কালেকশন',
      description: 'পাঞ্জাবি, শার্ট, টি-শার্ট, পোলো ও আরো অনেক কিছু',
      badgeText: 'নতুন কালেকশন',
      ctaText: 'এখনই কিনুন',
      ctaLink: '/products',
      desktopImageUrl: '/src/assets/images/hero_panjabi_navy_1795280859533.jpg',
      mobileImageUrl: '/src/assets/images/hero_panjabi_navy_1795280859533.jpg',
      focalPointX: 75,
      focalPointY: 25,
      sortOrder: slides.length + 1,
      isActive: true,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      if (editing.id) {
        await apiFetch(`/api/admin/hero/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(editing),
        });
      } else {
        await apiFetch('/api/admin/hero', {
          method: 'POST',
          body: JSON.stringify(editing),
        });
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-hero'] }),
        queryClient.invalidateQueries({ queryKey: ['storefront'] }),
      ]);
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    await apiFetch(`/api/admin/hero/${id}`, { method: 'DELETE' });
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-hero'] }),
      queryClient.invalidateQueries({ queryKey: ['storefront'] }),
    ]);
  };

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#181818]">Hero Banners</h1>
            <p className="text-sm text-slate-500">
              Desktop: 1920 × 750 px · Mobile: 1200 × 650 px (Continuous gradient overlay)
            </p>
          </div>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#173568] text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Add Slide
          </button>
        </div>

        {editing && (
          <form
            onSubmit={handleSave}
            className="p-5 sm:p-6 rounded-2xl bg-white border border-[#173568]/30 space-y-5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="font-bold text-[#173568]">
                {editing.id ? 'Edit Hero Slide' : 'New Hero Slide'}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Live Continuous Gradient Preview */}
            <div className="relative h-56 rounded-2xl overflow-hidden bg-[#10264D]">
              <img
                src={editing.desktopImageUrl}
                alt="Preview"
                referrerPolicy="no-referrer"
                style={{
                  objectPosition: `${editing.focalPointX ?? 75}% ${editing.focalPointY ?? 25}%`,
                }}
                className="w-full h-full object-cover"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(16,38,77,0.95) 0%, rgba(23,53,104,0.88) 38%, rgba(23,53,104,0.35) 65%, rgba(23,53,104,0.05) 100%)',
                }}
              />
              <div className="relative z-10 h-full p-6 flex flex-col justify-center max-w-md text-white space-y-1.5">
                <span className="text-xs text-blue-200 font-semibold">
                  {editing.badgeText}
                </span>
                <p className="text-sm text-blue-100">{editing.subtitle}</p>
                <h3 className="text-2xl font-bold">{editing.title}</h3>
                <p className="text-xs text-blue-100/85">
                  {editing.description}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Promotional Label
                </label>
                <input
                  type="text"
                  value={editing.badgeText || ''}
                  onChange={(e) =>
                    setEditing({ ...editing, badgeText: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Small Heading *
                </label>
                <input
                  type="text"
                  required
                  value={editing.subtitle || ''}
                  onChange={(e) =>
                    setEditing({ ...editing, subtitle: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Main Heading *
                </label>
                <input
                  type="text"
                  required
                  value={editing.title || ''}
                  onChange={(e) =>
                    setEditing({ ...editing, title: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Description *
                </label>
                <input
                  type="text"
                  required
                  value={editing.description || ''}
                  onChange={(e) =>
                    setEditing({ ...editing, description: e.target.value })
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Button Text *
                </label>
                <input
                  type="text"
                  required
                  value={editing.ctaText || ''}
                  onChange={(e) =>
                    setEditing({ ...editing, ctaText: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Button Link *
                </label>
                <input
                  type="text"
                  required
                  value={editing.ctaLink || ''}
                  onChange={(e) =>
                    setEditing({ ...editing, ctaLink: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Focal Point X ({editing.focalPointX}%)
                </label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={editing.focalPointX ?? 75}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      focalPointX: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[#173568]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Focal Point Y ({editing.focalPointY}%)
                </label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={editing.focalPointY ?? 25}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      focalPointY: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[#173568]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-100">
              <ImageUploadButton
                folder="hero"
                variant="desktop"
                label="Upload Desktop (1920×750)"
                onUploaded={(url) =>
                  setEditing({ ...editing, desktopImageUrl: url })
                }
              />
              <ImageUploadButton
                folder="hero"
                variant="mobile"
                label="Upload Mobile (1200×650)"
                onUploaded={(url) =>
                  setEditing({ ...editing, mobileImageUrl: url })
                }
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

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#173568] text-white text-sm font-bold"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Slide'}
              </button>
            </div>
          </form>
        )}

        <div className="space-y-3">
          {slides.map((s) => (
            <div
              key={s.id}
              className="p-4 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center gap-4"
            >
              <img
                src={s.desktopImageUrl}
                alt={s.title}
                referrerPolicy="no-referrer"
                className="w-full sm:w-44 h-24 rounded-xl object-cover shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-[#173568]">
                  #{s.sortOrder} · {s.badgeText} ·{' '}
                  {s.isActive ? 'Active' : 'Disabled'}
                </p>
                <h3 className="font-bold text-base text-[#181818]">
                  {s.subtitle} — {s.title}
                </h3>
                <p className="text-xs text-slate-500 truncate">
                  {s.description}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditing(s)}
                  className="p-2 rounded-xl bg-[#EFF3FA] text-[#173568]"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(s.id)}
                  className="p-2 rounded-xl text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}
