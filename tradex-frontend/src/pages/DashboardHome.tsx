import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Bot,
  Briefcase,
  ClipboardList,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Wallet as WalletIcon,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useMarket } from '../context/MarketContext';
import { orderApi, portfolioApi, walletApi } from '../api/services';
import type { Holding, Order, PortfolioSummary, Wallet } from '../types/api';
import { formatDateTime, formatINR, formatPercent, pnlColorClass } from '../utils/format';

export function DashboardHome() {
  const { user } = useAuth();
  const { stocksList, tickDirections, tradeRevision, openOrderModal } = useMarket();

  const [summary, setSummary] = useState<PortfolioSummary | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    try {
      const [sumData, walletData, holdingsData, ordersPage] = await Promise.all([
        portfolioApi.getSummary(),
        walletApi.getWallet(),
        portfolioApi.getHoldings(),
        orderApi.getOrders({ page: 0, size: 5 }),
      ]);
      setSummary(sumData);
      setWallet(walletData);
      setHoldings(holdingsData);
      setRecentOrders(ordersPage.content);
    } catch {
      // Errors handled gracefully by individual views if backend restarts
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard, tradeRevision]);

  const topMovers = [...stocksList]
    .sort((a, b) => Math.abs(b.changePercentage) - Math.abs(a.changePercentage))
    .slice(0, 6);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-600">
              Paper Trading Terminal (Simulated Market)
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              Welcome back, {user?.fullName}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={loadDashboard}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            <Link
              to="/market"
              className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-700"
            >
              Explore Market
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/ai"
              className="inline-flex items-center gap-1.5 rounded-lg border border-purple-200 bg-purple-50 px-3.5 py-2 text-xs font-semibold text-purple-700 hover:bg-purple-100"
            >
              <Bot className="h-3.5 w-3.5" />
              AI Analyst
            </Link>
          </div>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Total Account Value</span>
              <Briefcase className="h-4 w-4 text-orange-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {loading ? '...' : formatINR(summary?.totalAccountValue)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Holdings ({summary?.holdingsCount ?? 0}) + Wallet
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Available Virtual Cash</span>
              <WalletIcon className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {loading ? '...' : formatINR(wallet?.availableBalance)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Reserved: {formatINR(wallet?.reservedBalance)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Portfolio Valuation</span>
              <TrendingUp className="h-4 w-4 text-blue-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {loading ? '...' : formatINR(summary?.currentPortfolioValue)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Invested: {formatINR(summary?.totalInvestedValue)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Unrealized P&amp;L</span>
              {(summary?.totalUnrealizedPnL ?? 0) >= 0 ? (
                <TrendingUp className="h-4 w-4 text-emerald-600" />
              ) : (
                <TrendingDown className="h-4 w-4 text-rose-600" />
              )}
            </div>
            <p className={`mt-2 text-2xl font-bold ${pnlColorClass(summary?.totalUnrealizedPnL)}`}>
              {loading ? '...' : formatINR(summary?.totalUnrealizedPnL, true)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {formatPercent(summary?.totalUnrealizedPnLPercentage)} • Realized:{' '}
              <span className={pnlColorClass(summary?.totalRealizedPnL)}>
                {formatINR(summary?.totalRealizedPnL, true)}
              </span>
            </p>
          </div>
        </div>

        {/* Live Simulated Market Movers */}
        <section className="mt-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Live Market Watch</h2>
            <Link to="/market" className="text-xs font-semibold text-orange-600 hover:underline">
              View All Stocks →
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {topMovers.map((stock) => {
              const dir = tickDirections[stock.symbol];
              const isPos = stock.changePercentage >= 0;
              return (
                <div
                  key={stock.symbol}
                  className={`rounded-2xl border bg-white p-4 shadow-sm transition ${
                    dir === 'up'
                      ? 'border-emerald-300'
                      : dir === 'down'
                        ? 'border-rose-300'
                        : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <Link
                        to={`/market/${stock.symbol}`}
                        className="text-base font-bold text-slate-900 hover:text-orange-600"
                      >
                        {stock.symbol}
                      </Link>
                      <p className="text-xs text-slate-500 line-clamp-1">{stock.companyName}</p>
                    </div>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      {stock.sector}
                    </span>
                  </div>

                  <div className="mt-3 flex items-end justify-between">
                    <div>
                      <p className="text-lg font-bold text-slate-900">{formatINR(stock.currentPrice)}</p>
                      <p className={`text-xs font-semibold ${isPos ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {formatINR(stock.changeAmount, true)} ({formatPercent(stock.changePercentage)})
                      </p>
                    </div>

                    <button
                      onClick={() => openOrderModal(stock.symbol, 'BUY')}
                      className="rounded-lg bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700 hover:bg-orange-100"
                    >
                      Trade
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bottom Split: Top Holdings & Recent Orders */}
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Your Active Holdings</h2>
              <Link to="/portfolio" className="text-xs font-semibold text-orange-600 hover:underline">
                Full Portfolio →
              </Link>
            </div>

            {holdings.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                No holdings yet. Visit{' '}
                <Link to="/market" className="font-semibold text-orange-600 hover:underline">
                  Market
                </Link>{' '}
                to place your first paper trade!
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {holdings.slice(0, 5).map((h) => (
                  <div key={h.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <Link
                        to={`/market/${h.stockSymbol}`}
                        className="font-semibold text-slate-900 hover:text-orange-600"
                      >
                        {h.stockSymbol}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {h.quantity} sh • Avg {formatINR(h.averageBuyPrice)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-slate-900">{formatINR(h.currentValue)}</p>
                      <p className={`text-xs font-semibold ${pnlColorClass(h.unrealizedPnL)}`}>
                        {formatINR(h.unrealizedPnL, true)} ({formatPercent(h.unrealizedPnLPercentage)})
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-slate-500" />
                <h2 className="text-base font-bold text-slate-900">Recent Orders</h2>
              </div>
              <Link to="/orders" className="text-xs font-semibold text-orange-600 hover:underline">
                Order Book →
              </Link>
            </div>

            {recentOrders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                No orders placed yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentOrders.map((o) => (
                  <div key={o.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            o.side === 'BUY' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {o.side}
                        </span>
                        <span className="font-semibold text-slate-900">{o.stockSymbol}</span>
                        <span className="text-xs text-slate-500">
                          {o.quantity} @ {formatINR(o.executionPrice ?? o.price)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {o.orderNumber} • {formatDateTime(o.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        o.status === 'COMPLETED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : o.status === 'PENDING'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {o.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
