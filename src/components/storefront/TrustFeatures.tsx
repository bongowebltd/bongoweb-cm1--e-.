import {
  Award,
  CheckCircle2,
  Headphones,
  RefreshCw,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';

const ICON_MAP: Record<string, typeof ShieldCheck> = {
  ShieldCheck,
  Truck,
  Headphones,
  RefreshCw,
  Award,
  CheckCircle2,
};

export function TrustFeatures() {
  const { storefront } = useStore();
  const features = storefront?.trustFeatures || [];

  if (features.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 pt-5 sm:pt-8">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {features.map((feat) => {
          const IconComponent = ICON_MAP[feat.iconName] || ShieldCheck;
          return (
            <div
              key={feat.id}
              className="flex items-center gap-3 p-3 sm:p-4 rounded-xl bg-white border border-slate-200/80 shadow-[0_1px_4px_rgba(23,53,104,0.04)]"
            >
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#EFF3FA] text-[#173568] flex items-center justify-center shrink-0">
                <IconComponent className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={1.8} />
              </div>
              <div className="min-w-0">
                <h2 className="text-xs sm:text-sm font-semibold text-[#181818] leading-snug">
                  {feat.title}
                </h2>
                {feat.subtitle && (
                  <p className="hidden sm:block text-xs text-slate-500 mt-0.5 line-clamp-1">
                    {feat.subtitle}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
