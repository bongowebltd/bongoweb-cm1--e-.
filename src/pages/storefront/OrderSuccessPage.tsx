import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, PackageSearch, ShoppingBag } from 'lucide-react';
import { SeoHead } from '../../components/storefront/SeoHead';
import { useStore } from '../../context/StoreContext';
import { apiFetch, formatBdt } from '../../lib/api';

export function OrderSuccessPage() {
  const { reference } = useParams();
  const { storefront } = useStore();

  const { data: order, isLoading, error } = useQuery({
    queryKey: ['order-confirmation', reference],
    queryFn: () =>
      apiFetch<any>(`/api/orders/confirmation/${encodeURIComponent(reference || '')}`),
    enabled: Boolean(reference),
  });

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-14 text-center text-slate-500">
        অর্ডার তথ্য লোড হচ্ছে...
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-14 text-center space-y-4">
        <h1 className="text-2xl font-bold">অর্ডার পাওয়া যায়নি</h1>
        <Link
          to="/"
          className="inline-flex px-6 py-2.5 rounded-xl bg-[#173568] text-white font-semibold text-sm"
        >
          হোমে ফিরে যান
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-6 py-8 sm:py-12">
      <SeoHead
        title={`অর্ডার নিশ্চিত হয়েছে (${order.orderReference}) – MenStyle`}
        description="আপনার MenStyle ক্যাশ অন ডেলিভারি অর্ডার সফলভাবে গৃহীত হয়েছে।"
      />

      <div className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-6">
        <div className="text-center space-y-2.5">
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#181818]">
            ধন্যবাদ, {order.customerFirstName}! আপনার অর্ডারটি গৃহীত হয়েছে
          </h1>
          <p className="text-sm text-slate-600 max-w-lg mx-auto">
            {storefront?.checkout?.confirmationMessageBn ||
              'আপনার অর্ডারটি সফলভাবে গৃহীত হয়েছে। আমাদের প্রতিনিধি শীঘ্রই আপনার সাথে যোগাযোগ করবেন।'}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-[#EFF3FA] text-sm">
          <div>
            <p className="text-xs text-slate-500">অর্ডার নম্বর</p>
            <p className="font-bold text-[#173568] tabular-nums">
              {order.orderReference}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">অবস্থা</p>
            <p className="font-bold text-[#181818]">{order.orderStatus}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">পেমেন্ট</p>
            <p className="font-bold text-[#181818]">ক্যাশ অন ডেলিভারি</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">সর্বমোট</p>
            <p className="font-bold text-[#173568] tabular-nums">
              {formatBdt(order.grandTotalBdt)}
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          <h2 className="text-sm font-bold text-[#181818]">অর্ডারকৃত পণ্য</h2>
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {order.items?.map((it: any) => (
              <div
                key={it.id}
                className="flex items-center justify-between gap-3 p-3 bg-white"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={it.productImageUrl}
                    alt={it.productNameBn}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-lg object-cover bg-slate-100 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#181818] truncate">
                      {it.productNameBn}
                    </p>
                    <p className="text-xs text-slate-500">
                      সাইজ: {it.size} · রঙ: {it.colorName} · {it.quantity} টি
                    </p>
                  </div>
                </div>
                <span className="text-sm font-bold text-[#173568] tabular-nums shrink-0">
                  {formatBdt(it.subtotalBdt)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link
            to={`/track-order?ref=${encodeURIComponent(order.orderReference)}`}
            className="flex-1 py-3 px-5 rounded-xl bg-[#173568] hover:bg-[#10264D] text-white font-semibold text-sm inline-flex items-center justify-center gap-2"
          >
            <PackageSearch className="w-4 h-4" />
            অর্ডার ট্র্যাক করুন
          </Link>
          <Link
            to="/products"
            className="flex-1 py-3 px-5 rounded-xl border border-slate-300 hover:bg-slate-50 text-[#181818] font-semibold text-sm inline-flex items-center justify-center gap-2"
          >
            <ShoppingBag className="w-4 h-4" />
            আরো কেনাকাটা করুন
          </Link>
        </div>
      </div>
    </div>
  );
}
