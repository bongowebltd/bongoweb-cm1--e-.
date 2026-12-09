import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { RotateCcw, Save, Trash2 } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ImageUploadButton } from '../../components/admin/ImageUploadButton';
import { apiFetch } from '../../lib/api';

export function AdminBrandingPage() {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => apiFetch<{ settings: Record<string, any> }>('/api/admin/settings'),
  });

  const [brandName, setBrandName] = useState('MenStyle');
  const [taglineBn, setTaglineBn] = useState('পুরুষদের আধুনিক ও স্টাইলিশ পোশাক');
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [faviconUrl, setFaviconUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    const b = data?.settings?.branding;
    if (b) {
      setBrandName(b.brandName || 'MenStyle');
      setTaglineBn(b.taglineBn || 'পুরুষদের আধুনিক ও স্টাইলিশ পোশাক');
      setLogoUrl(b.logoUrl || null);
      setFaviconUrl(b.faviconUrl || null);
    }
  }, [data]);

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await apiFetch('/api/admin/settings/branding', {
        method: 'PUT',
        body: JSON.stringify({
          brandName,
          taglineBn,
          logoUrl,
          faviconUrl,
        }),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-settings'] }),
        queryClient.invalidateQueries({ queryKey: ['storefront'] }),
      ]);
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <form onSubmit={handleSave} className="max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#181818]">Branding</h1>
            <p className="text-sm text-slate-500">
              Recommended logo: 600 × 200 px (Transparent PNG or WebP)
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#173568] text-white text-sm font-bold"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Branding'}
          </button>
        </div>

        {savedNotice && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-700 font-medium">
            ব্র্যান্ডিং তথ্য সংরক্ষণ করা হয়েছে।
          </div>
        )}

        <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Brand Name
              </label>
              <input
                type="text"
                required
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Tagline (Bengali)
              </label>
              <input
                type="text"
                required
                value={taglineBn}
                onChange={(e) => setTaglineBn(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <label className="block text-xs font-semibold text-slate-600">
              Storefront Logo Preview
            </label>
            <div className="p-5 rounded-xl bg-[#F5F6F8] border border-slate-200 flex items-center justify-between gap-4">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={brandName}
                  referrerPolicy="no-referrer"
                  className="h-10 w-auto object-contain"
                />
              ) : (
                <div className="inline-flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-[#173568] text-white font-bold text-sm flex items-center justify-center">
                    M
                  </span>
                  <span className="font-bold text-xl text-[#173568]">
                    {brandName}
                  </span>
                  <span className="text-xs text-slate-400">(Default Logo)</span>
                </div>
              )}

              <div className="flex items-center gap-2">
                <ImageUploadButton
                  folder="logos"
                  label={logoUrl ? 'Replace Logo' : 'Upload Logo'}
                  onUploaded={(url) => setLogoUrl(url)}
                />
                {logoUrl && (
                  <button
                    type="button"
                    onClick={() => setLogoUrl(null)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restore Default
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <label className="block text-xs font-semibold text-slate-600">
              Favicon
            </label>
            <div className="flex items-center gap-4">
              {faviconUrl && (
                <img
                  src={faviconUrl}
                  alt="Favicon"
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-lg border border-slate-200 object-contain bg-white p-1"
                />
              )}
              <ImageUploadButton
                folder="logos"
                label="Upload Favicon"
                onUploaded={(url) => setFaviconUrl(url)}
              />
              {faviconUrl && (
                <button
                  type="button"
                  onClick={() => setFaviconUrl(null)}
                  className="p-2 rounded-xl text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </form>
    </AdminLayout>
  );
}
