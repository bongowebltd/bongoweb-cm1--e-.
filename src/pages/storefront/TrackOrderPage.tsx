import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock, PackageSearch, Truck } from 'lucide-react';
import { SeoHead } from '../../components/storefront/SeoHead';
import { apiFetch, formatBdt } from '../../lib/api';

const ORDER_STEPS = [
  { key: 'Pending', label: 'পেন্ডিং' },
  { key: 'Confirmed', label: 'নিশ্চিত' },
  { key: 'Processing', label: 'প্রসেসিং' },
  { key: 'Shipped', label: 'পাঠানো হয়েছে' },
  { key: 'Delivered', label: 'ডেলিভারি সম্পন্ন' },
];

export function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const [orderReference, setOrderReference] = useState(
    searchParams.get('ref') || ''
  );
  const [phoneVerification, setPhoneVerification] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await apiFetch('/api/orders/track', {
        method: 'POST',
        body: JSON.stringify({
          orderReference: orderReference.trim(),
          phoneVerification: phoneVerification.trim(),
        }),
      });
      setResult(data);
    } catch (err: any) {
      setResult(null);
      setError(err.message || 'অর্ডার তথ্য খুঁজে পাওয়া যায়নি');
    } finally {
      setLoading(false);
    }
  };

  const currentStepIndex = result
    ? ORDER_STEPS.findIndex((s) => s.key === result.orderStatus)
    : -1;
  const isClosedNegative =
    result && ['Cancelled', 'Returned'].includes(result.orderStatus);

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-6 py-8 sm:py-12">
      <SeoHead
        title="অর্ডার ট্র্যাক করুন – MenStyle"
        description="আপনার অর্ডার নম্বর ও মোবাইল নম্বর দিয়ে অর্ডারের বর্তমান অবস্থা জানুন।"
        canonicalPath="/track-order"
      />

      <div className="text-center mb-7">
        <div className="w-14 h-14 rounded-2xl bg-[#EFF3FA] text-[#173568] mx-auto flex items-center justify-center mb-3">
          <PackageSearch className="w-7 h-7" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#181818]">
          অর্ডার ট্র্যাক করুন
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          আপনার অর্ডার রেফারেন্স নম্বর এবং মোবাইল নম্বর (বা শেষ ৪ ডিজিট) দিয়ে অর্ডারের অবস্থা দেখুন
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[#181818] mb-1.5">
              অর্ডার রেফারেন্স নম্বর
            </label>
            <input
              type="text"
              required
              value={orderReference}
              onChange={(e) => setOrderReference(e.target.value)}
              placeholder="যেমন: MS-261121-A4F9"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm uppercase focus:outline-none focus:border-[#173568]"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#181818] mb-1.5">
              মোবাইল নম্বর (অথবা শেষ ৪ ডিজিট)
            </label>
            <input
              type="text"
              required
              value={phoneVerification}
              onChange={(e) => setPhoneVerification(e.target.value)}
              placeholder="যেমন: 017XXXXXXXX বা 1234"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:border-[#173568]"
            />
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 px-6 rounded-xl bg-[#173568] hover:bg-[#10264D] disabled:bg-slate-400 text-white font-bold text-sm transition-colors"
        >
          {loading ? 'খোঁজা হচ্ছে...' : 'অর্ডার স্ট্যাটাস দেখুন'}
        </button>
      </form>

      {result && (
        <div className="mt-7 p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <p className="text-xs text-slate-500">অর্ডার নম্বর</p>
              <p className="text-lg font-bold text-[#173568] tabular-nums">
                {result.orderReference}
              </p>
            </div>
            <div className="text-right">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold ${
                  isClosedNegative
                    ? 'bg-red-50 text-red-700'
                    : result.orderStatus === 'Delivered'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-[#EFF3FA] text-[#173568]'
                }`}
              >
                <Truck className="w-3.5 h-3.5" />
                {result.orderStatus}
              </span>
            </div>
          </div>

          {/* Stepper */}
          {!isClosedNegative && (
            <div className="grid grid-cols-5 gap-2">
              {ORDER_STEPS.map((step, idx) => {
                const done = idx <= currentStepIndex;
                return (
                  <div key={step.key} className="text-center space-y-1.5">
                    <div
                      className={`h-2 rounded-full ${
                        done ? 'bg-[#173568]' : 'bg-slate-200'
                      }`}
                    />
                    <p
                      className={`text-[11px] sm:text-xs font-semibold ${
                        done ? 'text-[#173568]' : 'text-slate-400'
                      }`}
                    >
                      {step.label}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Masked Customer & Totals */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-[#F5F6F8] text-xs sm:text-sm">
            <div>
              <p className="text-slate-500">গ্রাহক</p>
              <p className="font-semibold">{result.customerNameMasked}</p>
            </div>
            <div>
              <p className="text-slate-500">ফোন</p>
              <p className="font-semibold tabular-nums">{result.maskedPhone}</p>
            </div>
            <div>
              <p className="text-slate-500">এলাকা</p>
              <p className="font-semibold">
                {result.thana}, {result.district}
              </p>
            </div>
            <div>
              <p className="text-slate-500">মোট বিল (COD)</p>
              <p className="font-bold text-[#173568] tabular-nums">
                {formatBdt(result.grandTotalBdt)}
              </p>
            </div>
          </div>

          {/* Status History Timeline */}
          {result.history?.length > 0 && (
            <div className="space-y-2.5">
              <h2 className="text-sm font-bold text-[#181818]">
                অর্ডার আপডেট টাইমলাইন
              </h2>
              <div className="space-y-2">
                {result.history.map((h: any) => (
                  <div
                    key={h.id}
                    className="flex items-start gap-2.5 text-xs sm:text-sm p-2.5 rounded-lg bg-[#F5F6F8]"
                  >
                    {h.newStatus === 'Delivered' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Clock className="w-4 h-4 text-[#173568] shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1">
                      <span className="font-bold text-[#173568]">
                        {h.newStatus}
                      </span>
                      {h.note && (
                        <span className="text-slate-600"> — {h.note}</span>
                      )}
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {new Date(h.createdAt).toLocaleString('bn-BD')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
