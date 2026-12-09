import React, { Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StorefrontLayout } from './components/storefront/StorefrontLayout';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { StoreProvider } from './context/StoreContext';
import { HomePage } from './pages/storefront/HomePage';
import { CatalogPage } from './pages/storefront/CatalogPage';
import { ProductDetailPage } from './pages/storefront/ProductDetailPage';
import { CartPage } from './pages/storefront/CartPage';
import { WishlistPage } from './pages/storefront/WishlistPage';
import { CheckoutPage } from './pages/storefront/CheckoutPage';
import { OrderSuccessPage } from './pages/storefront/OrderSuccessPage';
import { TrackOrderPage } from './pages/storefront/TrackOrderPage';
import { AccountPage } from './pages/storefront/AccountPage';
import {
  AboutPage,
  ContactPage,
  NotFoundPage,
} from './pages/storefront/StaticPages';

// Code-split admin dashboard routes for fast storefront initial load
const AdminLoginPage = React.lazy(() =>
  import('./pages/admin/AdminLoginPage').then((m) => ({
    default: m.AdminLoginPage,
  }))
);
const AdminDashboardPage = React.lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  }))
);
const AdminProductsPage = React.lazy(() =>
  import('./pages/admin/AdminProductsPage').then((m) => ({
    default: m.AdminProductsPage,
  }))
);
const AdminProductFormPage = React.lazy(() =>
  import('./pages/admin/AdminProductFormPage').then((m) => ({
    default: m.AdminProductFormPage,
  }))
);
const AdminCategoriesPage = React.lazy(() =>
  import('./pages/admin/AdminCategoriesPage').then((m) => ({
    default: m.AdminCategoriesPage,
  }))
);
const AdminHeroPage = React.lazy(() =>
  import('./pages/admin/AdminHeroPage').then((m) => ({
    default: m.AdminHeroPage,
  }))
);
const AdminBrandingPage = React.lazy(() =>
  import('./pages/admin/AdminBrandingPage').then((m) => ({
    default: m.AdminBrandingPage,
  }))
);
const AdminOrdersPage = React.lazy(() =>
  import('./pages/admin/AdminOrdersPage').then((m) => ({
    default: m.AdminOrdersPage,
  }))
);
const AdminOrderDetailPage = React.lazy(() =>
  import('./pages/admin/AdminOrdersPage').then((m) => ({
    default: m.AdminOrderDetailPage,
  }))
);
const AdminSettingsPage = React.lazy(() =>
  import('./pages/admin/AdminSettingsPage').then((m) => ({
    default: m.AdminSettingsPage,
  }))
);
const AdminProfilePage = React.lazy(() =>
  import('./pages/admin/AdminProfilePage').then((m) => ({
    default: m.AdminProfilePage,
  }))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const AdminFallback = (
  <div className="min-h-screen bg-[#F5F6F8] flex items-center justify-center text-sm font-medium text-[#173568]">
    লোড হচ্ছে...
  </div>
);

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <StoreProvider>
          <AdminAuthProvider>
            <Suspense fallback={AdminFallback}>
              <Routes>
                {/* Public Storefront Routes */}
                <Route
                  path="/"
                  element={
                    <StorefrontLayout>
                      <HomePage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/products"
                  element={
                    <StorefrontLayout>
                      <CatalogPage mode="all" />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/products/:slug"
                  element={
                    <StorefrontLayout>
                      <ProductDetailPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/categories"
                  element={
                    <StorefrontLayout>
                      <CatalogPage mode="categories" />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/category/:slug"
                  element={
                    <StorefrontLayout>
                      <CatalogPage mode="category" />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/offers"
                  element={
                    <StorefrontLayout>
                      <CatalogPage mode="offers" />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/wishlist"
                  element={
                    <StorefrontLayout>
                      <WishlistPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/cart"
                  element={
                    <StorefrontLayout>
                      <CartPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/checkout"
                  element={
                    <StorefrontLayout>
                      <CheckoutPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/order-success/:reference"
                  element={
                    <StorefrontLayout>
                      <OrderSuccessPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/track-order"
                  element={
                    <StorefrontLayout>
                      <TrackOrderPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/account"
                  element={
                    <StorefrontLayout>
                      <AccountPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/about"
                  element={
                    <StorefrontLayout>
                      <AboutPage />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/contact"
                  element={
                    <StorefrontLayout>
                      <ContactPage />
                    </StorefrontLayout>
                  }
                />

                {/* Admin Dashboard Routes */}
                <Route path="/bw-admin/login" element={<AdminLoginPage />} />
                <Route path="/bw-admin" element={<AdminDashboardPage />} />
                <Route
                  path="/bw-admin/products"
                  element={<AdminProductsPage />}
                />
                <Route
                  path="/bw-admin/products/new"
                  element={<AdminProductFormPage />}
                />
                <Route
                  path="/bw-admin/products/:id/edit"
                  element={<AdminProductFormPage />}
                />
                <Route
                  path="/bw-admin/categories"
                  element={<AdminCategoriesPage />}
                />
                <Route path="/bw-admin/hero" element={<AdminHeroPage />} />
                <Route
                  path="/bw-admin/branding"
                  element={<AdminBrandingPage />}
                />
                <Route path="/bw-admin/orders" element={<AdminOrdersPage />} />
                <Route
                  path="/bw-admin/orders/:id"
                  element={<AdminOrderDetailPage />}
                />
                <Route
                  path="/bw-admin/content"
                  element={<AdminSettingsPage section="content" />}
                />
                <Route
                  path="/bw-admin/checkout-settings"
                  element={<AdminSettingsPage section="checkout" />}
                />
                <Route
                  path="/bw-admin/delivery-settings"
                  element={<AdminSettingsPage section="delivery" />}
                />
                <Route
                  path="/bw-admin/settings"
                  element={<AdminSettingsPage section="all" />}
                />
                <Route
                  path="/bw-admin/profile"
                  element={<AdminProfilePage />}
                />

                {/* 404 Fallback */}
                <Route
                  path="*"
                  element={
                    <StorefrontLayout>
                      <NotFoundPage />
                    </StorefrontLayout>
                  }
                />
              </Routes>
            </Suspense>
          </AdminAuthProvider>
        </StoreProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
