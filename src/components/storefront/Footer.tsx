import { Link } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { StoreLogo } from './StoreLogo';

export function Footer() {
  const { storefront } = useStore();
  const content = storefront?.content;
  const branding = storefront?.branding;
  const checkout = storefront?.checkout;

  return (
    <footer className="bg-[#10264D] text-white mt-12 pb-20 md:pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <StoreLogo variant="light" />
            <p className="text-sm text-blue-100/85 leading-relaxed">
              {content?.footerTextBn ||
                branding?.taglineBn ||
                'পুরুষদের আধুনিক ও স্টাইলিশ পোশাক।'}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-blue-200 mb-3">
              ক্যাটাগরি
            </h3>
            <ul className="space-y-2 text-sm text-blue-100/85">
              <li>
                <Link to="/category/panjabi" className="hover:text-white">
                  পাঞ্জাবি
                </Link>
              </li>
              <li>
                <Link to="/category/shirts" className="hover:text-white">
                  শার্ট
                </Link>
              </li>
              <li>
                <Link to="/category/t-shirts" className="hover:text-white">
                  টি-শার্ট
                </Link>
              </li>
              <li>
                <Link to="/category/polo" className="hover:text-white">
                  পোলো
                </Link>
              </li>
              <li>
                <Link to="/category/pants" className="hover:text-white">
                  প্যান্ট
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-blue-200 mb-3">
              গ্রাহক সেবা
            </h3>
            <ul className="space-y-2 text-sm text-blue-100/85">
              <li>
                <Link to="/track-order" className="hover:text-white">
                  অর্ডার ট্র্যাক করুন
                </Link>
              </li>
              <li>
                <Link to="/offers" className="hover:text-white">
                  অফার কালেকশন
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white">
                  আমাদের সম্পর্কে
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white">
                  যোগাযোগ
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-sm text-blue-100/85">
            <h3 className="text-sm font-bold uppercase tracking-wider text-blue-200 mb-3">
              যোগাযোগ ও পেমেন্ট
            </h3>
            {content?.contactAddressBn && <p>{content.contactAddressBn}</p>}
            {checkout?.supportPhone && (
              <p>ফোন: {checkout.supportPhone}</p>
            )}
            {content?.contactEmail && <p>ইমেইল: {content.contactEmail}</p>}
            <p className="text-blue-200 font-medium pt-1">
              পেমেন্ট: ক্যাশ অন ডেলিভারি
            </p>
            <div className="flex items-center gap-3 pt-1">
              {content?.socialLinks?.facebook && (
                <a
                  href={content.socialLinks.facebook}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs underline hover:text-white"
                >
                  Facebook
                </a>
              )}
              {content?.socialLinks?.instagram && (
                <a
                  href={content.socialLinks.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs underline hover:text-white"
                >
                  Instagram
                </a>
              )}
              {content?.socialLinks?.youtube && (
                <a
                  href={content.socialLinks.youtube}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs underline hover:text-white"
                >
                  YouTube
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-blue-200/80">
          <p>
            © {new Date().getFullYear()} {branding?.brandName || 'MenStyle'}। সর্বস্বত্ব সংরক্ষিত।
          </p>
          <p>পুরুষদের আধুনিক ও স্টাইলিশ পোশাক</p>
        </div>
      </div>
    </footer>
  );
}
