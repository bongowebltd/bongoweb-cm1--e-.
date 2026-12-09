import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export function HeroSlider() {
  const { storefront } = useStore();
  const slides = storefront?.heroSlides || [];
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (slides.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [slides.length, isPaused]);

  if (slides.length === 0) {
    return (
      <section className="relative bg-[#173568] h-[300px] sm:h-[380px] md:h-[460px] flex items-center">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full">
          <div className="max-w-md space-y-3 text-white">
            <p className="text-sm font-medium text-blue-200">আধুনিক পুরুষদের</p>
            <h1 className="text-3xl sm:text-5xl font-bold leading-tight">
              স্টাইলিশ কালেকশন
            </h1>
            <p className="text-sm sm:text-base text-blue-100">
              পাঞ্জাবি, শার্ট, টি-শার্ট, পোলো ও আরো অনেক কিছু
            </p>
          </div>
        </div>
      </section>
    );
  }

  const current = slides[activeIndex % slides.length];

  const goPrev = () =>
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % slides.length);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) goNext();
      else goPrev();
    }
    touchStartX.current = null;
  };

  return (
    <section
      aria-label="হিরো ব্যানার স্লাইডার"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative w-full overflow-hidden bg-[#10264D]"
    >
      {/* Continuous full-width banner container */}
      <div className="relative h-[300px] sm:h-[400px] md:h-[470px] lg:h-[520px] w-full">
        {/* Continuous single background image (no side-by-side panels, no vertical dividing line) */}
        <picture className="absolute inset-0 w-full h-full block">
          <source
            media="(max-width: 767px)"
            srcSet={current.mobileImageUrl || current.desktopImageUrl}
          />
          <img
            src={current.desktopImageUrl}
            alt={current.title}
            referrerPolicy="no-referrer"
            style={{
              objectPosition: `${current.focalPointX}% ${current.focalPointY}%`,
            }}
            className="w-full h-full object-cover transition-opacity duration-500"
          />
        </picture>

        {/* Smooth seamless multi-stop navy gradient scrim for crisp Bengali legibility */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(16,38,77,0.95) 0%, rgba(23,53,104,0.88) 36%, rgba(23,53,104,0.48) 58%, rgba(23,53,104,0.08) 100%)',
          }}
        />

        {/* Subtle mobile bottom-left scrim so text stays readable without overlapping model face */}
        <div
          aria-hidden="true"
          className="absolute inset-0 md:hidden"
          style={{
            background:
              'linear-gradient(180deg, rgba(16,38,77,0.15) 0%, rgba(16,38,77,0.35) 100%)',
          }}
        />

        {/* Foreground Content */}
        <div className="relative z-10 h-full max-w-7xl mx-auto px-4 sm:px-6 flex items-center">
          <div className="max-w-[60%] sm:max-w-md lg:max-w-lg text-white space-y-2 sm:space-y-3.5">
            {current.badgeText && (
              <p className="text-xs sm:text-sm font-semibold text-[#BFD4F7] tracking-wide">
                {current.badgeText}
              </p>
            )}

            <p className="text-sm sm:text-lg font-medium text-blue-100 leading-snug">
              {current.subtitle}
            </p>

            <h1
              className="text-2xl sm:text-4xl lg:text-5xl font-bold text-white leading-[1.15]"
              style={{ textWrap: 'balance' }}
            >
              {current.title}
            </h1>

            <p className="text-xs sm:text-base text-blue-100/90 leading-relaxed line-clamp-2 sm:line-clamp-none">
              {current.description}
            </p>

            <div className="pt-1 sm:pt-2">
              <Link
                to={current.ctaLink || '/products'}
                className="inline-flex items-center justify-center px-5 sm:px-7 py-2.5 sm:py-3 rounded-xl bg-white text-[#173568] hover:bg-[#EFF3FA] font-bold text-xs sm:text-sm shadow-md transition-colors whitespace-nowrap"
              >
                {current.ctaText || 'এখনই কিনুন'}
              </Link>
            </div>
          </div>
        </div>

        {/* Manual Prev/Next Controls on Desktop */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="পূর্ববর্তী স্লাইড"
              className="hidden md:inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white backdrop-blur-sm absolute left-4 top-1/2 -translate-y-1/2 z-20 transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="পরবর্তী স্লাইড"
              className="hidden md:inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white backdrop-blur-sm absolute right-4 top-1/2 -translate-y-1/2 z-20 transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            {/* Indicator Dots */}
            <div className="absolute bottom-3.5 sm:bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`স্লাইড ${idx + 1}`}
                  className={`h-2 rounded-full transition-all ${
                    idx === activeIndex % slides.length
                      ? 'w-7 bg-white'
                      : 'w-2 bg-white/45 hover:bg-white/75'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
