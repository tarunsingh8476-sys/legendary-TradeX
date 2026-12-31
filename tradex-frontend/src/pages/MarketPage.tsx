import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, AlertCircle, Check, Plus, Search, Zap } from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { marketApi, watchlistApi } from '../api/services';
import { Navbar } from '../components/Navbar';
import { StockAvatar } from '../components/StockAvatar';
import { useMarket } from '../context/MarketContext';
import type { PageResponse, Stock, WatchlistSummary } from '../types/api';
import { formatINR, formatPercent, pnlColorClass } from '../utils/format';

const SECTORS = ['', 'IT', 'Banking', 'Energy', 'FMCG', 'Auto', 'Pharma', 'Telecom', 'Finance'];

export function MarketPage() {
  const { stocksMap, tickDirections, openOrderModal, notify, refreshStocks } = useMarket();

  const [query, setQuery] = useState('');
  const [sector, setSector] = useState('');
  const [page, setPage] = useState(0);
  const [stocksPage, setStocksPage] = useState<PageResponse<Stock> | null>(null);
  const [watchlists, setWatchlists] = useState<WatchlistSummary[]>([]);
  const [selectedWatchlistId, setSelectedWatchlistId] = useState<number | ''>('');
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchMarket = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await marketApi.getStocks({
        query: query.trim() || undefined,
        sector: sector || undefined,
        page,
        size: 10,
        sort: 'symbol,asc',
      });
      setStocksPage(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load market stocks.'));
    } finally {
      setLoading(false);
    }
  }, [query, sector, page]);

  useEffect(() => {
    fetchMarket();
  }, [fetchMarket]);

  useEffect(() => {
    watchlistApi
      .getAll()
      .then((list) => {
        setWatchlists(list);
        if (list.length > 0) setSelectedWatchlistId(list[0].id);
      })
      .catch(() => {});
  }, []);

  const handleSimulateTick = async () => {
    setSimulating(true);
    setFeedback(null);
    try {
      await marketApi.simulateTicks();
      await refreshStocks();
      await fetchMarket();
      setFeedback('Simulated price tick executed across all listed stocks.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not trigger price tick.'));
    } finally {
      setSimulating(false);
    }
  };

  const handleAddToWatchlist = async (symbol: string) => {
    if (!selectedWatchlistId) {
      setError('Create a watchlist first on the Watchlists page before adding stocks.');
      return;
    }
    setError(null);
    setFeedback(null);
    try {
      await watchlistApi.addStock(Number(selectedWatchlistId), symbol);
      const msg = `Added ${symbol} to watchlist.`;
      setFeedback(msg);
      notify('Watchlist Updated', msg, 'info');
    } catch (err) {
      setError(extractErrorMessage(err, `Failed to add ${symbol} to watchlist.`));
    }
  };

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="hero-gradient hero-mesh mb-6 flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-3xl p-6 text-white">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Market Overview</h1>
            <p className="mt-1 text-sm text-white/85">
              Simulated equity prices updating continuously — click any symbol to inspect charts or trade.
            </p>
          </div>

          <button
            onClick={handleSimulateTick}
            disabled={simulating}
            className="hero-cta-primary px-4 py-2.5 text-xs disabled:opacity-60"
          >
            <Zap className="h-4 w-4 text-amber-500" />
            {simulating ? 'Refreshing Prices...' : 'Refresh Simulated Prices'}
          </button>
        </header>

        {/* Interactive Sector Pill Bar */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {SECTORS.map((sec) => {
            const active = sector === sec;
            return (
              <button
                key={sec || 'ALL'}
                type="button"
                onClick={() => {
                  setSector(sec);
                  setPage(0);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700'
                }`}
              >
                {sec || 'All Sectors'}
              </button>
            );
          })}
        </div>

        {/* Search & Filter Controls */}
        <div className="card-elevated mb-5 grid gap-3 p-4 md:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
              placeholder="Search symbol or company (e.g. RELIANCE)"
              className="input-refined pl-9"
            />
          </div>

          <select
            value={sector}
            onChange={(e) => {
              setSector(e.target.value);
              setPage(0);
            }}
            className="input-refined"
          >
            <option value="">All Sectors</option>
            {SECTORS.filter(Boolean).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <span className="whitespace-nowrap text-xs font-semibold text-slate-500">Quick Watchlist:</span>
            <select
              value={selectedWatchlistId}
              onChange={(e) => setSelectedWatchlistId(e.target.value ? Number(e.target.value) : '')}
              className="input-refined py-2 text-xs"
            >
              {watchlists.length === 0 ? (
                <option value="">No watchlists yet</option>
              ) : (
                watchlists.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.itemCount})
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {feedback && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
            <Check className="h-4 w-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Stocks Table */}
        <div className="card-elevated overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Sector</th>
                  <th className="px-4 py-3 text-right">Current Price</th>
                  <th className="px-4 py-3 text-right">Change</th>
                  <th className="px-4 py-3 text-right hidden md:table-cell">Day Range</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading && !stocksPage ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                      Loading market data...
                    </td>
                  </tr>
                ) : stocksPage && stocksPage.content.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                      No matching stocks found.
                    </td>
                  </tr>
                ) : (
                  stocksPage?.content.map((rowStock) => {
                    const live = stocksMap[rowStock.symbol] || rowStock;
                    const dir = tickDirections[live.symbol];
                    return (
                      <tr key={live.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <StockAvatar symbol={live.symbol} sector={live.sector} size="sm" />
                            <div>
                              <Link
                                to={`/market/${live.symbol}`}
                                className="font-bold text-slate-900 hover:text-indigo-600"
                              >
                                {live.symbol}
                              </Link>
                              <p className="text-xs text-slate-500">{live.companyName}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                            {live.sector}
                          </span>
                        </td>
                        <td
                          className={`px-4 py-3.5 text-right font-bold transition-colors ${
                            dir === 'up'
                              ? 'text-emerald-600'
                              : dir === 'down'
                                ? 'text-rose-600'
                                : 'text-slate-900'
                          }`}
                        >
                          {formatINR(live.currentPrice)}
                        </td>
                        <td className={`px-4 py-3.5 text-right text-xs font-semibold ${pnlColorClass(live.changeAmount)}`}>
                          {formatINR(live.changeAmount, true)}
                          <span className="ml-1">({formatPercent(live.changePercentage)})</span>
                        </td>
                        <td className="px-4 py-3.5 text-right text-xs text-slate-500 hidden md:table-cell">
                          {formatINR(live.dayLow)} – {formatINR(live.dayHigh)}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => openOrderModal(live.symbol, 'BUY')}
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              Buy
                            </button>
                            <button
                              onClick={() => openOrderModal(live.symbol, 'SELL')}
                              className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                            >
                              Sell
                            </button>
                            <button
                              onClick={() => handleAddToWatchlist(live.symbol)}
                              title="Add to selected watchlist"
                              className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:bg-slate-100"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                            <Link
                              to={`/market/${live.symbol}`}
                              title="View chart & details"
                              className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:bg-slate-100"
                            >
                              <Activity className="h-4 w-4" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {stocksPage && stocksPage.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
              <span>
                Page {stocksPage.number + 1} of {stocksPage.totalPages} ({stocksPage.totalElements} stocks)
              </span>
              <div className="flex gap-2">
                <button
                  disabled={stocksPage.first}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1 font-medium disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  disabled={stocksPage.last}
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
