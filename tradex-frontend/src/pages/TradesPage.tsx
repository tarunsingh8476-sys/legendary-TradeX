import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { tradeApi } from '../api/services';
import { Navbar } from '../components/Navbar';
import { useMarket } from '../context/MarketContext';
import type { PageResponse, Trade } from '../types/api';
import { formatDateTime, formatINR, pnlColorClass } from '../utils/format';

export function TradesPage() {
  const { tradeRevision } = useMarket();

  const [page, setPage] = useState(0);
  const [tradesPage, setTradesPage] = useState<PageResponse<Trade> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTrades = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await tradeApi.getTrades(page, 15);
      setTradesPage(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load executed trades.'));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadTrades();
  }, [loadTrades, tradeRevision]);

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="hero-gradient hero-mesh mb-6 overflow-hidden rounded-3xl p-6 text-white">
          <h1 className="text-2xl font-extrabold tracking-tight">Executed Trade History</h1>
          <p className="mt-1 text-sm text-white/85">
            Completed buy and sell trade receipts with realized P&amp;L summaries.
          </p>
        </header>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="card-elevated overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Trade #</th>
                  <th className="px-4 py-3">Order #</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Side</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3 text-right">Exec Price</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Realized P&amp;L</th>
                  <th className="px-4 py-3 text-right">Executed At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading && !tradesPage ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center text-slate-500">
                      Loading trades...
                    </td>
                  </tr>
                ) : tradesPage && tradesPage.content.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center text-slate-500">
                      No executed trades yet.
                    </td>
                  </tr>
                ) : (
                  tradesPage?.content.map((trade) => (
                    <tr key={trade.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                        {trade.tradeNumber}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">{trade.orderNumber}</td>
                      <td className="px-4 py-3">
                        <Link
                          to={`/market/${trade.stockSymbol}`}
                          className="font-bold text-slate-900 hover:text-orange-600"
                        >
                          {trade.stockSymbol}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                            trade.side === 'BUY' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {trade.side}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-800">{trade.quantity}</td>
                      <td className="px-4 py-3 text-right font-medium text-slate-900">
                        {formatINR(trade.executionPrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">
                        {formatINR(trade.totalAmount)}
                      </td>
                      <td className={`px-4 py-3 text-right font-semibold ${pnlColorClass(trade.realizedPnL)}`}>
                        {trade.side === 'SELL' ? formatINR(trade.realizedPnL, true) : '—'}
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-slate-500">
                        {formatDateTime(trade.executedAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {tradesPage && tradesPage.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
              <span>
                Page {tradesPage.number + 1} of {tradesPage.totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  disabled={tradesPage.first}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1 font-medium disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  disabled={tradesPage.last}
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
