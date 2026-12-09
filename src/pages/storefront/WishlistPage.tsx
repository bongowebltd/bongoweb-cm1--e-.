import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Trash2 } from 'lucide-react';
import { SeoHead } from '../../components/storefront/SeoHead';
import { useStore } from '../../context/StoreContext';
import { formatBdt } from '../../lib/api';

export function WishlistPage() {
  const { wishlistProducts, toggleWishlist, addToCart } = useStore();

  const handleMoveToCart = async (productId: number) => {
    await addToCart({ productId, quantity: 1 });
    await toggleWishlist(productId);
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-10">
      <SeoHead
        title="পছন্দের তালিকা – MenStyle"
        description="আপনার সংরক্ষিত পছন্দের পোশাকসমূহ দেখুন এবং কার্টে যোগ করুন।"
        canonicalPath="/wishlist"
      />

      <h1 className="text-2xl sm:text-3xl font-bold text-[#181818] mb-6">
        পছন্দের তালিকা ({wishlistProducts.length})
      </h1>

      {wishlistProducts.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#F5F6F8] border border-slate-200 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-[#EFF3FA] text-[#173568] mx-auto flex items-center justify-center">
            <Heart className="w-8 h-8" />
          </div>
          <p className="text-lg font-semibold text-[#181818]">
            পছন্দের তালিকায় এখনো কোনো পণ্য নেই
          </p>
          <Link
            to="/products"
            className="inline-flex px-6 py-3 rounded-xl bg-[#173568] hover:bg-[#10264D] text-white font-semibold text-sm"
          >
            কালেকশন দেখুন
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {wishlistProducts.map((product) => (
            <div
              key={product.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col"
            >
              <Link
                to={`/products/${product.slug}`}
                className="relative aspect-square bg-[#F5F6F8]"
              >
                <img
                  src={product.primaryImage}
                  alt={product.nameBn}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    toggleWishlist(product.id);
                  }}
                  aria-label="তালিকা থেকে সরান"
                  className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white text-red-600 shadow flex items-center justify-center hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </Link>

              <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <Link
                    to={`/products/${product.slug}`}
                    className="font-semibold text-sm sm:text-base text-[#181818] line-clamp-2 hover:text-[#173568]"
                  >
                    {product.nameBn}
                  </Link>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-bold text-[#173568] tabular-nums">
                      {formatBdt(product.priceBdt)}
                    </span>
                    {product.originalPriceBdt && (
                      <span className="text-xs text-slate-400 line-through tabular-nums">
                        {formatBdt(product.originalPriceBdt)}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleMoveToCart(product.id)}
                  disabled={product.totalStock <= 0}
                  className="w-full py-2 px-3 rounded-xl bg-[#173568] hover:bg-[#10264D] disabled:bg-slate-200 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <ShoppingCart className="w-4 h-4" />
                  কার্টে নিন
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
