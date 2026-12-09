import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Plus, Save, Trash2 } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ImageUploadButton } from '../../components/admin/ImageUploadButton';
import { apiFetch } from '../../lib/api';
import type { Category, Product } from '../../types';

interface VariantDraft {
  id?: number;
  size: string;
  colorName: string;
  colorHex: string;
  sku: string;
  priceOverrideBdt: number | null;
  isActive: boolean;
  stockQuantity: number;
  lowStockThreshold: number;
}

interface ImageDraft {
  imageUrl: string;
  altText: string;
  isPrimary: boolean;
}

export function AdminProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: categories = [] } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => apiFetch<Category[]>('/api/admin/categories'),
  });

  const { data: existingProduct } = useQuery({
    queryKey: ['admin-product', id],
    queryFn: () => apiFetch<Product>(`/api/admin/products/${id}`),
    enabled: isEdit,
  });

  const [categoryId, setCategoryId] = useState<number>(1);
  const [nameBn, setNameBn] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [slug, setSlug] = useState('');
  const [sku, setSku] = useState('');
  const [priceBdt, setPriceBdt] = useState(1250);
  const [originalPriceBdt, setOriginalPriceBdt] = useState<string>('');
  const [descriptionBn, setDescriptionBn] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [isFeatured, setIsFeatured] = useState(true);
  const [isOffer, setIsOffer] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [sortOrder, setSortOrder] = useState(0);

  const [images, setImages] = useState<ImageDraft[]>([]);
  const [variants, setVariants] = useState<VariantDraft[]>([
    {
      size: 'M',
      colorName: 'নেভি ব্লু',
      colorHex: '#173568',
      sku: 'MS-NEW-M-1',
      priceOverrideBdt: null,
      isActive: true,
      stockQuantity: 15,
      lowStockThreshold: 4,
    },
    {
      size: 'L',
      colorName: 'নেভি ব্লু',
      colorHex: '#173568',
      sku: 'MS-NEW-L-1',
      priceOverrideBdt: null,
      isActive: true,
      stockQuantity: 15,
      lowStockThreshold: 4,
    },
  ]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isEdit && categories.length > 0) {
      setCategoryId(categories[0].id);
    }
  }, [categories, isEdit]);

  useEffect(() => {
    if (!existingProduct) return;
    setCategoryId(existingProduct.categoryId);
    setNameBn(existingProduct.nameBn);
    setNameEn(existingProduct.nameEn);
    setSlug(existingProduct.slug);
    setSku(existingProduct.sku);
    setPriceBdt(existingProduct.priceBdt);
    setOriginalPriceBdt(
      existingProduct.originalPriceBdt
        ? String(existingProduct.originalPriceBdt)
        : ''
    );
    setDescriptionBn(existingProduct.descriptionBn);
    setDescriptionEn(existingProduct.descriptionEn || '');
    setIsFeatured(existingProduct.isFeatured);
    setIsOffer(existingProduct.isOffer);
    setIsActive(existingProduct.isActive);
    setSortOrder(existingProduct.sortOrder);
    setImages(
      existingProduct.images.map((im) => ({
        imageUrl: im.imageUrl,
        altText: im.altText,
        isPrimary: im.isPrimary,
      }))
    );
    setVariants(
      existingProduct.variants.map((v) => ({
        id: v.id,
        size: v.size,
        colorName: v.colorName,
        colorHex: v.colorHex,
        sku: v.sku,
        priceOverrideBdt: v.priceOverrideBdt,
        isActive: v.isActive,
        stockQuantity: v.stockQuantity ?? 0,
        lowStockThreshold: v.lowStockThreshold ?? 5,
      }))
    );
  }, [existingProduct]);

  const handleAutoSlug = (val: string) => {
    setNameEn(val);
    if (!isEdit) {
      setSlug(
        val
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
      );
    }
  };

  const addVariantRow = () => {
    setVariants((prev) => [
      ...prev,
      {
        size: 'XL',
        colorName: 'নেভি ব্লু',
        colorHex: '#173568',
        sku: `${sku || 'MS'}-${Date.now().toString().slice(-4)}`,
        priceOverrideBdt: null,
        isActive: true,
        stockQuantity: 10,
        lowStockThreshold: 4,
      },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (images.length === 0) {
      setError('কমপক্ষে একটি প্রোডাক্ট ছবি আপলোড করুন');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        categoryId: Number(categoryId),
        nameBn,
        nameEn,
        slug,
        sku,
        priceBdt: Number(priceBdt),
        originalPriceBdt: originalPriceBdt ? Number(originalPriceBdt) : null,
        descriptionBn,
        descriptionEn,
        isFeatured,
        isOffer,
        isActive,
        isArchived: existingProduct?.isArchived || false,
        sortOrder: Number(sortOrder),
        images: images.map((im, i) => ({
          ...im,
          isPrimary: i === 0,
        })),
        variants,
      };

      if (isEdit) {
        await apiFetch(`/api/admin/products/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-products'] }),
        queryClient.invalidateQueries({ queryKey: ['storefront'] }),
      ]);
      navigate('/bw-admin/products');
    } catch (err: any) {
      setError(err.message || 'সেভ করতে সমস্যা হয়েছে');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/bw-admin/products"
              className="w-9 h-9 rounded-xl bg-white border border-slate-200 inline-flex items-center justify-center hover:bg-slate-50"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-[#181818]">
                {isEdit ? 'Edit Product' : 'Add New Product'}
              </h1>
              <p className="text-xs text-slate-500">
                Recommended product image: 1200 × 1200 px (Max 5 MB)
              </p>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#173568] hover:bg-[#10264D] disabled:bg-slate-400 text-white text-sm font-bold"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Product'}
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            {/* Basic Info */}
            <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
              <h2 className="font-bold text-base text-[#173568]">
                Product Information
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Bengali Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={nameBn}
                    onChange={(e) => setNameBn(e.target.value)}
                    placeholder="যেমন: প্রিমিয়াম এমব্রয়ডারি পাঞ্জাবি"
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    English Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={nameEn}
                    onChange={(e) => handleAutoSlug(e.target.value)}
                    placeholder="e.g. Premium Embroidered Panjabi"
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    URL Slug *
                  </label>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Base SKU *
                  </label>
                  <input
                    type="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="MS-PNJ-011"
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Category *
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nameBn} ({c.nameEn})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Bengali Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={descriptionBn}
                  onChange={(e) => setDescriptionBn(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  English Description
                </label>
                <textarea
                  rows={2}
                  value={descriptionEn}
                  onChange={(e) => setDescriptionEn(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            {/* Product Gallery */}
            <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-base text-[#173568]">
                  Product Gallery (1200 × 1200 px)
                </h2>
                <ImageUploadButton
                  folder="products"
                  label="Upload Image"
                  onUploaded={(url) =>
                    setImages((prev) => [
                      ...prev,
                      {
                        imageUrl: url,
                        altText: nameBn,
                        isPrimary: prev.length === 0,
                      },
                    ])
                  }
                />
              </div>

              {images.length === 0 ? (
                <div className="p-6 rounded-xl bg-[#F5F6F8] border border-dashed border-slate-300 text-center text-xs text-slate-500">
                  এখনো কোনো ছবি যোগ করা হয়নি। উপরের বাটন থেকে ছবি আপলোড করুন।
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                  {images.map((img, idx) => (
                    <div
                      key={`${img.imageUrl}-${idx}`}
                      className="relative group rounded-xl overflow-hidden border border-slate-200 aspect-square bg-slate-100"
                    >
                      <img
                        src={img.imageUrl}
                        alt={img.altText || nameBn}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      {idx === 0 && (
                        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#173568] text-white text-[10px] font-bold">
                          Primary
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setImages((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Variants & Inventory Matrix */}
            <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-base text-[#173568]">
                  Size & Color Inventory
                </h2>
                <button
                  type="button"
                  onClick={addVariantRow}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#EFF3FA] text-[#173568] text-xs font-bold hover:bg-[#DFE9FA]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Variant
                </button>
              </div>

              <div className="space-y-3">
                {variants.map((v, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 p-3 rounded-xl bg-[#F5F6F8] border border-slate-200 items-end"
                  >
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Size
                      </label>
                      <input
                        type="text"
                        required
                        value={v.size}
                        onChange={(e) => {
                          const next = [...variants];
                          next[idx].size = e.target.value;
                          setVariants(next);
                        }}
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Color Name
                      </label>
                      <input
                        type="text"
                        required
                        value={v.colorName}
                        onChange={(e) => {
                          const next = [...variants];
                          next[idx].colorName = e.target.value;
                          setVariants(next);
                        }}
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Color Hex
                      </label>
                      <input
                        type="color"
                        value={v.colorHex}
                        onChange={(e) => {
                          const next = [...variants];
                          next[idx].colorHex = e.target.value;
                          setVariants(next);
                        }}
                        className="w-full h-9 p-1 rounded-lg border border-slate-300 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Variant SKU
                      </label>
                      <input
                        type="text"
                        required
                        value={v.sku}
                        onChange={(e) => {
                          const next = [...variants];
                          next[idx].sku = e.target.value;
                          setVariants(next);
                        }}
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Stock Qty
                      </label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={v.stockQuantity}
                        onChange={(e) => {
                          const next = [...variants];
                          next[idx].stockQuantity = Number(e.target.value);
                          setVariants(next);
                        }}
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs tabular-nums"
                      />
                    </div>
                    <div className="flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          setVariants((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        disabled={variants.length <= 1}
                        className="h-9 px-2.5 rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-30"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Sidebar */}
          <div className="lg:col-span-4 space-y-5">
            <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-4">
              <h2 className="font-bold text-base text-[#173568]">
                Pricing & Visibility
              </h2>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Selling Price (BDT ৳) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={priceBdt}
                  onChange={(e) => setPriceBdt(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm tabular-nums font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Original Price (BDT ৳, Optional)
                </label>
                <input
                  type="number"
                  min={1}
                  value={originalPriceBdt}
                  onChange={(e) => setOriginalPriceBdt(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Display Sort Order
                </label>
                <input
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100 text-sm">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="w-4 h-4 accent-[#173568]"
                  />
                  Active on Storefront
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="w-4 h-4 accent-[#173568]"
                  />
                  Featured Product
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isOffer}
                    onChange={(e) => setIsOffer(e.target.checked)}
                    className="w-4 h-4 accent-[#173568]"
                  />
                  Include in Offers Collection
                </label>
              </div>
            </div>
          </div>
        </div>
      </form>
    </AdminLayout>
  );
}
