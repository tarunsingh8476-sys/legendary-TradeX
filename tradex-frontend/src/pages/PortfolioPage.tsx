import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertCircle, Briefcase } from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { portfolioApi } from '../api/services';
import { Navbar } from '../components/Navbar';
import { useMarket } from '../context/MarketContext';
import { useTheme } from '../context/ThemeContext';
import type { Holding, PortfolioSummary } from '../types/api';
import { formatINR, formatPercent, pnlColorClass } from '../utils/format';

export function PortfolioPage() {
  const { stocksMap, tradeRevision, openOrderModal } = useMarket();
  const { theme } = useTheme();

  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [summary, setSummary] = useState<PortfolioSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPortfolio = useCallback(async () => {
    setError(null);
    try {
      const [h, s] = await Promise.all([portfolioApi.getHoldings(), portfolioApi.getSummary()]);
      setHoldings(h);
      setSummary(s);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load portfolio.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPortfolio();
  }, [loadPortfolio, tradeRevision]);

  // Apply live STOMP WebSocket quotes to recalculate current value & unrealized P&L dynamically
  const liveHoldings = useMemo(() => {
    return holdings.map((h) => {
      const liveQuote = stocksMap[h.stockSymbol];
      if (!liveQuote) return h;
      const currentPrice = Number(liveQuote.currentPrice);
      const currentValue = currentPrice * h.quantity;
      const investedValue = Number(h.investedValue);
      const unrealizedPnL = currentValue - investedValue;
      const unrealizedPnLPercentage = investedValue > 0 ? (unrealizedPnL / investedValue) * 100 : 0;
      return {
        ...h,
        currentPrice,
        currentValue,
        unrealizedPnL,
        unrealizedPnLPercentage,
      };
    });
  }, [holdings, stocksMap]);

  const liveTotals = useMemo(() => {
    if (liveHoldings.length === 0) return summary;
    const totalInvestedValue = liveHoldings.reduce((acc, h) => acc + Number(h.investedValue), 0);
    const currentPortfolioValue = liveHoldings.reduce((acc, h) => acc + Number(h.currentValue), 0);
    const totalUnrealizedPnL = currentPortfolioValue - totalInvestedValue;
    const totalUnrealizedPnLPercentage =
      totalInvestedValue > 0 ? (totalUnrealizedPnL / totalInvestedValue) * 100 : 0;
    const walletBalance = Number(summary?.walletBalance ?? 0);
    return {
      totalInvestedValue,
      currentPortfolioValue,
      totalUnrealizedPnL,
      totalUnrealizedPnLPercentage,
      totalRealizedPnL: Number(summary?.totalRealizedPnL ?? 0),
      walletBalance,
      totalAccountValue: currentPortfolioValue + walletBalance,
      holdingsCount: liveHoldings.length,
    };
  }, [liveHoldings, summary]);

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="hero-gradient hero-mesh mb-6 flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-3xl p-6 text-white">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Portfolio &amp; Holdings</h1>
            <p className="mt-1 text-sm text-white/85">
              Live valuations, average cost basis, and unrealized vs realized returns.
            </p>
          </div>
          <Link
            to="/market"
            className="hero-cta-primary px-4 py-2.5 text-xs"
          >
            Buy More Stocks
          </Link>
        </header>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card-elevated border-t-4 border-t-slate-400 p-5">
            <p className="text-xs font-semibold text-slate-500">Invested Value</p>
            <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-slate-900">
              {loading ? '...' : formatINR(liveTotals?.totalInvestedValue)}
            </p>
          </div>
          <div className="card-elevated border-t-4 border-t-indigo-600 p-5">
            <p className="text-xs font-semibold text-slate-500">Current Portfolio Value</p>
            <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-slate-900">
              {loading ? '...' : formatINR(liveTotals?.currentPortfolioValue)}
            </p>
          </div>
          <div className="card-elevated border-t-4 border-t-emerald-500 p-5">
            <p className="text-xs font-semibold text-slate-500">Unrealized P&amp;L (Live)</p>
            <p className={`mt-2 font-mono text-2xl font-extrabold tabular-nums ${pnlColorClass(liveTotals?.totalUnrealizedPnL)}`}>
              {loading ? '...' : formatINR(liveTotals?.totalUnrealizedPnL, true)}
            </p>
            <p className={`font-mono text-xs font-semibold ${pnlColorClass(liveTotals?.totalUnrealizedPnL)}`}>
              {formatPercent(liveTotals?.totalUnrealizedPnLPercentage)}
            </p>
          </div>
          <div className="card-elevated border-t-4 border-t-violet-500 p-5">
            <p className="text-xs font-semibold text-slate-500">Realized P&amp;L (Closed Sells)</p>
            <p className={`mt-2 font-mono text-2xl font-extrabold tabular-nums ${pnlColorClass(liveTotals?.totalRealizedPnL)}`}>
              {loading ? '...' : formatINR(liveTotals?.totalRealizedPnL, true)}
            </p>
            <p className="text-xs text-slate-500">
              Account Net Worth: <span className="font-mono font-semibold">{formatINR(liveTotals?.totalAccountValue)}</span>
            </p>
          </div>
        </div>

        {/* Holdings Chart */}
        {liveHoldings.length > 0 && (
          <div className="card-elevated mt-6 p-5">
            <h2 className="mb-4 text-base font-bold text-slate-900">Invested vs Current Value by Stock</h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={liveHoldings}>
                  <CartesianGrid strokeDasharray="3 3" stroke={theme.chartGrid} />
                  <XAxis dataKey="stockSymbol" tick={{ fontSize: 12, fill: theme.chartText }} />
                  <YAxis tick={{ fontSize: 11, fill: theme.chartText }} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip
                    formatter={(val) => formatINR(Number(val ?? 0))}
                    contentStyle={{
                      backgroundColor: theme.tooltipBg,
                      borderColor: theme.tooltipBorder,
                      color: theme.tooltipText,
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ color: theme.chartText, fontSize: '12px' }} />
                  <Bar dataKey="investedValue" name="Invested" fill={theme.chartSecondary} radius={[6, 6, 0, 0]} />
                  <Bar dataKey="currentValue" name="Current Value" fill={theme.chartPrimary} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Holdings Table */}
        <div className="card-elevated mt-6 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3 text-right">Avg Buy</th>
                  <th className="px-4 py-3 text-right">LTP (Live)</th>
                  <th className="px-4 py-3 text-right">Invested</th>
                  <th className="px-4 py-3 text-right">Current</th>
                  <th className="px-4 py-3 text-right">Unrealized P&amp;L</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {liveHoldings.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-slate-500">
                      <Briefcase className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                      You do not hold any stocks yet. Explore the{' '}
                      <Link to="/market" className="font-semibold text-indigo-600 hover:underline">
                        Market
                      </Link>{' '}
                      to start trading!
                    </td>
                  </tr>
                ) : (
                  liveHoldings.map((h) => (
                    <tr key={h.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <Link
                          to={`/market/${h.stockSymbol}`}
                          className="font-bold text-slate-900 hover:text-orange-600"
                        >
                          {h.stockSymbol}
                        </Link>
                        <p className="text-xs text-slate-500">{h.companyName}</p>
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-slate-800">{h.quantity}</td>
                      <td className="px-4 py-3.5 text-right text-slate-700">{formatINR(h.averageBuyPrice)}</td>
                      <td className="px-4 py-3.5 text-right font-bold text-slate-900">
                        {formatINR(h.currentPrice)}
                      </td>
                      <td className="px-4 py-3.5 text-right text-slate-700">{formatINR(h.investedValue)}</td>
                      <td className="px-4 py-3.5 text-right font-semibold text-slate-900">
                        {formatINR(h.currentValue)}
                      </td>
                      <td className={`px-4 py-3.5 text-right font-semibold ${pnlColorClass(h.unrealizedPnL)}`}>
                        <p>{formatINR(h.unrealizedPnL, true)}</p>
                        <p className="text-xs">{formatPercent(h.unrealizedPnLPercentage)}</p>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            onClick={() => openOrderModal(h.stockSymbol, 'BUY')}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            Buy
                          </button>
                          <button
                            onClick={() => openOrderModal(h.stockSymbol, 'SELL')}
                            className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                          >
                            Sell
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
