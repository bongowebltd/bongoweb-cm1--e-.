import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { apiFetch } from '../../lib/api';

type SettingsSection = 'content' | 'checkout' | 'delivery' | 'all';

export function AdminSettingsPage({
  section = 'all',
}: {
  section?: SettingsSection;
}) {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () =>
      apiFetch<{ settings: Record<string, any>; features: any[] }>(
        '/api/admin/settings'
      ),
  });

  const [content, setContent] = useState<any>({
    categoryHeadingBn: 'আমাদের ক্যাটাগরি',
    popularHeadingBn: 'জনপ্রিয় কালেকশন',
    offersHeadingBn: 'বিশেষ অফার কালেকশন',
    aboutTitleBn: 'আমাদের সম্পর্কে',
    aboutBodyBn: '',
    contactTitleBn: 'যোগাযোগ করুন',
    contactSubtitleBn: '',
    contactEmail: '',
    contactAddressBn: '',
    footerTextBn: '',
    socialLinks: { facebook: '', instagram: '', youtube: '' },
  });

  const [features, setFeatures] = useState<any[]>([]);

  const [checkout, setCheckout] = useState<any>({
    instructionsBn: '',
    codNoticeBn: '',
    supportPhone: '',
    confirmationMessageBn: '',
    fieldLabels: {
      fullName: 'পূর্ণ নাম',
      phone: 'মোবাইল নম্বর',
      district: 'জেলা',
      thana: 'থানা / উপজেলা',
      address: 'সম্পূর্ণ ঠিকানা',
      note: 'অর্ডার নোট (ঐচ্ছিক)',
    },
  });

  const [delivery, setDelivery] = useState<any>({
    dhakaChargeBdt: 70,
    outsideDhakaChargeBdt: 130,
    freeDeliveryThresholdBdt: 3000,
    estimatedDhakaDays: '১-২ কার্যদিবস',
    estimatedOutsideDays: '২-৪ কার্যদিবস',
  });

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);

  useEffect(() => {
    if (!data) return;
    if (data.settings?.content) {
      setContent((prev: any) => ({ ...prev, ...data.settings.content }));
    }
    if (data.settings?.checkout) {
      setCheckout((prev: any) => ({ ...prev, ...data.settings.checkout }));
    }
    if (data.settings?.delivery) {
      setDelivery((prev: any) => ({ ...prev, ...data.settings.delivery }));
    }
    if (data.features) {
      setFeatures(data.features);
    }
  }, [data]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(false);
    try {
      const tasks: Promise<any>[] = [];
      if (section === 'content' || section === 'all') {
        tasks.push(
          apiFetch('/api/admin/settings/content', {
            method: 'PUT',
            body: JSON.stringify(content),
          })
        );
        tasks.push(
          apiFetch('/api/admin/features', {
            method: 'PUT',
            body: JSON.stringify(features),
          })
        );
      }
      if (section === 'checkout' || section === 'all') {
        tasks.push(
          apiFetch('/api/admin/settings/checkout', {
            method: 'PUT',
            body: JSON.stringify(checkout),
          })
        );
      }
      if (section === 'delivery' || section === 'all') {
        tasks.push(
          apiFetch('/api/admin/settings/delivery', {
            method: 'PUT',
            body: JSON.stringify({
              ...delivery,
              dhakaChargeBdt: Number(delivery.dhakaChargeBdt),
              outsideDhakaChargeBdt: Number(delivery.outsideDhakaChargeBdt),
              freeDeliveryThresholdBdt: Number(
                delivery.freeDeliveryThresholdBdt
              ),
            }),
          })
        );
      }

      await Promise.all(tasks);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-settings'] }),
        queryClient.invalidateQueries({ queryKey: ['storefront'] }),
      ]);
      setSavedMsg(true);
    } finally {
      setSaving(false);
    }
  };

  const titleMap: Record<SettingsSection, string> = {
    content: 'Website Content & Trust Features',
    checkout: 'Checkout Settings',
    delivery: 'Delivery Settings',
    all: 'Website Settings',
  };

  return (
    <AdminLayout>
      <form onSubmit={handleSave} className="max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#181818]">
              {titleMap[section]}
            </h1>
            <p className="text-sm text-slate-500">
              সোর্স কোড ছাড়াই সরাসরি ওয়েবসাইটের সকল কনটেন্ট ও সেটিংস আপডেট করুন
            </p>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#173568] hover:bg-[#10264D] text-white text-sm font-bold"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>

        {savedMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-700 font-medium">
            পরিবর্তনগুলো সফলভাবে সংরক্ষণ করা হয়েছে এবং লাইভ স্টোরফ্রন্টে আপডেট হয়েছে।
          </div>
        )}

        {(section === 'delivery' || section === 'all') && (
          <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
            <h2 className="font-bold text-base text-[#173568]">
              Delivery Charges & Thresholds (BDT)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Dhaka Delivery Charge (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  value={delivery.dhakaChargeBdt}
                  onChange={(e) =>
                    setDelivery({
                      ...delivery,
                      dhakaChargeBdt: Number(e.target.value),
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Outside Dhaka Charge (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  value={delivery.outsideDhakaChargeBdt}
                  onChange={(e) =>
                    setDelivery({
                      ...delivery,
                      outsideDhakaChargeBdt: Number(e.target.value),
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Free Delivery Threshold (৳, 0 = off)
                </label>
                <input
                  type="number"
                  min={0}
                  value={delivery.freeDeliveryThresholdBdt}
                  onChange={(e) =>
                    setDelivery({
                      ...delivery,
                      freeDeliveryThresholdBdt: Number(e.target.value),
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Estimated Dhaka Delivery Time
                </label>
                <input
                  type="text"
                  value={delivery.estimatedDhakaDays || ''}
                  onChange={(e) =>
                    setDelivery({
                      ...delivery,
                      estimatedDhakaDays: e.target.value,
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Estimated Outside Dhaka Time
                </label>
                <input
                  type="text"
                  value={delivery.estimatedOutsideDays || ''}
                  onChange={(e) =>
                    setDelivery({
                      ...delivery,
                      estimatedOutsideDays: e.target.value,
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {(section === 'checkout' || section === 'all') && (
          <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
            <h2 className="font-bold text-base text-[#173568]">
              Checkout & COD Instructions
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Checkout Instructions (Bengali)
              </label>
              <textarea
                rows={2}
                value={checkout.instructionsBn || ''}
                onChange={(e) =>
                  setCheckout({ ...checkout, instructionsBn: e.target.value })
                }
                className="w-full p-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  COD Payment Description
                </label>
                <input
                  type="text"
                  value={checkout.codNoticeBn || ''}
                  onChange={(e) =>
                    setCheckout({ ...checkout, codNoticeBn: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Support Phone
                </label>
                <input
                  type="text"
                  value={checkout.supportPhone || ''}
                  onChange={(e) =>
                    setCheckout({ ...checkout, supportPhone: e.target.value })
                  }
                  placeholder="Enter verified support phone"
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Order Confirmation Message
              </label>
              <textarea
                rows={2}
                value={checkout.confirmationMessageBn || ''}
                onChange={(e) =>
                  setCheckout({
                    ...checkout,
                    confirmationMessageBn: e.target.value,
                  })
                }
                className="w-full p-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>
        )}

        {(section === 'content' || section === 'all') && (
          <>
            <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
              <h2 className="font-bold text-base text-[#173568]">
                Trust Features (4 Cards)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {features.map((feat, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-[#F5F6F8] border border-slate-200 space-y-2"
                  >
                    <input
                      type="text"
                      value={feat.title}
                      onChange={(e) => {
                        const next = [...features];
                        next[idx].title = e.target.value;
                        setFeatures(next);
                      }}
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm font-semibold"
                    />
                    <input
                      type="text"
                      value={feat.subtitle || ''}
                      onChange={(e) => {
                        const next = [...features];
                        next[idx].subtitle = e.target.value;
                        setFeatures(next);
                      }}
                      placeholder="Short subtitle"
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
              <h2 className="font-bold text-base text-[#173568]">
                Homepage Headings, About, Contact & Footer
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Category Section Heading
                  </label>
                  <input
                    type="text"
                    value={content.categoryHeadingBn || ''}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        categoryHeadingBn: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Popular Collection Heading
                  </label>
                  <input
                    type="text"
                    value={content.popularHeadingBn || ''}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        popularHeadingBn: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Offers Collection Heading
                  </label>
                  <input
                    type="text"
                    value={content.offersHeadingBn || ''}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        offersHeadingBn: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  About Us Body (Bengali)
                </label>
                <textarea
                  rows={3}
                  value={content.aboutBodyBn || ''}
                  onChange={(e) =>
                    setContent({ ...content, aboutBodyBn: e.target.value })
                  }
                  className="w-full p-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Contact Email
                  </label>
                  <input
                    type="email"
                    value={content.contactEmail || ''}
                    onChange={(e) =>
                      setContent({ ...content, contactEmail: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Contact Address
                  </label>
                  <input
                    type="text"
                    value={content.contactAddressBn || ''}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        contactAddressBn: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Footer Description
                  </label>
                  <input
                    type="text"
                    value={content.footerTextBn || ''}
                    onChange={(e) =>
                      setContent({ ...content, footerTextBn: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Facebook URL
                  </label>
                  <input
                    type="url"
                    value={content.socialLinks?.facebook || ''}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        socialLinks: {
                          ...content.socialLinks,
                          facebook: e.target.value,
                        },
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Instagram URL
                  </label>
                  <input
                    type="url"
                    value={content.socialLinks?.instagram || ''}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        socialLinks: {
                          ...content.socialLinks,
                          instagram: e.target.value,
                        },
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    YouTube URL
                  </label>
                  <input
                    type="url"
                    value={content.socialLinks?.youtube || ''}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        socialLinks: {
                          ...content.socialLinks,
                          youtube: e.target.value,
                        },
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
            </div>
          </>
        )}
      </form>
    </AdminLayout>
  );
}
