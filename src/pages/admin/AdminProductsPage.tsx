import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, Edit3, Plus, Search, Star, Tag } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { apiFetch, formatBdt } from '../../lib/api';
import type { Product } from '../../types';

export function AdminProductsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['admin-products'],
    queryFn: () => apiFetch<Product[]>('/api/admin/products'),
  });

  const quickUpdate = async (id: number, patch: Record<string, unknown>) => {
    await apiFetch(`/api/admin/products/${id}/quick`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    queryClient.invalidateQueries({ queryKey: ['storefront'] });
  };

  const filtered = products.filter((p) => {
    if (!showArchived && p.isArchived) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        p.nameBn.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#181818]">Products</h1>
            <p className="text-sm text-slate-500">
              পণ্য যোগ, এডিট, সাইজ-কালার ভ্যারিয়েন্ট ও স্টক পরিচালনা করুন
            </p>
          </div>
          <Link
            to="/bw-admin/products/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#173568] hover:bg-[#10264D] text-white text-sm font-semibold shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Product
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Bengali/English name or SKU..."
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#173568]"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="w-4 h-4 accent-[#173568]"
            />
            Show Archived
          </label>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          {isLoading ? (
            <div className="p-8 text-center text-sm text-slate-500">
              লোড হচ্ছে...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F5F6F8] text-xs text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Stock</th>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Flags</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.primaryImage}
                            alt={p.nameBn}
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 rounded-xl object-cover bg-slate-100 shrink-0"
                          />
                          <div>
                            <p className="font-semibold text-[#181818]">
                              {p.nameBn}
                            </p>
                            <p className="text-xs text-slate-500">
                              {p.nameEn} · {p.sku}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {p.category?.nameBn || '-'}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        <span className="font-bold text-[#173568]">
                          {formatBdt(p.priceBdt)}
                        </span>
                        {p.originalPriceBdt && (
                          <span className="block text-xs text-slate-400 line-through">
                            {formatBdt(p.originalPriceBdt)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 tabular-nums font-semibold">
                        <span
                          className={
                            p.totalStock <= 5
                              ? 'text-red-600'
                              : 'text-emerald-700'
                          }
                        >
                          {p.totalStock} pcs
                        </span>
                        <span className="block text-[11px] text-slate-400">
                          {p.variants.length} variants
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          defaultValue={p.sortOrder}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (val !== p.sortOrder) {
                              quickUpdate(p.id, { sortOrder: val });
                            }
                          }}
                          className="w-16 h-8 px-2 rounded-lg border border-slate-200 text-xs tabular-nums"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              quickUpdate(p.id, { isActive: !p.isActive })
                            }
                            className={`px-2 py-1 rounded-md text-xs font-semibold ${
                              p.isActive
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {p.isActive ? 'Active' : 'Disabled'}
                          </button>
                          <button
                            type="button"
                            title="Featured"
                            onClick={() =>
                              quickUpdate(p.id, { isFeatured: !p.isFeatured })
                            }
                            className={`p-1.5 rounded-md ${
                              p.isFeatured
                                ? 'bg-[#EFF3FA] text-[#173568]'
                                : 'text-slate-300 hover:text-slate-500'
                            }`}
                          >
                            <Star className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            title="Offer Collection"
                            onClick={() =>
                              quickUpdate(p.id, { isOffer: !p.isOffer })
                            }
                            className={`p-1.5 rounded-md ${
                              p.isOffer
                                ? 'bg-amber-50 text-amber-700'
                                : 'text-slate-300 hover:text-slate-500'
                            }`}
                          >
                            <Tag className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/bw-admin/products/${p.id}/edit`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EFF3FA] text-[#173568] text-xs font-semibold hover:bg-[#DFEAFA]"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              quickUpdate(p.id, { isArchived: !p.isArchived })
                            }
                            title={p.isArchived ? 'Restore' : 'Archive'}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                          >
                            <Archive className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
