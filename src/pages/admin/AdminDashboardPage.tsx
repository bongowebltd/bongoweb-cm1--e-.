import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  Clock,
  FolderTree,
  Package,
  Plus,
  ShoppingCart,
} from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { apiFetch, formatBdt } from '../../lib/api';

export function AdminDashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => apiFetch<any>('/api/admin/dashboard'),
  });

  const stats = data?.stats || {};

  const KPI_CARDS = [
    {
      label: 'Total Products',
      value: stats.totalProducts ?? 0,
      icon: Package,
    },
    {
      label: 'Active Products',
      value: stats.activeProducts ?? 0,
      icon: CheckCircle2,
    },
    {
      label: 'Total Categories',
      value: stats.totalCategories ?? 0,
      icon: FolderTree,
    },
    {
      label: 'Total Orders',
      value: stats.totalOrders ?? 0,
      icon: ShoppingCart,
    },
    {
      label: 'Pending Orders',
      value: stats.pendingOrders ?? 0,
      icon: Clock,
    },
    {
      label: 'Delivered Orders',
      value: stats.deliveredOrders ?? 0,
      icon: CheckCircle2,
    },
    {
      label: 'Collected COD Revenue',
      value: formatBdt(stats.collectedCodRevenueBdt ?? 0),
      icon: Banknote,
      highlight: true,
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Top Header + Quick Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#181818]">
              Dashboard Overview
            </h1>
            <p className="text-sm text-slate-500">
              MenStyle স্টোরফ্রন্ট, অর্ডার ও ইনভেন্টরির রিয়েল-টাইম পরিসংখ্যান
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/bw-admin/products/new"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#173568] hover:bg-[#10264D] text-white text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              Add Product
            </Link>
            <Link
              to="/bw-admin/orders"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-[#181818] text-sm font-semibold"
            >
              Manage Orders
            </Link>
          </div>
        </div>

        {/* KPI Grid */}
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 7 }).map((_, i) => (
              <div
                key={i}
                className="h-24 rounded-2xl bg-white border border-slate-200 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {KPI_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className={`p-4 sm:p-5 rounded-2xl border ${
                    card.highlight
                      ? 'bg-[#173568] text-white border-[#173568]'
                      : 'bg-white text-[#181818] border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className={`text-xs font-semibold ${
                        card.highlight ? 'text-blue-100' : 'text-slate-500'
                      }`}
                    >
                      {card.label}
                    </span>
                    <Icon
                      className={`w-4 h-4 ${
                        card.highlight ? 'text-blue-200' : 'text-[#173568]'
                      }`}
                    />
                  </div>
                  <p className="text-2xl font-bold tabular-nums">
                    {card.value}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* Recent Orders + Low Stock */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-bold text-base text-[#181818]">
                Recent Orders
              </h2>
              <Link
                to="/bw-admin/orders"
                className="text-xs font-semibold text-[#173568] hover:underline"
              >
                View All →
              </Link>
            </div>
            {!data?.recentOrders?.length ? (
              <div className="p-8 text-center text-sm text-slate-500">
                এখনো কোনো অর্ডার আসেনি।
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#F5F6F8] text-xs text-slate-600 uppercase">
                    <tr>
                      <th className="px-4 py-3">Order Ref</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Payment</th>
                      <th className="px-4 py-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.recentOrders.map((ord: any) => (
                      <tr key={ord.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-semibold text-[#173568] tabular-nums">
                          <Link
                            to={`/bw-admin/orders/${ord.id}`}
                            className="hover:underline"
                          >
                            {ord.orderReference}
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-[#181818]">
                            {ord.customerName}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {ord.customerPhone}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-medium">
                          {ord.orderStatus}
                        </td>
                        <td className="px-4 py-3 text-xs font-semibold">
                          {ord.paymentStatus === 'COLLECTED' ? (
                            <span className="text-emerald-700">COLLECTED</span>
                          ) : (
                            <span className="text-amber-700">UNPAID (COD)</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-bold tabular-nums">
                          {formatBdt(ord.grandTotalBdt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#173568]" />
              <h2 className="font-bold text-base text-[#181818]">
                Low Stock Alerts
              </h2>
            </div>
            {!data?.lowStockVariants?.length ? (
              <div className="p-6 text-center text-sm text-slate-500">
                সব ভ্যারিয়েন্টে পর্যাপ্ত স্টক রয়েছে।
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.lowStockVariants.map((v: any) => (
                  <div
                    key={v.variantId}
                    className="px-5 py-3 flex items-center justify-between gap-2 text-sm"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/bw-admin/products/${v.productId}/edit`}
                        className="font-semibold text-[#181818] hover:text-[#173568] truncate block"
                      >
                        {v.productNameBn}
                      </Link>
                      <p className="text-xs text-slate-500">
                        Size {v.size} · {v.colorName}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 text-xs font-bold tabular-nums shrink-0">
                      {v.quantity} left
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
