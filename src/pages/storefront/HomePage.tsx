import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { CategoryGrid } from '../../components/storefront/CategoryGrid';
import { HeroSlider } from '../../components/storefront/HeroSlider';
import { ProductCard } from '../../components/storefront/ProductCard';
import { SeoHead } from '../../components/storefront/SeoHead';
import { TrustFeatures } from '../../components/storefront/TrustFeatures';
import { useStore } from '../../context/StoreContext';

export function HomePage() {
  const { storefront, isLoadingStorefront } = useStore();
  const products = storefront?.products || [];
  const content = storefront?.content;

  const popularProducts = products.slice(0, 8);
  const offerProducts = products
    .filter((p) => p.isOffer || p.discountPercent > 0)
    .slice(0, 4);

  return (
    <>
      <SeoHead
        title="MenStyle – পুরুষদের আধুনিক ও স্টাইলিশ পোশাক"
        description="MenStyle থেকে কিনুন প্রিমিয়াম এমব্রয়ডারি পাঞ্জাবি, ক্যাজুয়াল ও ফরমাল শার্ট, টি-শার্ট, পোলো এবং প্যান্ট। সারাদেশে দ্রুত ডেলিভারি।"
        canonicalPath="/"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'ClothingStore',
          name: storefront?.branding?.brandName || 'MenStyle',
          description:
            storefront?.branding?.taglineBn ||
            'পুরুষদের আধুনিক ও স্টাইলিশ পোশাক',
          url: window.location.origin,
        }}
      />

      <HeroSlider />
      <TrustFeatures />
      <CategoryGrid />

      {/* Popular Collection */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 pt-8 sm:pt-12">
        <div className="flex items-center justify-between mb-4 sm:mb-6">
          <h2 className="text-lg sm:text-2xl font-bold text-[#181818]">
            {content?.popularHeadingBn || 'জনপ্রিয় কালেকশন'}
          </h2>
          <Link
            to="/products"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#173568] hover:text-[#10264D] whitespace-nowrap"
          >
            সব পণ্য দেখুন
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {isLoadingStorefront ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 bg-white overflow-hidden animate-pulse"
              >
                <div className="aspect-square bg-slate-200" />
                <div className="p-3 sm:p-4 space-y-2.5">
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-4 bg-slate-200 rounded w-1/2" />
                  <div className="h-9 bg-slate-200 rounded-xl w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {popularProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Special Offers Collection */}
      {offerProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-3 sm:px-6 pt-9 sm:pt-12">
          <div className="flex items-center justify-between mb-4 sm:mb-6">
            <h2 className="text-lg sm:text-2xl font-bold text-[#181818]">
              {content?.offersHeadingBn || 'বিশেষ অফার কালেকশন'}
            </h2>
            <Link
              to="/offers"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#173568] hover:text-[#10264D] whitespace-nowrap"
            >
              সব অফার দেখুন
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {offerProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
