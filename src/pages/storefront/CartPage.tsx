import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { SeoHead } from '../../components/storefront/SeoHead';
import { useStore } from '../../context/StoreContext';
import { formatBdt } from '../../lib/api';

export function CartPage() {
  const { cart, updateCartQuantity, removeCartItem } = useStore();
  const items = cart?.items || [];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-10">
      <SeoHead
        title="শপিং কার্ট – MenStyle"
        description="আপনার MenStyle শপিং কার্টের পণ্যসমূহ দেখুন এবং ক্যাশ অন ডেলিভারিতে অর্ডার সম্পন্ন করুন।"
        canonicalPath="/cart"
      />

      <h1 className="text-2xl sm:text-3xl font-bold text-[#181818] mb-6">
        আপনার শপিং কার্ট ({cart?.totalQuantity || 0})
      </h1>

      {items.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#F5F6F8] border border-slate-200 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-[#EFF3FA] text-[#173568] mx-auto flex items-center justify-center">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <p className="text-lg font-semibold text-[#181818]">
            আপনার শপিং কার্টটি বর্তমানে খালি
          </p>
          <p className="text-sm text-slate-600">
            আমাদের প্রিমিয়াম পাঞ্জাবি, শার্ট, টি-শার্ট ও পোলো কালেকশন থেকে আপনার পছন্দের পোশাক বেছে নিন।
          </p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#173568] hover:bg-[#10264D] text-white font-semibold text-sm transition-colors"
          >
            কেনাকাটা শুরু করুন
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
          {/* Items List */}
          <div className="lg:col-span-8 space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex gap-3.5 sm:gap-5 p-3.5 sm:p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs"
              >
                <Link
                  to={`/products/${item.productSlug}`}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden bg-[#F5F6F8] shrink-0"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.productNameBn}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </Link>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        to={`/products/${item.productSlug}`}
                        className="font-bold text-sm sm:text-base text-[#181818] hover:text-[#173568] line-clamp-1"
                      >
                        {item.productNameBn}
                      </Link>
                      <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        সাইজ: <strong className="text-[#181818]">{item.size}</strong> · রঙ:{' '}
                        <strong className="text-[#181818]">{item.colorName}</strong>
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        একক মূল্য: {formatBdt(item.unitPriceBdt)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeCartItem(item.id)}
                      aria-label="পণ্যটি সরান"
                      className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-slate-200 rounded-lg h-9 bg-[#F5F6F8]">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(item.id, item.quantity - 1)
                        }
                        aria-label="পরিমাণ কমান"
                        className="w-8 h-full inline-flex items-center justify-center text-[#173568]"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-bold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(item.id, item.quantity + 1)
                        }
                        disabled={item.quantity >= item.availableStock}
                        aria-label="পরিমাণ বাড়ান"
                        className="w-8 h-full inline-flex items-center justify-center text-[#173568] disabled:text-slate-300"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <span className="text-base sm:text-lg font-bold text-[#173568] tabular-nums">
                      {formatBdt(item.subtotalBdt)}
                    </span>
                  </div>
                </div>
              </div>
            ))}

            <div className="pt-2">
              <Link
                to="/products"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#173568] hover:underline"
              >
                ← কেনাকাটা চালিয়ে যান
              </Link>
            </div>
          </div>

          {/* Summary Box */}
          <div className="lg:col-span-4">
            <div className="p-5 rounded-2xl bg-[#F5F6F8] border border-slate-200 sticky top-20 space-y-4">
              <h2 className="text-lg font-bold text-[#181818] pb-3 border-b border-slate-200">
                অর্ডার সারাংশ
              </h2>

              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">সাবটোটাল</span>
                  <span className="font-semibold tabular-nums">
                    {formatBdt(cart?.subtotalBdt)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">
                    আনুমানিক ডেলিভারি চার্জ (ঢাকা)
                  </span>
                  <span className="font-semibold tabular-nums">
                    {cart?.estimatedDeliveryBdt === 0
                      ? 'ফ্রি'
                      : formatBdt(cart?.estimatedDeliveryBdt)}
                  </span>
                </div>
                <div className="pt-3 border-t border-slate-200 flex justify-between text-base font-bold text-[#173568]">
                  <span>সর্বমোট</span>
                  <span className="tabular-nums">
                    {formatBdt(cart?.grandTotalBdt)}
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-500">
                চূড়ান্ত ডেলিভারি চার্জ চেকআউটে জেলা অনুযায়ী নির্ধারিত হবে।
              </p>

              <Link
                to="/checkout"
                className="w-full py-3.5 px-5 rounded-xl bg-[#173568] hover:bg-[#10264D] text-white font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors"
              >
                চেকআউট করুন
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
