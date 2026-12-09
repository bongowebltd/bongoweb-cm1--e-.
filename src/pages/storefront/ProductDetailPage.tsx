import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Check,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Zap,
} from 'lucide-react';
import { ProductCard } from '../../components/storefront/ProductCard';
import { SeoHead } from '../../components/storefront/SeoHead';
import { useStore } from '../../context/StoreContext';
import { apiFetch, formatBdt } from '../../lib/api';
import type { Product } from '../../types';

export function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, wishlistIds, storefront } = useStore();

  const { data, isLoading, error } = useQuery({
    queryKey: ['product-detail', slug],
    queryFn: () =>
      apiFetch<{ product: Product; related: Product[] }>(
        `/api/products/${slug}`
      ),
    enabled: Boolean(slug),
  });

  const product = data?.product;
  const related = data?.related || [];

  const [selectedImage, setSelectedImage] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const colors = useMemo(() => {
    if (!product) return [];
    const map = new Map<string, string>();
    for (const v of product.variants) {
      if (v.isActive && !map.has(v.colorName)) {
        map.set(v.colorName, v.colorHex);
      }
    }
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  }, [product]);

  const sizesForColor = useMemo(() => {
    if (!product) return [];
    return product.variants.filter(
      (v) => v.isActive && (!selectedColor || v.colorName === selectedColor)
    );
  }, [product, selectedColor]);

  useEffect(() => {
    if (!product) return;
    setSelectedImage(product.primaryImage || product.images[0]?.imageUrl || '');
    const firstInStock =
      product.variants.find((v) => v.isActive && v.availableStock > 0) ||
      product.variants.find((v) => v.isActive);
    if (firstInStock) {
      setSelectedColor(firstInStock.colorName);
      setSelectedSize(firstInStock.size);
    }
    setQuantity(1);
  }, [product]);

  const activeVariant = useMemo(() => {
    if (!product) return null;
    return (
      product.variants.find(
        (v) =>
          v.isActive &&
          v.colorName === selectedColor &&
          v.size === selectedSize
      ) || null
    );
  }, [product, selectedColor, selectedSize]);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-pulse">
          <div className="aspect-square rounded-2xl bg-slate-200" />
          <div className="space-y-4">
            <div className="h-8 bg-slate-200 rounded w-3/4" />
            <div className="h-6 bg-slate-200 rounded w-1/3" />
            <div className="h-24 bg-slate-200 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#181818]">পণ্যটি পাওয়া যায়নি</h1>
        <Link
          to="/products"
          className="inline-flex px-6 py-2.5 rounded-xl bg-[#173568] text-white font-semibold text-sm"
        >
          সব পণ্য দেখুন
        </Link>
      </div>
    );
  }

  const displayPrice = activeVariant?.priceOverrideBdt ?? product.priceBdt;
  const availableStock = activeVariant?.availableStock ?? 0;
  const isWishlisted = wishlistIds.includes(product.id);
  const delivery = storefront?.delivery;

  const handleAdd = async (goCheckout = false) => {
    if (!activeVariant || availableStock <= 0 || submitting) return;
    setSubmitting(true);
    try {
      await addToCart({
        productId: product.id,
        variantId: activeVariant.id,
        quantity,
      });
      if (goCheckout) {
        navigate('/checkout');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-5 sm:py-9">
      <SeoHead
        title={`${product.nameBn} – MenStyle`}
        description={product.descriptionBn.slice(0, 155)}
        canonicalPath={`/products/${product.slug}`}
        image={product.primaryImage}
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: product.nameBn,
            description: product.descriptionBn,
            sku: activeVariant?.sku || product.sku,
            image: product.images.map((i) =>
              i.imageUrl.startsWith('http')
                ? i.imageUrl
                : `${window.location.origin}${i.imageUrl}`
            ),
            offers: {
              '@type': 'Offer',
              priceCurrency: 'BDT',
              price: displayPrice,
              availability:
                availableStock > 0
                  ? 'https://schema.org/InStock'
                  : 'https://schema.org/OutOfStock',
            },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: 'হোম',
                item: window.location.origin,
              },
              {
                '@type': 'ListItem',
                position: 2,
                name: product.category?.nameBn || 'পণ্য',
                item: `${window.location.origin}/category/${product.category?.slug || ''}`,
              },
              {
                '@type': 'ListItem',
                position: 3,
                name: product.nameBn,
                item: `${window.location.origin}/products/${product.slug}`,
              },
            ],
          },
        ]}
      />

      {/* Breadcrumbs */}
      <nav className="text-xs sm:text-sm text-slate-500 mb-5 flex items-center gap-1.5 flex-wrap">
        <Link to="/" className="hover:text-[#173568]">
          হোম
        </Link>
        <span>/</span>
        {product.category && (
          <>
            <Link
              to={`/category/${product.category.slug}`}
              className="hover:text-[#173568]"
            >
              {product.category.nameBn}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="text-[#173568] font-medium">{product.nameBn}</span>
      </nav>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10">
        {/* Left: Product Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="relative aspect-square rounded-2xl overflow-hidden bg-[#F5F6F8] border border-slate-200/80">
            {selectedImage ? (
              <img
                src={selectedImage}
                alt={product.nameBn}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-400">
                {product.nameBn}
              </div>
            )}
            {product.discountPercent > 0 && (
              <span className="absolute top-3.5 left-3.5 px-2.5 py-1 rounded-lg bg-[#173568] text-white text-xs font-bold tabular-nums">
                -{product.discountPercent}% ছাড়
              </span>
            )}
          </div>

          {product.images.length > 1 && (
            <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar">
              {product.images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedImage(img.imageUrl)}
                  className={`w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition-colors ${
                    selectedImage === img.imageUrl
                      ? 'border-[#173568]'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <img
                    src={img.imageUrl}
                    alt={img.altText || product.nameBn}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-6 space-y-5">
          <div>
            {product.category && (
              <p className="text-xs font-semibold uppercase tracking-wider text-[#23477D] mb-1">
                {product.category.nameBn} · SKU: {activeVariant?.sku || product.sku}
              </p>
            )}
            <h1 className="text-2xl sm:text-3xl font-bold text-[#181818] leading-snug">
              {product.nameBn}
            </h1>

            <div className="mt-3 flex items-baseline gap-3 flex-wrap">
              <span className="text-2xl sm:text-3xl font-bold text-[#173568] tabular-nums">
                {formatBdt(displayPrice)}
              </span>
              {product.originalPriceBdt &&
                product.originalPriceBdt > displayPrice && (
                  <>
                    <span className="text-base sm:text-lg text-slate-400 line-through tabular-nums">
                      {formatBdt(product.originalPriceBdt)}
                    </span>
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                      সাশ্রয় {formatBdt(product.originalPriceBdt - displayPrice)}
                    </span>
                  </>
                )}
            </div>
          </div>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            {product.descriptionBn}
          </p>

          {/* Color Selector */}
          {colors.length > 0 && (
            <div>
              <div className="text-sm font-semibold text-[#181818] mb-2">
                রঙ:{' '}
                <span className="text-[#173568] font-bold">{selectedColor}</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {colors.map((c) => {
                  const isSelected = c.name === selectedColor;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => {
                        setSelectedColor(c.name);
                        const firstValid = product.variants.find(
                          (v) =>
                            v.isActive &&
                            v.colorName === c.name &&
                            v.availableStock > 0
                        );
                        if (firstValid) setSelectedSize(firstValid.size);
                      }}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-sm font-medium transition-colors ${
                        isSelected
                          ? 'border-[#173568] bg-[#EFF3FA] text-[#173568] font-semibold'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-slate-300 shrink-0"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span>{c.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Size Selector (prevents selecting unavailable sizes) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-[#181818]">
                সাইজ নির্বাচন করুন:{' '}
                <span className="text-[#173568] font-bold">{selectedSize}</span>
              </span>
              <span
                className={`text-xs font-semibold tabular-nums ${
                  availableStock > 0 ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                {availableStock > 0
                  ? `স্টকে আছে (${availableStock} টি)`
                  : 'এই সাইজটি স্টকে নেই'}
              </span>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {sizesForColor.map((v) => {
                const disabled = v.availableStock <= 0;
                const isSelected = v.size === selectedSize;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setSelectedSize(v.size);
                      setQuantity(1);
                    }}
                    className={`min-w-[52px] h-11 px-4 rounded-xl border text-sm font-bold transition-colors ${
                      disabled
                        ? 'bg-slate-100 text-slate-400 border-slate-200 line-through cursor-not-allowed'
                        : isSelected
                          ? 'bg-[#173568] text-white border-[#173568]'
                          : 'bg-white text-[#181818] border-slate-300 hover:border-[#173568]'
                    }`}
                  >
                    {v.size}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity + Action Buttons */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-slate-300 rounded-xl bg-white h-12">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  aria-label="পরিমাণ কমান"
                  className="w-11 h-full inline-flex items-center justify-center text-[#173568] disabled:text-slate-300"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center font-bold text-base tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) =>
                      Math.min(Math.max(1, availableStock), q + 1)
                    )
                  }
                  disabled={quantity >= availableStock}
                  aria-label="পরিমাণ বাড়ান"
                  className="w-11 h-full inline-flex items-center justify-center text-[#173568] disabled:text-slate-300"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleAdd(false)}
                disabled={availableStock <= 0 || submitting}
                className="flex-1 h-12 px-5 rounded-xl bg-[#173568] hover:bg-[#10264D] disabled:bg-slate-200 disabled:text-slate-500 text-white font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <ShoppingBag className="w-5 h-5" />
                কার্টে যোগ করুন
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="পছন্দের তালিকায় রাখুন"
                className={`w-12 h-12 rounded-xl border inline-flex items-center justify-center transition-colors shrink-0 ${
                  isWishlisted
                    ? 'bg-[#EFF3FA] border-[#173568] text-[#173568]'
                    : 'bg-white border-slate-300 text-slate-600 hover:border-[#173568]'
                }`}
              >
                <Heart
                  className="w-5 h-5"
                  fill={isWishlisted ? 'currentColor' : 'none'}
                />
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleAdd(true)}
              disabled={availableStock <= 0 || submitting}
              className="w-full h-12 px-6 rounded-xl bg-[#23477D] hover:bg-[#173568] disabled:bg-slate-200 disabled:text-slate-500 text-white font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Zap className="w-4 h-4" />
              এখনই অর্ডার করুন (ক্যাশ অন ডেলিভারি)
            </button>
          </div>

          {/* Delivery Info Box */}
          <div className="p-4 rounded-2xl bg-[#EFF3FA] border border-[#173568]/10 space-y-2.5 text-sm text-[#181818]">
            <div className="flex items-start gap-2.5">
              <Truck className="w-5 h-5 text-[#173568] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#173568]">সারাদেশে ডেলিভারি</p>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  ঢাকার ভেতরে {formatBdt(delivery?.dhakaChargeBdt ?? 70)} (
                  {delivery?.estimatedDhakaDays || '১-২ দিন'}) · ঢাকার বাইরে{' '}
                  {formatBdt(delivery?.outsideDhakaChargeBdt ?? 130)} (
                  {delivery?.estimatedOutsideDays || '২-৪ দিন'})
                  {delivery?.freeDeliveryThresholdBdt
                    ? ` · ${formatBdt(delivery.freeDeliveryThresholdBdt)}+ অর্ডারে ফ্রি ডেলিভারি`
                    : ''}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Check className="w-5 h-5 text-[#173568] shrink-0" />
              <p className="text-xs sm:text-sm text-slate-700">
                ১০০% ক্যাশ অন ডেলিভারি — পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#173568] shrink-0" />
              <p className="text-xs sm:text-sm text-slate-700">
                সহজ রিটার্ন ও সাইজ এক্সচেঞ্জ সুবিধা
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-12 pt-8 border-t border-slate-200">
          <h2 className="text-xl sm:text-2xl font-bold text-[#181818] mb-5">
            সম্পর্কিত পণ্যসমূহ
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
