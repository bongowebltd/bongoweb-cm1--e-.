import React, { useState } from 'react';
import { Link, NavLink, Navigate, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ExternalLink,
  FileText,
  FolderTree,
  Image,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Palette,
  Settings,
  ShoppingCart,
  Sliders,
  Truck,
  UserCog,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';

const ADMIN_NAV = [
  { label: 'Dashboard', to: '/bw-admin', icon: LayoutDashboard, end: true },
  { label: 'Products', to: '/bw-admin/products', icon: Package },
  { label: 'Categories', to: '/bw-admin/categories', icon: FolderTree },
  { label: 'Hero Banners', to: '/bw-admin/hero', icon: Image },
  { label: 'Orders', to: '/bw-admin/orders', icon: ShoppingCart },
  { label: 'Branding', to: '/bw-admin/branding', icon: Palette },
  { label: 'Website Content', to: '/bw-admin/content', icon: FileText },
  {
    label: 'Checkout Settings',
    to: '/bw-admin/checkout-settings',
    icon: Sliders,
  },
  { label: 'Delivery Settings', to: '/bw-admin/delivery-settings', icon: Truck },
  { label: 'Website Settings', to: '/bw-admin/settings', icon: Settings },
  { label: 'Admin Profile', to: '/bw-admin/profile', icon: UserCog },
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { admin, loading, logout } = useAdminAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F6F8] flex items-center justify-center text-sm font-medium text-[#173568]">
        অ্যাডমিন সেশন যাচাই হচ্ছে...
      </div>
    );
  }

  if (!admin) {
    return <Navigate to="/bw-admin/login" replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate('/bw-admin/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
        <Link to="/bw-admin" className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-[#173568] text-white font-bold text-sm flex items-center justify-center">
            M
          </span>
          <div>
            <span className="font-bold text-base text-[#173568] block leading-none">
              MenStyle
            </span>
            <span className="text-[11px] text-slate-500">Admin Console</span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {ADMIN_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#173568] text-white shadow-xs'
                    : 'text-slate-700 hover:bg-[#EFF3FA] hover:text-[#173568]'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 space-y-1.5">
        <Link
          to="/"
          target="_blank"
          className="flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-semibold text-[#173568] bg-[#EFF3FA] hover:bg-[#E1E9F7]"
        >
          <span>View Storefront</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#181818] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#10264D]/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] h-full z-10">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Toggle sidebar"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#173568] hover:bg-[#EFF3FA]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-semibold text-slate-500">
              MenStyle Management
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/bw-admin/profile"
              className="text-right hover:opacity-80"
            >
              <p className="text-sm font-semibold text-[#181818] leading-tight">
                {admin.fullName}
              </p>
              <p className="text-[11px] text-slate-500">@{admin.username}</p>
            </Link>
          </div>
        </header>

        {admin.mustChangePassword && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-amber-900">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                নিরাপত্তার জন্য প্রোডাকশন চালুর আগে ডিফল্ট পাসওয়ার্ড পরিবর্তন করুন।
              </span>
            </div>
            <Link
              to="/bw-admin/profile"
              className="font-bold text-[#173568] underline"
            >
              পাসওয়ার্ড পরিবর্তন করুন →
            </Link>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
