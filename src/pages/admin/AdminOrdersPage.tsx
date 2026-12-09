import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Banknote,
  Eye,
  Printer,
  Save,
  Search,
} from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { apiFetch, formatBdt } from '../../lib/api';

const STATUS_OPTIONS = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
  'Returned',
];

export function AdminOrdersPage() {
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [paymentFilter, setPaymentFilter] = useState('ALL');

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['admin-orders', q, statusFilter, paymentFilter],
    queryFn: () => {
      const p = new URLSearchParams();
      if (q.trim()) p.set('q', q.trim());
      if (statusFilter !== 'ALL') p.set('status', statusFilter);
      if (paymentFilter !== 'ALL') p.set('paymentStatus', paymentFilter);
      return apiFetch<any[]>(`/api/admin/orders?${p.toString()}`);
    },
  });

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-[#181818]">Orders</h1>
          <p className="text-sm text-slate-500">
            ক্যাশ অন ডেলিভারি অর্ডার পরিচালনা, স্ট্যাটাস আপডেট ও পেমেন্ট সংগ্রহ
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-2xl border border-slate-200">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search order ref, phone, customer, district..."
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
          >
            <option value="ALL">All Statuses</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
          >
            <option value="ALL">All Payments</option>
            <option value="UNPAID">UNPAID (COD)</option>
            <option value="COLLECTED">COLLECTED</option>
          </select>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          {isLoading ? (
            <div className="p-8 text-center text-sm text-slate-500">
              লোড হচ্ছে...
            </div>
          ) : orders.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              কোনো অর্ডার পাওয়া যায়নি।
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F5F6F8] text-xs text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">Order Ref</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Address</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">COD Payment</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3 text-right">View</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-bold text-[#173568] tabular-nums">
                        {ord.orderReference}
                        <span className="block text-[11px] font-normal text-slate-400">
                          {new Date(ord.createdAt).toLocaleDateString('en-GB')}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{ord.customerName}</p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {ord.customerPhone}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 max-w-[200px]">
                        {ord.thana}, {ord.district}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {ord.items?.length || 0} items
                      </td>
                      <td className="px-4 py-3 font-semibold text-xs">
                        {ord.orderStatus}
                      </td>
                      <td className="px-4 py-3 text-xs font-bold">
                        {ord.paymentStatus === 'COLLECTED' ? (
                          <span className="text-emerald-700">COLLECTED</span>
                        ) : (
                          <span className="text-amber-700">UNPAID</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums">
                        {formatBdt(ord.grandTotalBdt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          to={`/bw-admin/orders/${ord.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EFF3FA] text-[#173568] text-xs font-semibold"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Manage
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}

export function AdminOrderDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const { data: order, isLoading } = useQuery({
    queryKey: ['admin-order', id],
    queryFn: () => apiFetch<any>(`/api/admin/orders/${id}`),
    enabled: Boolean(id),
  });

  const [orderStatus, setOrderStatus] = useState('Pending');
  const [paymentStatus, setPaymentStatus] = useState('UNPAID');
  const [internalNote, setInternalNote] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (order) {
      setOrderStatus(order.orderStatus);
      setPaymentStatus(order.paymentStatus);
      setInternalNote(order.internalNote || '');
    }
  }, [order]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiFetch(`/api/admin/orders/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          orderStatus,
          paymentStatus,
          internalNote,
          statusNote,
        }),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-order', id] }),
        queryClient.invalidateQueries({ queryKey: ['admin-orders'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
      ]);
      setStatusNote('');
    } finally {
      setSaving(false);
    }
  };

  if (isLoading || !order) {
    return (
      <AdminLayout>
        <div className="p-8 text-center text-sm text-slate-500">
          লোড হচ্ছে...
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-3">
            <Link
              to="/bw-admin/orders"
              className="w-9 h-9 rounded-xl bg-white border border-slate-200 inline-flex items-center justify-center"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-[#181818] tabular-nums">
                Order {order.orderReference}
              </h1>
              <p className="text-xs text-slate-500">
                Placed on {new Date(order.createdAt).toLocaleString()}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-300 text-sm font-semibold hover:bg-slate-50"
          >
            <Printer className="w-4 h-4" />
            Print Invoice
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-5">
            {/* Customer & Delivery Info */}
            <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs font-bold uppercase text-slate-400 mb-1">
                  Customer
                </p>
                <p className="font-bold text-[#181818]">{order.customerName}</p>
                <p className="text-slate-600 tabular-nums">
                  {order.customerPhone}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-slate-400 mb-1">
                  Delivery Address
                </p>
                <p className="text-slate-700">{order.fullAddress}</p>
                <p className="text-slate-600">
                  {order.thana}, {order.district}
                </p>
                {order.orderNote && (
                  <p className="text-xs text-amber-700 mt-1">
                    Note: {order.orderNote}
                  </p>
                )}
              </div>
            </div>

            {/* Order Items */}
            <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
              <h2 className="font-bold text-base text-[#173568]">
                Order Items
              </h2>
              <div className="divide-y divide-slate-100">
                {order.items?.map((it: any) => (
                  <div
                    key={it.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={it.productImageUrl}
                        alt={it.productNameBn}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-xl object-cover bg-slate-100"
                      />
                      <div>
                        <p className="font-semibold text-sm">
                          {it.productNameBn}
                        </p>
                        <p className="text-xs text-slate-500">
                          SKU: {it.sku} · Size: {it.size} · Color:{' '}
                          {it.colorName}
                        </p>
                      </div>
                    </div>
                    <div className="text-right tabular-nums text-sm">
                      <p className="text-slate-500">
                        {formatBdt(it.unitPriceBdt)} × {it.quantity}
                      </p>
                      <p className="font-bold text-[#173568]">
                        {formatBdt(it.subtotalBdt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-slate-200 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">Subtotal</span>
                  <span className="tabular-nums font-semibold">
                    {formatBdt(order.subtotalBdt)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Delivery Charge</span>
                  <span className="tabular-nums font-semibold">
                    {formatBdt(order.deliveryChargeBdt)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-[#173568] pt-2 border-t border-slate-100">
                  <span>Grand Total (COD)</span>
                  <span className="tabular-nums">
                    {formatBdt(order.grandTotalBdt)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Status & COD Payment Controls */}
          <div className="lg:col-span-4 space-y-5 print:hidden">
            <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-4">
              <h2 className="font-bold text-base text-[#173568]">
                Update Status & COD Payment
              </h2>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Order Status
                </label>
                <select
                  value={orderStatus}
                  onChange={(e) => setOrderStatus(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  COD Payment Status
                </label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="UNPAID">UNPAID (Not Collected Yet)</option>
                  <option value="COLLECTED">
                    COLLECTED (Cash Received)
                  </option>
                  <option value="REFUNDED">REFUNDED</option>
                </select>
              </div>

              {paymentStatus !== 'COLLECTED' && (
                <button
                  type="button"
                  onClick={() => setPaymentStatus('COLLECTED')}
                  className="w-full py-2 px-3 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-emerald-100"
                >
                  <Banknote className="w-4 h-4" />
                  Mark COD Payment Collected
                </button>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Status Change Note (Customer-visible on Track Order)
                </label>
                <input
                  type="text"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Optional status update note..."
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Internal Admin Note
                </label>
                <textarea
                  rows={3}
                  value={internalNote}
                  onChange={(e) => setInternalNote(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="w-full py-3 rounded-xl bg-[#173568] hover:bg-[#10264D] text-white font-bold text-sm inline-flex items-center justify-center gap-2"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Updating...' : 'Save Order Changes'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
