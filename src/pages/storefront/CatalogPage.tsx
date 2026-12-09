import { useMemo, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Filter, Search, SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../../components/storefront/ProductCard';
import { SeoHead } from '../../components/storefront/SeoHead';
import { useStore } from '../../context/StoreContext';
import { apiFetch } from '../../lib/api';
import type { Product } from '../../types';

const SIZES = ['M', 'L', 'XL', 'XXL', '30', '32', '34', '36'];

export function CatalogPage({
  mode = 'all',
}: {
  mode?: 'all' | 'category' | 'offers' | 'categories';
}) {
  const { slug } = useParams();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { storefront } = useStore();

  const initialQuery = searchParams.get('q') || '';
  const [q, setQ] = useState(initialQuery);
  const [sizeFilter, setSizeFilter] = useState(searchParams.get('size') || '');
  const [colorFilter, setColorFilter] = useState(
    searchParams.get('color') || ''
  );
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [inStockOnly, setInStockOnly] = useState(
    searchParams.get('inStock') === 'true'
  );
  const [discountOnly, setDiscountOnly] = useState(
    mode === 'offers' || searchParams.get('discount') === 'true'
  );
  const [sort, setSort] = useState(searchParams.get('sort') || 'popular');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeCategorySlug =
    mode === 'offers'
      ? 'offers'
      : mode === 'category' && slug
        ? slug
        : searchParams.get('category') || 'all';

  const currentCategory = useMemo(
    () =>
      storefront?.categories.find((c) => c.slug === activeCategorySlug) || null,
    [storefront?.categories, activeCategorySlug]
  );

  // Sync URL query search param if navigated from Header search
  const urlQ = searchParams.get('q') || '';
  const effectiveQ = q || urlQ;

  const queryString = useMemo(() => {
    const p = new URLSearchParams();
    if (effectiveQ.trim()) p.set('q', effectiveQ.trim());
    if (activeCategorySlug && activeCategorySlug !== 'all')
      p.set('category', activeCategorySlug);
    if (sizeFilter) p.set('size', sizeFilter);
    if (colorFilter) p.set('color', colorFilter);
    if (maxPrice) p.set('maxPrice', maxPrice);
    if (inStockOnly) p.set('inStock', 'true');
    if (discountOnly || mode === 'offers') p.set('discount', 'true');
    if (sort) p.set('sort', sort);
    return p.toString();
  }, [
    effectiveQ,
    activeCategorySlug,
    sizeFilter,
    colorFilter,
    maxPrice,
    inStockOnly,
    discountOnly,
    mode,
    sort,
  ]);

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['catalog-products', queryString],
    queryFn: () => apiFetch<Product[]>(`/api/products?${queryString}`),
    enabled: mode !== 'categories',
  });

  const availableColors = useMemo(() => {
    const set = new Set<string>();
    (storefront?.products || []).forEach((p) =>
      p.variants.forEach((v) => set.add(v.colorName))
    );
    return Array.from(set);
  }, [storefront?.products]);

  const pageTitle =
    mode === 'categories'
      ? 'সব ক্যাটাগরি'
      : mode === 'offers'
        ? 'অফার কালেকশন'
        : currentCategory
          ? currentCategory.nameBn
          : 'সব পণ্য';

  const clearAllFilters = () => {
    setQ('');
    setSizeFilter('');
    setColorFilter('');
    setMaxPrice('');
    setInStockOnly(false);
    setDiscountOnly(mode === 'offers');
    setSort('popular');
    setSearchParams({});
  };

  if (mode === 'categories') {
    const cats = storefront?.categories || [];
    return (
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-10">
        <SeoHead
          title="সব ক্যাটাগরি – MenStyle"
          description="পাঞ্জাবি, শার্ট, টি-শার্ট, পোলো, প্যান্ট এবং বিশেষ অফার কালেকশন দেখুন MenStyle-এ।"
          canonicalPath={location.pathname}
        />

        <nav className="text-xs sm:text-sm text-slate-500 mb-4 flex items-center gap-1.5">
          <Link to="/" className="hover:text-[#173568]">
            হোম
          </Link>
          <span>/</span>
          <span className="text-[#173568] font-medium">সব ক্যাটাগরি</span>
        </nav>

        <h1 className="text-2xl sm:text-3xl font-bold text-[#181818] mb-6">
          {storefront?.content?.categoryHeadingBn || 'আমাদের ক্যাটাগরি'}
        </h1>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {cats.map((cat) => (
            <Link
              key={cat.id}
              to={cat.slug === 'offers' ? '/offers' : `/category/${cat.slug}`}
              className="group flex flex-col items-center p-4 rounded-2xl bg-[#EFF3FA] hover:bg-[#E2EAF7] border border-[#173568]/10 transition-colors"
            >
              <div className="w-full aspect-square rounded-xl overflow-hidden bg-white mb-3">
                <img
                  src={cat.imageUrl}
                  alt={cat.nameBn}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <h2 className="text-base font-bold text-[#173568] text-center">
                {cat.nameBn}
              </h2>
              {cat.description && (
                <p className="text-xs text-slate-600 text-center mt-1 line-clamp-2">
                  {cat.description}
                </p>
              )}
            </Link>
          ))}
        </div>
      </div>
    );
  }

  const FilterControls = () => (
    <div className="space-y-5">
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
          ক্যাটাগরি
        </label>
        <div className="flex flex-wrap gap-1.5">
          <Link
            to="/products"
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeCategorySlug === 'all'
                ? 'bg-[#173568] text-white'
                : 'bg-[#EFF3FA] text-[#173568] hover:bg-[#E0E9F8]'
            }`}
          >
            সব পণ্য
          </Link>
          {(storefront?.categories || []).map((cat) => (
            <Link
              key={cat.id}
              to={cat.slug === 'offers' ? '/offers' : `/category/${cat.slug}`}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeCategorySlug === cat.slug
                  ? 'bg-[#173568] text-white'
                  : 'bg-[#EFF3FA] text-[#173568] hover:bg-[#E0E9F8]'
              }`}
            >
              {cat.nameBn}
            </Link>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
          সাইজ
        </label>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSizeFilter('')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
              sizeFilter === ''
                ? 'bg-[#173568] text-white border-[#173568]'
                : 'bg-white text-slate-700 border-slate-200 hover:border-[#173568]'
            }`}
          >
            সব
          </button>
          {SIZES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSizeFilter(sizeFilter === s ? '' : s)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                sizeFilter === s
                  ? 'bg-[#173568] text-white border-[#173568]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-[#173568]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
          রঙ
        </label>
        <select
          value={colorFilter}
          onChange={(e) => setColorFilter(e.target.value)}
          className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-[#181818] focus:outline-none focus:border-[#173568]"
        >
          <option value="">সব রঙ</option>
          {availableColors.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
          সর্বোচ্চ মূল্য (৳)
        </label>
        <select
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-[#181818] focus:outline-none focus:border-[#173568]"
        >
          <option value="">যেকোনো মূল্য</option>
          <option value="1000">৳১,০০০ পর্যন্ত</option>
          <option value="1500">৳১,৫০০ পর্যন্ত</option>
          <option value="2000">৳২,০০০ পর্যন্ত</option>
          <option value="2500">৳২,৫০০ পর্যন্ত</option>
        </select>
      </div>

      <div className="space-y-2.5 pt-1">
        <label className="flex items-center gap-2.5 text-sm text-[#181818] cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="w-4 h-4 accent-[#173568] rounded"
          />
          শুধুমাত্র স্টকে আছে
        </label>
        <label className="flex items-center gap-2.5 text-sm text-[#181818] cursor-pointer">
          <input
            type="checkbox"
            checked={discountOnly}
            onChange={(e) => setDiscountOnly(e.target.checked)}
            className="w-4 h-4 accent-[#173568] rounded"
          />
          শুধুমাত্র ডিসকাউন্ট পণ্য
        </label>
      </div>

      <button
        type="button"
        onClick={clearAllFilters}
        className="w-full py-2 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
      >
        সব ফিল্টার রিসেট করুন
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-5 sm:py-8">
      <SeoHead
        title={`${pageTitle} – MenStyle`}
        description={
          currentCategory?.description ||
          'MenStyle-এর সম্পূর্ণ পুরুষদের পোশাক কালেকশন — পাঞ্জাবি, শার্ট, টি-শার্ট, পোলো ও প্যান্ট।'
        }
        canonicalPath={location.pathname}
      />

      {/* Breadcrumbs */}
      <nav className="text-xs sm:text-sm text-slate-500 mb-4 flex items-center gap-1.5">
        <Link to="/" className="hover:text-[#173568]">
          হোম
        </Link>
        <span>/</span>
        <span className="text-[#173568] font-medium">{pageTitle}</span>
      </nav>

      {/* Header + Search + Sort */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#181818]">
            {pageTitle}
          </h1>
          {currentCategory?.description && (
            <p className="text-sm text-slate-600 mt-1">
              {currentCategory.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="পণ্য খুঁজুন (বাংলা / English)..."
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-[#F5F6F8] text-sm focus:bg-white focus:outline-none focus:border-[#173568]"
            />
          </div>

          <select
            aria-label="সাজান"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-[#181818] focus:outline-none focus:border-[#173568]"
          >
            <option value="popular">জনপ্রিয়তা অনুযায়ী</option>
            <option value="newest">নতুন কালেকশন</option>
            <option value="price_asc">কম থেকে বেশি দাম</option>
            <option value="price_desc">বেশি থেকে কম দাম</option>
          </select>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-[#173568] inline-flex items-center gap-1.5"
          >
            <SlidersHorizontal className="w-4 h-4" />
            ফিল্টার
          </button>
        </div>
      </div>

      <div className="flex gap-7">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:block w-64 shrink-0">
          <div className="p-5 rounded-2xl bg-white border border-slate-200/90 sticky top-20">
            <div className="flex items-center gap-2 text-sm font-bold text-[#173568] mb-4 pb-3 border-b border-slate-100">
              <Filter className="w-4 h-4" />
              ফিল্টার করুন
            </div>
            <FilterControls />
          </div>
        </aside>

        {/* Product Grid */}
        <div className="flex-1 min-w-0">
          <div className="text-xs sm:text-sm text-slate-500 mb-3 tabular-nums">
            মোট {products.length} টি পণ্য পাওয়া গেছে
          </div>

          {isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200 bg-white overflow-hidden animate-pulse"
                >
                  <div className="aspect-square bg-slate-200" />
                  <div className="p-4 space-y-2.5">
                    <div className="h-4 bg-slate-200 rounded w-3/4" />
                    <div className="h-4 bg-slate-200 rounded w-1/2" />
                    <div className="h-9 bg-slate-200 rounded-xl w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="p-10 rounded-2xl bg-[#F5F6F8] border border-slate-200 text-center space-y-3">
              <p className="text-base font-semibold text-[#181818]">
                আপনার ফিল্টারের সাথে কোনো পণ্য পাওয়া যায়নি
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-5 py-2.5 rounded-xl bg-[#173568] text-white text-sm font-semibold hover:bg-[#10264D]"
              >
                সব পণ্য দেখুন
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-[#10264D]/50"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative w-80 max-w-[85vw] bg-white h-full p-5 overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
              <span className="font-bold text-[#173568] flex items-center gap-2">
                <Filter className="w-4 h-4" />
                ফিল্টার করুন
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-9 h-9 rounded-lg inline-flex items-center justify-center hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <FilterControls />
          </div>
        </div>
      )}
    </div>
  );
}
