import { NavLink } from 'react-router-dom';
import { Grid2X2, Heart, Home, Tag, User } from 'lucide-react';

const MOBILE_TABS = [
  { label: 'হোম', to: '/', icon: Home },
  { label: 'সব পণ্য', to: '/products', icon: Grid2X2 },
  { label: 'অফার', to: '/offers', icon: Tag },
  { label: 'পছন্দের', to: '/wishlist', icon: Heart },
  { label: 'আমার অ্যাকাউন্ট', to: '/account', icon: User },
];

export function MobileBottomNav() {
  return (
    <nav
      aria-label="মোবাইল নিচের নেভিগেশন"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 shadow-[0_-2px_10px_rgba(16,38,77,0.06)]"
    >
      <div className="grid grid-cols-5 h-14">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 px-1 transition-colors ${
                  isActive
                    ? 'text-[#173568] font-semibold'
                    : 'text-slate-500 hover:text-[#173568]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className="w-5 h-5"
                    strokeWidth={isActive ? 2.2 : 1.75}
                  />
                  <span className="text-[10px] leading-tight truncate max-w-full">
                    {tab.label}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
