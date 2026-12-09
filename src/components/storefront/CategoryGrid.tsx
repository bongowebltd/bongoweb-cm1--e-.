import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export function CategoryGrid() {
  const { storefront } = useStore();
  const categories = storefront?.categories || [];
  const heading = storefront?.content?.categoryHeadingBn || 'আমাদের ক্যাটাগরি';

  if (categories.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 pt-7 sm:pt-10">
      <div className="flex items-center justify-between mb-4 sm:mb-5">
        <h2 className="text-lg sm:text-2xl font-bold text-[#181818]">
          {heading}
        </h2>
        <Link
          to="/categories"
          className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#173568] hover:text-[#10264D] whitespace-nowrap"
        >
          সব দেখুন
          <ChevronRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Horizontal scroll on mobile, 6-col grid on desktop */}
      <div className="flex md:grid md:grid-cols-6 gap-3 sm:gap-4 overflow-x-auto no-scrollbar snap-x pb-1">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            to={cat.slug === 'offers' ? '/offers' : `/category/${cat.slug}`}
            className="group snap-start shrink-0 w-[108px] sm:w-[130px] md:w-auto flex flex-col items-center p-2.5 sm:p-3 rounded-2xl bg-[#EFF3FA] hover:bg-[#E2EAF7] border border-[#173568]/10 transition-colors"
          >
            <div className="w-full aspect-square rounded-xl overflow-hidden bg-white mb-2.5">
              <img
                src={cat.imageUrl}
                alt={cat.nameBn}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <span className="text-xs sm:text-sm font-semibold text-[#173568] text-center leading-tight line-clamp-1">
              {cat.nameBn}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
