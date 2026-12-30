import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, XCircle } from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { orderApi } from '../api/services';
import { Navbar } from '../components/Navbar';
import { useMarket } from '../context/MarketContext';
import type { Order, OrderStatus, PageResponse } from '../types/api';
import { formatDateTime, formatINR } from '../utils/format';

const STATUS_TABS: Array<{ label: string; value?: OrderStatus }> = [
  { label: 'All Orders' },
  { label: 'Pending', value: 'PENDING' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Cancelled', value: 'CANCELLED' },
  { label: 'Rejected', value: 'REJECTED' },
];

export function OrdersPage() {
  const { tradeRevision, notify, bumpTradeRevision } = useMarket();

  const [statusFilter, setStatusFilter] = useState<OrderStatus | undefined>(undefined);
  const [page, setPage] = useState(0);
  const [ordersPage, setOrdersPage] = useState<PageResponse<Order> | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await orderApi.getOrders({ status: statusFilter, page, size: 12 });
      setOrdersPage(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to fetch orders.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders, tradeRevision]);

  const handleCancel = async (order: Order) => {
    setError(null);
    setFeedback(null);
    setCancellingId(order.id);
    try {
      const cancelled = await orderApi.cancelOrder(order.id);
      const msg = `Cancelled order ${cancelled.orderNumber}. Reserved funds released.`;
      setFeedback(msg);
      notify('Order Cancelled', msg, 'info');
      bumpTradeRevision();
      await loadOrders();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to cancel order.'));
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="hero-gradient mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6 text-white shadow-hero">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Order Book</h1>
            <p className="mt-1 text-sm text-indigo-100/90">
              View pending limit orders, executed market/limit orders, cancellations, and rejection reasons.
            </p>
          </div>
          <Link
            to="/market"
            className="rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-indigo-950 shadow-md transition hover:-translate-y-0.5 hover:bg-indigo-50"
          >
            Place New Order
          </Link>
        </header>

        {/* Status Filter Tabs */}
        <div className="mb-5 flex flex-wrap gap-2">
          {STATUS_TABS.map((t) => (
            <button
              key={t.label}
              onClick={() => {
                setStatusFilter(t.value);
                setPage(0);
              }}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                statusFilter === t.value
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-indigo-50/60'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {feedback && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        <div className="card-elevated overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Type / Side</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3 text-right">Price / Exec</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading && !ordersPage ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                      Loading orders...
                    </td>
                  </tr>
                ) : ordersPage && ordersPage.content.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                      No orders found for this filter.
                    </td>
                  </tr>
                ) : (
                  ordersPage?.content.map((order) => (
                    <tr key={order.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <p className="font-mono text-xs font-semibold text-slate-800">{order.orderNumber}</p>
                        <p className="text-[11px] text-slate-400">{formatDateTime(order.createdAt)}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <Link
                          to={`/market/${order.stockSymbol}`}
                          className="font-bold text-slate-900 hover:text-orange-600"
                        >
                          {order.stockSymbol}
                        </Link>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`mr-1.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            order.side === 'BUY' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {order.side}
                        </span>
                        <span className="text-xs text-slate-600">{order.type}</span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-medium text-slate-800">
                        {order.executedQuantity}/{order.quantity}
                      </td>
                      <td className="px-4 py-3.5 text-right text-xs">
                        <p className="font-semibold text-slate-900">
                          {formatINR(order.executionPrice ?? order.price)}
                        </p>
                        {order.executionPrice && order.executionPrice !== order.price && (
                          <p className="text-slate-400">Limit {formatINR(order.price)}</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-slate-900">
                        {formatINR(order.totalAmount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            order.status === 'COMPLETED'
                              ? 'bg-emerald-100 text-emerald-700'
                              : order.status === 'PENDING'
                                ? 'bg-amber-100 text-amber-800'
                                : order.status === 'REJECTED'
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {order.status}
                        </span>
                        {order.rejectionReason && (
                          <p className="mt-1 max-w-xs text-[11px] text-rose-600">{order.rejectionReason}</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {order.status === 'PENDING' && (
                          <button
                            onClick={() => handleCancel(order)}
                            disabled={cancellingId === order.id}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            {cancellingId === order.id ? 'Cancelling...' : 'Cancel'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {ordersPage && ordersPage.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
              <span>
                Page {ordersPage.number + 1} of {ordersPage.totalPages} ({ordersPage.totalElements} orders)
              </span>
              <div className="flex gap-2">
                <button
                  disabled={ordersPage.first}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1 font-medium disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  disabled={ordersPage.last}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1 font-medium disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
