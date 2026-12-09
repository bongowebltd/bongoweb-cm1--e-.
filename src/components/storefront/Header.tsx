import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Heart,
  Menu,
  PackageSearch,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { StoreLogo } from './StoreLogo';

const NAV_ITEMS = [
  { label: 'হোম', to: '/' },
  { label: 'সব পণ্য', to: '/products' },
  { label: 'পাঞ্জাবি', to: '/category/panjabi' },
  { label: 'শার্ট', to: '/category/shirts' },
  { label: 'টি-শার্ট', to: '/category/t-shirts' },
  { label: 'পোলো', to: '/category/polo' },
  { label: 'প্যান্ট', to: '/category/pants' },
  { label: 'অফার', to: '/offers' },
];

export function Header() {
  const { cart, wishlistIds, customerUser } = useStore();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const cartCount = cart?.totalQuantity || 0;
  const wishlistCount = wishlistIds.length;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    if (q) {
      navigate(`/products?q=${encodeURIComponent(q)}`);
    } else {
      navigate('/products');
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200/80 shadow-[0_1px_6px_rgba(16,38,77,0.04)]">
      <div className="max-w-7xl mx-auto px-3 sm:px-6">
        <div className="h-14 md:h-16 flex items-center justify-between gap-3">
          {/* Left: Mobile Hamburger + Brand Logo */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="মেনু খুলুন"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 -ml-1 rounded-lg text-[#173568] hover:bg-[#EFF3FA] transition-colors"
            >
              <Menu className="w-6 h-6" />
            </button>
            <Link to="/" aria-label="MenStyle হোম">
              <StoreLogo />
            </Link>
          </div>

          {/* Center: Desktop Navigation Links */}
          <nav
            aria-label="প্রধান নেভিগেশন"
            className="hidden lg:flex items-center gap-5 xl:gap-6"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `text-[15px] font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    isActive
                      ? 'text-[#173568] border-[#173568]'
                      : 'text-[#181818]/80 border-transparent hover:text-[#173568] hover:border-[#23477D]/40'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right: Search, Wishlist, Account, Cart */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="পণ্য খুঁজুন"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#173568] hover:bg-[#EFF3FA] transition-colors"
            >
              <Search className="w-5 h-5" />
            </button>

            <Link
              to="/wishlist"
              aria-label="পছন্দের তালিকা"
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#173568] hover:bg-[#EFF3FA] transition-colors"
            >
              <Heart className="w-5 h-5" />
              {wishlistCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#173568] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              to="/account"
              aria-label="আমার অ্যাকাউন্ট"
              className="hidden md:inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#173568] hover:bg-[#EFF3FA] transition-colors"
              title={customerUser ? customerUser.displayName || 'অ্যাকাউন্ট' : 'অ্যাকাউন্ট'}
            >
              <User className="w-5 h-5" />
            </Link>

            <Link
              to="/cart"
              aria-label="শপিং কার্ট"
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#173568] hover:bg-[#EFF3FA] transition-colors"
            >
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute top-1.5 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#173568] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <form
            onSubmit={handleSearchSubmit}
            className="pb-3 pt-1 flex items-center gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="পাঞ্জাবি, শার্ট, টি-শার্ট বা পণ্যের নাম লিখুন..."
                className="w-full h-10 pl-10 pr-4 rounded-xl bg-[#F5F6F8] border border-slate-200 text-sm text-[#181818] focus:outline-none focus:border-[#173568] focus:bg-white"
              />
            </div>
            <button
              type="submit"
              className="h-10 px-4 rounded-xl bg-[#173568] hover:bg-[#10264D] text-white text-sm font-medium whitespace-nowrap transition-colors"
            >
              খুঁজুন
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="সার্চ বন্ধ করুন"
              className="h-10 w-10 inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </form>
        )}
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#10264D]/50 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-[290px] max-w-[82vw] bg-white h-full shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-4 h-14 border-b border-slate-100">
              <StoreLogo />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="মেনু বন্ধ করুন"
                className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-3 px-3 space-y-1">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `block px-3.5 py-2.5 rounded-xl text-[15px] font-medium transition-colors ${
                      isActive
                        ? 'bg-[#EFF3FA] text-[#173568] font-semibold'
                        : 'text-[#181818] hover:bg-slate-50'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}

              <div className="pt-3 mt-3 border-t border-slate-100 space-y-1">
                <Link
                  to="/track-order"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#173568] hover:bg-[#EFF3FA]"
                >
                  <PackageSearch className="w-4 h-4" />
                  অর্ডার ট্র্যাক করুন
                </Link>
                <Link
                  to="/about"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3.5 py-2.5 rounded-xl text-sm text-slate-700 hover:bg-slate-50"
                >
                  আমাদের সম্পর্কে
                </Link>
                <Link
                  to="/contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3.5 py-2.5 rounded-xl text-sm text-slate-700 hover:bg-slate-50"
                >
                  যোগাযোগ
                </Link>
              </div>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
