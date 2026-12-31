import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, ArrowLeft, Check, Star } from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { marketApi, watchlistApi } from '../api/services';
import { Navbar } from '../components/Navbar';
import { OrderTicket } from '../components/OrderTicket';
import { StockAvatar } from '../components/StockAvatar';
import { useMarket } from '../context/MarketContext';
import { useTheme } from '../context/ThemeContext';
import type { Stock, WatchlistSummary } from '../types/api';
import { formatDateTime, formatINR, formatPercent, pnlColorClass } from '../utils/format';

export function StockDetailPage() {
  const { symbol = '' } = useParams();
  const upperSymbol = symbol.toUpperCase();

  const { stocksMap, priceHistory, notify } = useMarket();
  const { theme } = useTheme();
  const [fetchedStock, setFetchedStock] = useState<Stock | null>(null);
  const [watchlists, setWatchlists] = useState<WatchlistSummary[]>([]);
  const [selectedWlId, setSelectedWlId] = useState<number | ''>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wlMessage, setWlMessage] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    marketApi
      .getStockBySymbol(upperSymbol)
      .then((data) => setFetchedStock(data))
      .catch((err) => setError(extractErrorMessage(err, `Stock ${upperSymbol} not found.`)))
      .finally(() => setLoading(false));

    watchlistApi
      .getAll()
      .then((lists) => {
        setWatchlists(lists);
        if (lists.length > 0) setSelectedWlId(lists[0].id);
      })
      .catch(() => {});
  }, [upperSymbol]);

  const stock = stocksMap[upperSymbol] || fetchedStock;
  const chartData =
    priceHistory[upperSymbol] && priceHistory[upperSymbol].length > 0
      ? priceHistory[upperSymbol]
      : stock
        ? [
            { time: 'Prev Close', price: Number(stock.previousClosePrice) },
            { time: 'Current', price: Number(stock.currentPrice) },
          ]
        : [];

  const handleAddWatchlist = async () => {
    if (!selectedWlId || !stock) return;
    setWlMessage(null);
    setError(null);
    try {
      await watchlistApi.addStock(Number(selectedWlId), stock.symbol);
      const msg = `${stock.symbol} added to watchlist.`;
      setWlMessage(msg);
      notify('Watchlist Updated', msg, 'info');
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not add stock to watchlist.'));
    }
  };

  const isPositive = (stock?.changeAmount ?? 0) >= 0;

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          to="/market"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Market
        </Link>

        {loading && !stock ? (
          <div className="card-elevated p-10 text-center text-slate-500">
            Loading {upperSymbol} quote...
          </div>
        ) : !stock ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {error || `Stock ${upperSymbol} not found.`}
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Left 2 Columns: Quote Header, Chart, Metrics */}
            <div className="space-y-6 lg:col-span-2">
              <div className="card-elevated border-t-4 border-t-indigo-600 p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <StockAvatar symbol={stock.symbol} sector={stock.sector} size="lg" />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h1 className="text-2xl font-extrabold text-slate-900">{stock.symbol}</h1>
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                          {stock.sector}
                        </span>
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                          Simulated Quote
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-600">{stock.companyName}</p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-3xl font-extrabold text-slate-900">{formatINR(stock.currentPrice)}</p>
                    <p className={`mt-1 text-sm font-semibold ${pnlColorClass(stock.changeAmount)}`}>
                      {formatINR(stock.changeAmount, true)} ({formatPercent(stock.changePercentage)})
                    </p>
                  </div>
                </div>

                {/* Live Intraday Recharts Chart */}
                <div className="mt-6 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="stockPriceGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop
                            offset="5%"
                            stopColor={isPositive ? '#059669' : '#e11d48'}
                            stopOpacity={0.25}
                          />
                          <stop
                            offset="95%"
                            stopColor={isPositive ? '#059669' : '#e11d48'}
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={theme.chartGrid} />
                      <XAxis dataKey="time" tick={{ fontSize: 11, fill: theme.chartText }} />
                      <YAxis
                        domain={['auto', 'auto']}
                        tick={{ fontSize: 11, fill: theme.chartText }}
                        tickFormatter={(v) => `₹${v}`}
                      />
                      <Tooltip
                        formatter={(val) => [formatINR(Number(val ?? 0)), 'Price']}
                        contentStyle={{
                          backgroundColor: theme.tooltipBg,
                          borderColor: theme.tooltipBorder,
                          color: theme.tooltipText,
                          borderRadius: '0.75rem',
                          fontSize: '12px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="price"
                        stroke={isPositive ? '#059669' : '#e11d48'}
                        strokeWidth={2.5}
                        fill="url(#stockPriceGrad)"
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-sm sm:grid-cols-4">
                  <div>
                    <p className="text-xs text-slate-500">Previous Close</p>
                    <p className="font-semibold text-slate-900">{formatINR(stock.previousClosePrice)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Day High</p>
                    <p className="font-semibold text-emerald-700">{formatINR(stock.dayHigh)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Day Low</p>
                    <p className="font-semibold text-rose-700">{formatINR(stock.dayLow)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Last Updated</p>
                    <p className="text-xs font-medium text-slate-700">{formatDateTime(stock.updatedAt)}</p>
                  </div>
                </div>
              </div>

              {/* Add to Watchlist Card */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Star className="h-4 w-4 text-amber-500" />
                    <span className="text-sm font-semibold text-slate-900">Track in Watchlist</span>
                  </div>

                  {watchlists.length === 0 ? (
                    <Link to="/watchlists" className="text-xs font-semibold text-orange-600 hover:underline">
                      Create a watchlist first →
                    </Link>
                  ) : (
                    <div className="flex items-center gap-2">
                      <select
                        value={selectedWlId}
                        onChange={(e) => setSelectedWlId(Number(e.target.value))}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                      >
                        {watchlists.map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.name}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={handleAddWatchlist}
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        Add {stock.symbol}
                      </button>
                    </div>
                  )}
                </div>

                {wlMessage && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-700">
                    <Check className="h-3.5 w-3.5" />
                    {wlMessage}
                  </p>
                )}
                {error && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-red-700">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {error}
                  </p>
                )}
              </div>
            </div>

            {/* Right Column: Embedded Order Ticket */}
            <div>
              <OrderTicket stock={stock} />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
