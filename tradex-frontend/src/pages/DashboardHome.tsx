import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Bot,
  Briefcase,
  ClipboardList,
  RefreshCw,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet as WalletIcon,
} from 'lucide-react';
import { AllocationRing } from '../components/AllocationRing';
import { Navbar } from '../components/Navbar';
import { Sparkline } from '../components/Sparkline';
import { StockAvatar } from '../components/StockAvatar';
import { useAuth } from '../context/AuthContext';
import { useMarket } from '../context/MarketContext';
import { orderApi, portfolioApi, walletApi } from '../api/services';
import type { Holding, Order, PortfolioSummary, Wallet } from '../types/api';
import { formatDateTime, formatINR, formatPercent, pnlColorClass } from '../utils/format';

export function DashboardHome() {
  const { user } = useAuth();
  const { stocksList, priceHistory, tickDirections, tradeRevision, openOrderModal } = useMarket();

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

  const advancers = stocksList.filter((s) => s.changePercentage >= 0).length;
  const decliners = Math.max(0, stocksList.length - advancers);
  const advancePct = stocksList.length > 0 ? Math.round((advancers / stocksList.length) * 100) : 50;

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Signature Terminal Hero Banner */}
        <header className="hero-gradient hero-mesh relative mb-7 overflow-hidden rounded-3xl p-6 text-white sm:p-8">
          <svg
            className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 opacity-20"
            viewBox="0 0 240 240"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="120" cy="120" r="105" stroke="white" strokeWidth="1" strokeDasharray="5 6" />
            <polygon points="120,25 202,72 202,168 120,215 38,168 38,72" stroke="white" strokeWidth="1" />
          </svg>
          <div className="relative flex flex-wrap items-center justify-between gap-5">
            <div>
              <span className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white/95">
                <Sparkles className="h-3 w-3 text-amber-300" />
                Paper Trading Workspace • Simulated Market
              </span>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
                Welcome back, {user?.fullName}
              </h1>
              <p className="mt-1 text-sm text-white/85">
                Monitor live market moves, manage limit targets, and review your portfolio allocation.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={loadDashboard}
                className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </button>
              <Link
                to="/ai"
                className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"
              >
                <Bot className="h-3.5 w-3.5 text-amber-300" />
                AI Analyst
              </Link>
              <Link
                to="/market"
                className="hero-cta-primary px-4 py-2.5 text-xs"
              >
                Explore Market
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </header>

        {/* Summary KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card-elevated border-t-4 border-t-indigo-600 p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Total Account Value</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <Briefcase className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2.5 font-mono text-2xl font-extrabold tabular-nums text-slate-900">
              {loading ? <span className="skeleton-shimmer inline-block h-7 w-32 rounded-lg align-middle" /> : formatINR(summary?.totalAccountValue)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Holdings ({summary?.holdingsCount ?? 0}) + Wallet
            </p>
          </div>

          <div className="card-elevated border-t-4 border-t-emerald-500 p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Available Virtual Cash</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <WalletIcon className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2.5 font-mono text-2xl font-extrabold tabular-nums text-slate-900">
              {loading ? <span className="skeleton-shimmer inline-block h-7 w-32 rounded-lg align-middle" /> : formatINR(wallet?.availableBalance)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Reserved: <span className="font-mono font-semibold text-slate-700">{formatINR(wallet?.reservedBalance)}</span>
            </p>
          </div>

          <div className="card-elevated border-t-4 border-t-blue-500 p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Portfolio Valuation</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <TrendingUp className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2.5 font-mono text-2xl font-extrabold tabular-nums text-slate-900">
              {loading ? <span className="skeleton-shimmer inline-block h-7 w-32 rounded-lg align-middle" /> : formatINR(summary?.currentPortfolioValue)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Invested: <span className="font-mono font-semibold text-slate-700">{formatINR(summary?.totalInvestedValue)}</span>
            </p>
          </div>

          <div
            className={`card-elevated border-t-4 p-5 ${
              (summary?.totalUnrealizedPnL ?? 0) >= 0 ? 'border-t-emerald-600' : 'border-t-rose-500'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Unrealized P&amp;L</span>
              {(summary?.totalUnrealizedPnL ?? 0) >= 0 ? (
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <TrendingUp className="h-4 w-4" />
                </span>
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                  <TrendingDown className="h-4 w-4" />
                </span>
              )}
            </div>
            <p className={`mt-2.5 font-mono text-2xl font-extrabold tabular-nums ${pnlColorClass(summary?.totalUnrealizedPnL)}`}>
              {loading ? <span className="skeleton-shimmer inline-block h-7 w-28 rounded-lg align-middle" /> : formatINR(summary?.totalUnrealizedPnL, true)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {formatPercent(summary?.totalUnrealizedPnLPercentage)} • Realized:{' '}
              <span className={`font-mono font-semibold ${pnlColorClass(summary?.totalRealizedPnL)}`}>
                {formatINR(summary?.totalRealizedPnL, true)}
              </span>
            </p>
          </div>
        </div>

        {/* Visual Allocation & Market Breadth Strip */}
        <section className="mt-6 grid gap-4 lg:grid-cols-12">
          <div className="card-elevated flex items-center gap-5 p-5 lg:col-span-5">
            <AllocationRing
              invested={Number(summary?.currentPortfolioValue ?? 0)}
              cash={Number(wallet?.availableBalance ?? 0)}
              size={92}
            />
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Capital Allocation
              </p>
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                  <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
                  Invested Equity
                </span>
                <span className="font-mono font-bold text-slate-900">
                  {formatINR(summary?.currentPortfolioValue)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  Available Cash
                </span>
                <span className="font-mono font-bold text-slate-900">
                  {formatINR(wallet?.availableBalance)}
                </span>
              </div>
            </div>
          </div>

          <div className="card-elevated flex flex-col justify-center p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Simulated Market Breadth
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Live ratio of advancing vs declining equities across TradeX
                </p>
              </div>
              <div className="flex items-center gap-3 font-mono text-xs font-bold">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700">
                  ▲ {advancers} Advancing
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-rose-700">
                  ▼ {decliners} Declining
                </span>
              </div>
            </div>
            <div className="mt-3.5 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-l-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                style={{ width: `${advancePct}%` }}
              />
              <div
                className="h-full rounded-r-full bg-gradient-to-r from-rose-400 to-rose-500 transition-all duration-500"
                style={{ width: `${100 - advancePct}%` }}
              />
            </div>
          </div>
        </section>

        {/* Live Simulated Market Movers */}
        <section className="mt-8">
          <div className="mb-3.5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Live Market Watch</h2>
              <p className="text-xs text-slate-500">Top simulated movers updating automatically</p>
            </div>
            <Link to="/market" className="text-xs font-bold text-indigo-600 hover:text-indigo-700 hover:underline">
              View All Stocks →
            </Link>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {topMovers.map((stock) => {
              const dir = tickDirections[stock.symbol];
              const isPos = stock.changePercentage >= 0;
              const historyValues = (priceHistory[stock.symbol] || []).map((pt) => pt.price);
              return (
                <div
                  key={stock.symbol}
                  className={`card-interactive p-4 ${
                    dir === 'up'
                      ? 'border-emerald-300 ring-2 ring-emerald-500/15'
                      : dir === 'down'
                        ? 'border-rose-300 ring-2 ring-rose-500/15'
                        : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <StockAvatar symbol={stock.symbol} sector={stock.sector} size="md" />
                      <div className="min-w-0">
                        <Link
                          to={`/market/${stock.symbol}`}
                          className="text-base font-extrabold text-slate-900 transition hover:text-indigo-600"
                        >
                          {stock.symbol}
                        </Link>
                        <p className="text-xs text-slate-500 line-clamp-1">{stock.companyName}</p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                      {stock.sector}
                    </span>
                  </div>

                  <div className="mt-4 flex items-end justify-between gap-2">
                    <div>
                      <p className="font-mono text-lg font-bold tabular-nums text-slate-900">
                        {formatINR(stock.currentPrice)}
                      </p>
                      <p className={`font-mono text-xs font-semibold tabular-nums ${isPos ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {formatINR(stock.changeAmount, true)} ({formatPercent(stock.changePercentage)})
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <Sparkline values={historyValues} positive={isPos} width={84} height={24} />
                      <button
                        onClick={() => openOrderModal(stock.symbol, 'BUY')}
                        className="rounded-xl bg-indigo-50 px-3.5 py-1.5 text-xs font-bold text-indigo-700 ring-1 ring-indigo-200/70 transition hover:bg-indigo-600 hover:text-white"
                      >
                        Trade
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bottom Split: Top Holdings & Recent Orders */}
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="card-elevated p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Your Active Holdings</h2>
              <Link to="/portfolio" className="text-xs font-bold text-indigo-600 hover:underline">
                Full Portfolio →
              </Link>
            </div>

            {holdings.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-slate-500">
                No holdings yet. Visit{' '}
                <Link to="/market" className="font-bold text-indigo-600 hover:underline">
                  Market
                </Link>{' '}
                to place your first paper trade!
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {holdings.slice(0, 5).map((h) => (
                  <div key={h.id} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <Link
                        to={`/market/${h.stockSymbol}`}
                        className="font-bold text-slate-900 hover:text-indigo-600"
                      >
                        {h.stockSymbol}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {h.quantity} sh • Avg <span className="font-mono">{formatINR(h.averageBuyPrice)}</span>
                      </p>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <p className="font-bold text-slate-900">{formatINR(h.currentValue)}</p>
                      <p className={`text-xs font-semibold ${pnlColorClass(h.unrealizedPnL)}`}>
                        {formatINR(h.unrealizedPnL, true)} ({formatPercent(h.unrealizedPnLPercentage)})
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card-elevated p-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-indigo-600" />
                <h2 className="text-base font-bold text-slate-900">Recent Orders</h2>
              </div>
              <Link to="/orders" className="text-xs font-bold text-indigo-600 hover:underline">
                Order Book →
              </Link>
            </div>

            {recentOrders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-slate-500">
                No orders placed yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentOrders.map((o) => (
                  <div key={o.id} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                            o.side === 'BUY' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {o.side}
                        </span>
                        <span className="font-bold text-slate-900">{o.stockSymbol}</span>
                        <span className="font-mono text-xs text-slate-500">
                          {o.quantity} @ {formatINR(o.executionPrice ?? o.price)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {o.orderNumber} • {formatDateTime(o.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        o.status === 'COMPLETED'
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70'
                          : o.status === 'PENDING'
                            ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/70'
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
