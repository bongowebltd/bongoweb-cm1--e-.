import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingCart } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatBdt } from '../../lib/api';
import type { Product } from '../../types';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart, toggleWishlist, wishlistIds } = useStore();
  const [adding, setAdding] = useState(false);

  const isWishlisted = wishlistIds.includes(product.id);
  const inStock = product.totalStock > 0;

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!inStock || adding) return;
    setAdding(true);
    try {
      await addToCart({ productId: product.id, quantity: 1 });
    } finally {
      setAdding(false);
    }
  };

  const handleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleWishlist(product.id);
  };

  return (
    <article className="group bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_6px_rgba(16,38,77,0.04)] hover:shadow-[0_6px_20px_rgba(16,38,77,0.09)] transition-all flex flex-col overflow-hidden">
      <Link
        to={`/products/${product.slug}`}
        className="relative block aspect-square bg-[#F5F6F8] overflow-hidden"
      >
        {product.primaryImage ? (
          <img
            src={product.primaryImage}
            alt={product.nameBn}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-slate-400 p-4 text-center">
            {product.nameBn}
          </div>
        )}

        {product.discountPercent > 0 && (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#173568] text-white text-[11px] font-bold tabular-nums shadow-sm">
            -{product.discountPercent}%
          </span>
        )}

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={
            isWishlisted ? 'পছন্দের তালিকা থেকে সরান' : 'পছন্দের তালিকায় যোগ করুন'
          }
          className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center shadow-sm transition-colors ${
            isWishlisted
              ? 'bg-[#173568] text-white'
              : 'bg-white/90 text-[#173568] hover:bg-white'
          }`}
        >
          <Heart
            className="w-4 h-4"
            fill={isWishlisted ? 'currentColor' : 'none'}
          />
        </button>

        {!inStock && (
          <div className="absolute inset-x-0 bottom-0 bg-slate-900/75 text-white text-[11px] font-semibold text-center py-1">
            স্টক শেষ
          </div>
        )}
      </Link>

      <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-2.5">
        <div>
          <Link to={`/products/${product.slug}`}>
            <h3 className="text-sm sm:text-[15px] font-semibold text-[#181818] leading-snug line-clamp-2 group-hover:text-[#173568] transition-colors">
              {product.nameBn}
            </h3>
          </Link>

          <div className="mt-1.5 flex items-baseline gap-2 flex-wrap">
            <span className="text-base sm:text-lg font-bold text-[#173568] tabular-nums">
              {formatBdt(product.priceBdt)}
            </span>
            {product.originalPriceBdt &&
              product.originalPriceBdt > product.priceBdt && (
                <span className="text-xs sm:text-sm text-slate-400 line-through tabular-nums">
                  {formatBdt(product.originalPriceBdt)}
                </span>
              )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleAddToCart}
          disabled={!inStock || adding}
          className="w-full py-2 px-3 rounded-xl bg-[#173568] hover:bg-[#10264D] disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span>
            {!inStock
              ? 'স্টক শেষ'
              : adding
                ? 'যোগ হচ্ছে...'
                : 'কার্টে যোগ করুন'}
          </span>
        </button>
      </div>
    </article>
  );
}
