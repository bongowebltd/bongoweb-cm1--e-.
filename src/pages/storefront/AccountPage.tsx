import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LogOut, Package, ShieldCheck, User } from 'lucide-react';
import { SeoHead } from '../../components/storefront/SeoHead';
import { useStore } from '../../context/StoreContext';
import { apiFetch, BANGLADESH_DISTRICTS, formatBdt } from '../../lib/api';

export function AccountPage() {
  const { customerUser, signInCustomer, signOutCustomer, toast } = useStore();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['account', customerUser?.uid],
    queryFn: () => apiFetch<{ profile: any; orders: any[] }>('/api/account/me'),
    enabled: Boolean(customerUser),
  });

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [defaultDistrict, setDefaultDistrict] = useState('ঢাকা');
  const [defaultThana, setDefaultThana] = useState('');
  const [defaultAddress, setDefaultAddress] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data?.profile) {
      setDisplayName(data.profile.displayName || '');
      setPhone(data.profile.phone || '');
      setDefaultDistrict(data.profile.defaultDistrict || 'ঢাকা');
      setDefaultThana(data.profile.defaultThana || '');
      setDefaultAddress(data.profile.defaultAddress || '');
    }
  }, [data?.profile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/api/account/me', {
        method: 'PATCH',
        body: JSON.stringify({
          displayName,
          phone,
          defaultDistrict,
          defaultThana,
          defaultAddress,
        }),
      });
      queryClient.invalidateQueries({ queryKey: ['account'] });
      toast('প্রোফাইল সংরক্ষণ করা হয়েছে');
    } catch (err: any) {
      toast(err.message || 'আপডেট করতে সমস্যা হয়েছে', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-7 sm:py-10">
      <SeoHead
        title="আমার অ্যাকাউন্ট – MenStyle"
        description="আপনার MenStyle গ্রাহক অ্যাকাউন্ট, ডেলিভারি ঠিকানা এবং পূর্ববর্তী অর্ডার দেখুন।"
        canonicalPath="/account"
      />

      <h1 className="text-2xl sm:text-3xl font-bold text-[#181818] mb-6">
        আমার অ্যাকাউন্ট
      </h1>

      {!customerUser ? (
        <div className="p-8 sm:p-10 rounded-2xl bg-white border border-slate-200 text-center space-y-4 max-w-lg mx-auto">
          <div className="w-16 h-16 rounded-full bg-[#EFF3FA] text-[#173568] mx-auto flex items-center justify-center">
            <User className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-[#181818]">
            MenStyle-এ সাইন ইন করুন
          </h2>
          <p className="text-sm text-slate-600">
            আপনার অর্ডার ইতিহাস এবং সংরক্ষিত ঠিকানা দেখতে গুগল অ্যাকাউন্ট দিয়ে সাইন ইন করুন। অর্ডার করার জন্য লগইন বাধ্যতামূলক নয়।
          </p>
          <button
            type="button"
            onClick={signInCustomer}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#173568] hover:bg-[#10264D] text-white font-bold text-sm transition-colors"
          >
            <ShieldCheck className="w-4 h-4" />
            Google দিয়ে সাইন ইন করুন
          </button>
          <div className="pt-3 border-t border-slate-100">
            <Link
              to="/track-order"
              className="text-sm font-semibold text-[#173568] hover:underline"
            >
              লগইন ছাড়াই অর্ডার ট্র্যাক করুন →
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5">
            <form
              onSubmit={handleSaveProfile}
              className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <p className="font-bold text-[#173568]">
                    {customerUser.displayName || 'MenStyle গ্রাহক'}
                  </p>
                  <p className="text-xs text-slate-500">{customerUser.email}</p>
                </div>
                <button
                  type="button"
                  onClick={signOutCustomer}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-lg"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  সাইন আউট
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  নাম
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  মোবাইল নম্বর
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  জেলা
                </label>
                <select
                  value={defaultDistrict}
                  onChange={(e) => setDefaultDistrict(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {BANGLADESH_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  থানা / উপজেলা
                </label>
                <input
                  type="text"
                  value={defaultThana}
                  onChange={(e) => setDefaultThana(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  ঠিকানা
                </label>
                <textarea
                  rows={2}
                  value={defaultAddress}
                  onChange={(e) => setDefaultAddress(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-[#173568] hover:bg-[#10264D] text-white font-semibold text-sm"
              >
                {saving ? 'সংরক্ষণ হচ্ছে...' : 'তথ্য সংরক্ষণ করুন'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-lg font-bold text-[#181818] flex items-center gap-2">
              <Package className="w-5 h-5 text-[#173568]" />
              আমার অর্ডারসমূহ
            </h2>

            {isLoading ? (
              <div className="p-6 rounded-2xl bg-slate-50 text-sm text-slate-500">
                লোড হচ্ছে...
              </div>
            ) : !data?.orders?.length ? (
              <div className="p-8 rounded-2xl bg-[#F5F6F8] border border-slate-200 text-center space-y-3">
                <p className="text-sm text-slate-600">
                  আপনি এখনো কোনো অর্ডার করেননি।
                </p>
                <Link
                  to="/products"
                  className="inline-flex px-5 py-2 rounded-xl bg-[#173568] text-white text-xs font-semibold"
                >
                  কেনাকাটা করুন
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {data.orders.map((ord: any) => (
                  <div
                    key={ord.id}
                    className="p-4 rounded-2xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-bold text-[#173568] tabular-nums">
                        {ord.orderReference}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {new Date(ord.createdAt).toLocaleDateString('bn-BD')} ·{' '}
                        {ord.district}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-[#181818] tabular-nums">
                        {formatBdt(ord.grandTotalBdt)}
                      </p>
                      <span className="inline-block text-xs font-semibold text-[#173568]">
                        {ord.orderStatus}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
