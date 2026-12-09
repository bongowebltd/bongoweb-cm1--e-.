import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Banknote, CheckCircle2, Lock, Truck } from 'lucide-react';
import { SeoHead } from '../../components/storefront/SeoHead';
import { useStore } from '../../context/StoreContext';
import { apiFetch, BANGLADESH_DISTRICTS, formatBdt } from '../../lib/api';
import { useQueryClient } from '@tanstack/react-query';

const checkoutFormSchema = z.object({
  customerName: z.string().trim().min(2, 'অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন'),
  customerPhone: z
    .string()
    .trim()
    .regex(
      /^(\+?88)?01[3-9]\d{8}$/,
      'সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)'
    ),
  district: z.string().trim().min(2, 'জেলা নির্বাচন করুন'),
  thana: z.string().trim().min(2, 'থানা / উপজেলার নাম লিখুন'),
  fullAddress: z.string().trim().min(6, 'সম্পূর্ণ ডেলিভারি ঠিকানা লিখুন'),
  orderNote: z.string().trim().max(400).optional(),
});

type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;

export function CheckoutPage() {
  const { cart, storefront, toast } = useStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);
  const [idempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  const labels = storefront?.checkout?.fieldLabels;
  const deliverySettings = storefront?.delivery;
  const items = cart?.items || [];

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      customerName: '',
      customerPhone: '',
      district: 'ঢাকা',
      thana: '',
      fullAddress: '',
      orderNote: '',
    },
  });

  const watchedDistrict = watch('district');

  const computedSummary = useMemo(() => {
    const subtotalBdt = cart?.subtotalBdt || 0;
    const threshold = Number(deliverySettings?.freeDeliveryThresholdBdt ?? 0);
    let deliveryChargeBdt = 0;
    if (items.length > 0) {
      if (threshold > 0 && subtotalBdt >= threshold) {
        deliveryChargeBdt = 0;
      } else {
        const isDhaka =
          watchedDistrict === 'ঢাকা' ||
          watchedDistrict.toLowerCase().includes('dhaka');
        deliveryChargeBdt = isDhaka
          ? Number(deliverySettings?.dhakaChargeBdt ?? 70)
          : Number(deliverySettings?.outsideDhakaChargeBdt ?? 130);
      }
    }
    return {
      subtotalBdt,
      deliveryChargeBdt,
      grandTotalBdt: subtotalBdt + deliveryChargeBdt,
    };
  }, [cart?.subtotalBdt, deliverySettings, items.length, watchedDistrict]);

  const onSubmit = async (values: CheckoutFormValues) => {
    setServerError(null);
    try {
      const res = await apiFetch<{ orderReference: string }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          ...values,
          idempotencyKey,
        }),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['cart'] }),
        queryClient.invalidateQueries({ queryKey: ['storefront'] }),
      ]);
      toast('আপনার অর্ডারটি সফলভাবে সম্পন্ন হয়েছে!');
      navigate(`/order-success/${res.orderReference}`);
    } catch (err: any) {
      setServerError(err.message || 'অর্ডার জমা দিতে সমস্যা হয়েছে');
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-14 text-center space-y-4">
        <SeoHead
          title="চেকআউট – MenStyle"
          description="MenStyle ক্যাশ অন ডেলিভারি চেকআউট।"
          canonicalPath="/checkout"
        />
        <h1 className="text-2xl font-bold text-[#181818]">
          চেকআউট করার জন্য কার্টে কোনো পণ্য নেই
        </h1>
        <Link
          to="/products"
          className="inline-flex px-6 py-3 rounded-xl bg-[#173568] text-white font-semibold text-sm"
        >
          পণ্য নির্বাচন করুন
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-10">
      <SeoHead
        title="চেকআউট (ক্যাশ অন ডেলিভারি) – MenStyle"
        description="আপনার ঠিকানা দিন এবং ক্যাশ অন ডেলিভারিতে MenStyle থেকে অর্ডার নিশ্চিত করুন।"
        canonicalPath="/checkout"
      />

      <h1 className="text-2xl sm:text-3xl font-bold text-[#181818] mb-2">
        চেকআউট
      </h1>
      <p className="text-sm text-slate-600 mb-6">
        {storefront?.checkout?.instructionsBn ||
          'সারা বাংলাদেশে ক্যাশ অন ডেলিভারি সুবিধা। পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন।'}
      </p>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="grid grid-cols-1 lg:grid-cols-12 gap-7"
      >
        {/* Customer Shipping Form */}
        <div className="lg:col-span-7 space-y-5">
          <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
            <h2 className="text-lg font-bold text-[#173568] pb-3 border-b border-slate-100">
              ডেলিভারির তথ্য
            </h2>

            {serverError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
                {serverError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#181818] mb-1.5">
                  {labels?.fullName || 'পূর্ণ নাম'} *
                </label>
                <input
                  type="text"
                  {...register('customerName')}
                  placeholder="আপনার পূর্ণ নাম লিখুন"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#173568]"
                />
                {errors.customerName && (
                  <p className="text-xs text-red-600 mt-1">
                    {errors.customerName.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#181818] mb-1.5">
                  {labels?.phone || 'মোবাইল নম্বর'} *
                </label>
                <input
                  type="tel"
                  {...register('customerPhone')}
                  placeholder="01XXXXXXXXX"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-sm tabular-nums focus:outline-none focus:border-[#173568]"
                />
                {errors.customerPhone && (
                  <p className="text-xs text-red-600 mt-1">
                    {errors.customerPhone.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#181818] mb-1.5">
                  {labels?.district || 'জেলা'} *
                </label>
                <select
                  {...register('district')}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#173568]"
                >
                  {BANGLADESH_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                {errors.district && (
                  <p className="text-xs text-red-600 mt-1">
                    {errors.district.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#181818] mb-1.5">
                  {labels?.thana || 'থানা / উপজেলা'} *
                </label>
                <input
                  type="text"
                  {...register('thana')}
                  placeholder="যেমন: ধানমন্ডি / মিরপুর / কোতোয়ালী"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#173568]"
                />
                {errors.thana && (
                  <p className="text-xs text-red-600 mt-1">
                    {errors.thana.message}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#181818] mb-1.5">
                {labels?.address || 'সম্পূর্ণ ঠিকানা'} *
              </label>
              <textarea
                rows={3}
                {...register('fullAddress')}
                placeholder="বাসা নং, রোড নং, এলাকা ও পরিচিত ল্যান্ডমার্ক লিখুন"
                className="w-full p-3.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#173568]"
              />
              {errors.fullAddress && (
                <p className="text-xs text-red-600 mt-1">
                  {errors.fullAddress.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#181818] mb-1.5">
                {labels?.note || 'অর্ডার নোট (ঐচ্ছিক)'}
              </label>
              <input
                type="text"
                {...register('orderNote')}
                placeholder="ডেলিভারি সংক্রান্ত কোনো বিশেষ নির্দেশনা থাকলে লিখুন"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#173568]"
              />
            </div>
          </div>

          {/* Payment Method: Cash on Delivery Only */}
          <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 space-y-3">
            <h2 className="text-lg font-bold text-[#173568]">পেমেন্ট পদ্ধতি</h2>
            <div className="flex items-start gap-3 p-4 rounded-xl bg-[#EFF3FA] border-2 border-[#173568]">
              <Banknote className="w-6 h-6 text-[#173568] shrink-0 mt-0.5" />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#173568] text-base">
                    ক্যাশ অন ডেলিভারি
                  </span>
                  <CheckCircle2 className="w-5 h-5 text-[#173568]" />
                </div>
                <p className="text-xs sm:text-sm text-slate-700 mt-1">
                  {storefront?.checkout?.codNoticeBn ||
                    'পণ্য হাতে পেয়ে ডেলিভারি ম্যানের কাছে নগদ টাকা পরিশোধ করুন।'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-5">
          <div className="p-5 sm:p-6 rounded-2xl bg-[#F5F6F8] border border-slate-200 sticky top-20 space-y-4">
            <h2 className="text-lg font-bold text-[#181818] pb-3 border-b border-slate-200">
              আপনার অর্ডার ({cart?.totalQuantity || 0} টি পণ্য)
            </h2>

            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 bg-white p-2.5 rounded-xl border border-slate-200/70"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.productNameBn}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-lg object-cover bg-slate-100 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#181818] line-clamp-1">
                      {item.productNameBn}
                    </p>
                    <p className="text-xs text-slate-500">
                      সাইজ: {item.size} · রঙ: {item.colorName} · পরিমাণ:{' '}
                      {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-[#173568] tabular-nums shrink-0">
                    {formatBdt(item.subtotalBdt)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2.5 pt-3 border-t border-slate-200 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">সাবটোটাল</span>
                <span className="font-semibold tabular-nums">
                  {formatBdt(computedSummary.subtotalBdt)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-[#173568]" />
                  ডেলিভারি চার্জ ({watchedDistrict})
                </span>
                <span className="font-semibold tabular-nums">
                  {computedSummary.deliveryChargeBdt === 0
                    ? 'ফ্রি'
                    : formatBdt(computedSummary.deliveryChargeBdt)}
                </span>
              </div>
              <div className="pt-3 border-t border-slate-200 flex justify-between text-lg font-bold text-[#173568]">
                <span>সর্বমোট (পরিশোধযোগ্য)</span>
                <span className="tabular-nums">
                  {formatBdt(computedSummary.grandTotalBdt)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 px-6 rounded-xl bg-[#173568] hover:bg-[#10264D] disabled:bg-slate-400 text-white font-bold text-base inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              <Lock className="w-4 h-4" />
              {isSubmitting ? 'অর্ডার সম্পন্ন হচ্ছে...' : 'অর্ডার নিশ্চিত করুন'}
            </button>

            <p className="text-[11px] text-center text-slate-500">
              অর্ডার করার পর আপনি একটি ইউনিক অর্ডার রেফারেন্স নম্বর পাবেন।
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
