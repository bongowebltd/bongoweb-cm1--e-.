import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { SeoHead } from '../../components/storefront/SeoHead';
import { useStore } from '../../context/StoreContext';

export function AboutPage() {
  const { storefront } = useStore();
  const content = storefront?.content;

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-8 sm:py-12">
      <SeoHead
        title={`${content?.aboutTitleBn || 'আমাদের সম্পর্কে'} – MenStyle`}
        description="MenStyle আধুনিক পুরুষদের জন্য প্রিমিয়াম ও স্টাইলিশ পোশাকের একটি বিশ্বস্ত ব্র্যান্ড।"
        canonicalPath="/about"
      />

      <div className="p-6 sm:p-10 rounded-2xl bg-white border border-slate-200 space-y-5">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#173568]">
          {content?.aboutTitleBn || 'আমাদের সম্পর্কে'}
        </h1>
        <p className="text-base text-slate-700 leading-relaxed whitespace-pre-line">
          {content?.aboutBodyBn ||
            'MenStyle আধুনিক পুরুষদের জন্য রুচিশীল, আরামদায়ক এবং মানসম্মত পোশাকের একটি বিশ্বস্ত ফ্যাশন ব্র্যান্ড।'}
        </p>
        <div className="pt-4 border-t border-slate-100">
          <Link
            to="/products"
            className="inline-flex px-6 py-2.5 rounded-xl bg-[#173568] hover:bg-[#10264D] text-white font-semibold text-sm"
          >
            কালেকশন দেখুন
          </Link>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { storefront } = useStore();
  const content = storefront?.content;
  const checkout = storefront?.checkout;

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-8 sm:py-12">
      <SeoHead
        title={`${content?.contactTitleBn || 'যোগাযোগ করুন'} – MenStyle`}
        description="MenStyle-এর সাথে যোগাযোগ করুন — অর্ডার সহায়তা ও পণ্যের তথ্যের জন্য।"
        canonicalPath="/contact"
      />

      <div className="p-6 sm:p-10 rounded-2xl bg-white border border-slate-200 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#173568]">
            {content?.contactTitleBn || 'যোগাযোগ করুন'}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-1">
            {content?.contactSubtitleBn ||
              'পণ্য বা অর্ডার সম্পর্কিত যেকোনো সহায়তার জন্য আমাদের সাথে যোগাযোগ করুন।'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-[#EFF3FA] space-y-1.5">
            <MapPin className="w-5 h-5 text-[#173568]" />
            <p className="text-xs font-bold text-[#173568]">ঠিকানা</p>
            <p className="text-sm text-slate-700">
              {content?.contactAddressBn || 'ঢাকা, বাংলাদেশ'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#EFF3FA] space-y-1.5">
            <Phone className="w-5 h-5 text-[#173568]" />
            <p className="text-xs font-bold text-[#173568]">সাপোর্ট ফোন</p>
            <p className="text-sm text-slate-700 tabular-nums">
              {checkout?.supportPhone || 'অ্যাডমিন প্যানেল থেকে সেট করা হয়নি'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#EFF3FA] space-y-1.5">
            <Mail className="w-5 h-5 text-[#173568]" />
            <p className="text-xs font-bold text-[#173568]">ইমেইল</p>
            <p className="text-sm text-slate-700">
              {content?.contactEmail || 'অ্যাডমিন প্যানেল থেকে সেট করা হয়নি'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
      <SeoHead
        title="পৃষ্ঠা পাওয়া যায়নি (404) – MenStyle"
        description="দুঃখিত, আপনি যে পৃষ্ঠাটি খুঁজছেন তা পাওয়া যায়নি।"
      />
      <p className="text-5xl font-bold text-[#173568] tabular-nums">404</p>
      <h1 className="text-2xl font-bold text-[#181818]">
        পৃষ্ঠাটি পাওয়া যায়নি
      </h1>
      <p className="text-sm text-slate-600">
        আপনি যে লিংকটি খুঁজছেন তা সরানো হয়ে থাকতে পারে অথবা ঠিকানাটি সঠিক নয়।
      </p>
      <Link
        to="/"
        className="inline-flex px-6 py-3 rounded-xl bg-[#173568] hover:bg-[#10264D] text-white font-semibold text-sm"
      >
        হোমপেজে ফিরে যান
      </Link>
    </div>
  );
}
