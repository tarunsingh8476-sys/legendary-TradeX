import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Check, Edit2, Plus, Star, Trash2 } from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { watchlistApi } from '../api/services';
import { Navbar } from '../components/Navbar';
import { useMarket } from '../context/MarketContext';
import type { WatchlistDetail, WatchlistSummary } from '../types/api';
import { formatINR, formatPercent, pnlColorClass } from '../utils/format';

export function WatchlistsPage() {
  const { stocksList, stocksMap, openOrderModal, notify } = useMarket();

  const [summaries, setSummaries] = useState<WatchlistSummary[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<WatchlistDetail | null>(null);
  const [newName, setNewName] = useState('');
  const [editingName, setEditingName] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);
  const [symbolToAdd, setSymbolToAdd] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadSummaries = useCallback(async (preferId?: number) => {
    try {
      const list = await watchlistApi.getAll();
      setSummaries(list);
      if (list.length > 0) {
        setSelectedId((prev) => {
          if (preferId && list.some((w) => w.id === preferId)) return preferId;
          if (prev && list.some((w) => w.id === prev)) return prev;
          return list[0].id;
        });
      } else {
        setSelectedId(null);
        setDetail(null);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load watchlists.'));
    }
  }, []);

  const loadDetail = useCallback(async (id: number) => {
    try {
      const data = await watchlistApi.getById(id);
      setDetail(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load watchlist items.'));
    }
  }, []);

  useEffect(() => {
    loadSummaries();
  }, [loadSummaries]);

  useEffect(() => {
    if (selectedId !== null) {
      loadDetail(selectedId);
      setIsRenaming(false);
    }
  }, [selectedId, loadDetail]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    if (!newName.trim()) return;

    try {
      const created = await watchlistApi.create(newName.trim());
      setNewName('');
      setFeedback(`Created watchlist "${created.name}".`);
      notify('Watchlist Created', created.name, 'info');
      await loadSummaries(created.id);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not create watchlist.'));
    }
  };

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !editingName.trim()) return;
    setError(null);
    try {
      const updated = await watchlistApi.rename(detail.id, editingName.trim());
      setDetail(updated);
      setIsRenaming(false);
      await loadSummaries(updated.id);
      setFeedback(`Renamed watchlist to "${updated.name}".`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not rename watchlist.'));
    }
  };

  const handleDelete = async (id: number) => {
    setError(null);
    try {
      await watchlistApi.remove(id);
      setFeedback('Watchlist deleted.');
      await loadSummaries();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not delete watchlist.'));
    }
  };

  const handleAddStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !symbolToAdd.trim()) return;
    setError(null);
    setFeedback(null);
    try {
      const updated = await watchlistApi.addStock(detail.id, symbolToAdd.trim().toUpperCase());
      setDetail(updated);
      setSymbolToAdd('');
      await loadSummaries(detail.id);
      setFeedback('Stock added to watchlist.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not add stock.'));
    }
  };

  const handleRemoveStock = async (symbol: string) => {
    if (!detail) return;
    setError(null);
    try {
      const updated = await watchlistApi.removeStock(detail.id, symbol);
      setDetail(updated);
      await loadSummaries(detail.id);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not remove stock.'));
    }
  };

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="hero-gradient hero-mesh mb-6 overflow-hidden rounded-3xl p-6 text-white">
          <h1 className="text-2xl font-extrabold tracking-tight">Watchlists</h1>
          <p className="mt-1 text-sm text-white/85">
            Organize your favorite simulated equities into personalized lists for fast access.
          </p>
        </header>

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

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left Panel: Watchlist Tabs & Create Form */}
          <div className="space-y-4">
            <form onSubmit={handleCreate} className="card-elevated p-4">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                New Watchlist
              </label>
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  maxLength={50}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. IT Leaders"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-700"
                >
                  <Plus className="h-4 w-4" />
                  Create
                </button>
              </div>
            </form>

            <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
              <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Your Lists ({summaries.length})
              </p>
              {summaries.length === 0 ? (
                <p className="px-2 py-4 text-sm text-slate-500">No watchlists created yet.</p>
              ) : (
                <div className="space-y-1">
                  {summaries.map((wl) => (
                    <button
                      key={wl.id}
                      onClick={() => setSelectedId(wl.id)}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition ${
                        selectedId === wl.id
                          ? 'bg-orange-50 font-semibold text-orange-700'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Star className="h-4 w-4 shrink-0 text-amber-500" />
                        <span className="truncate">{wl.name}</span>
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                        {wl.itemCount}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Selected Watchlist Items */}
          <div className="lg:col-span-2">
            {!detail ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
                Create or select a watchlist to track live stock prices.
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  {isRenaming ? (
                    <form onSubmit={handleRename} className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={50}
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsRenaming(false)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600"
                      >
                        Cancel
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl font-bold text-slate-900">{detail.name}</h2>
                      <button
                        onClick={() => {
                          setEditingName(detail.name);
                          setIsRenaming(true);
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        title="Rename Watchlist"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}

                  <button
                    onClick={() => handleDelete(detail.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete List
                  </button>
                </div>

                {/* Quick Add Stock */}
                <form onSubmit={handleAddStock} className="mt-4 flex flex-wrap gap-2">
                  <select
                    value={symbolToAdd}
                    onChange={(e) => setSymbolToAdd(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  >
                    <option value="">Select a stock to add...</option>
                    {stocksList.map((s) => (
                      <option key={s.symbol} value={s.symbol}>
                        {s.symbol} — {s.companyName} ({formatINR(s.currentPrice)})
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={!symbolToAdd}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4" />
                    Add Stock
                  </button>
                </form>

                {/* Items Table */}
                <div className="mt-5 overflow-x-auto">
                  {detail.items.length === 0 ? (
                    <p className="py-8 text-center text-sm text-slate-500">
                      This watchlist is empty. Select a stock above to add it.
                    </p>
                  ) : (
                    <table className="min-w-full divide-y divide-slate-200 text-sm">
                      <thead className="text-left text-xs font-semibold uppercase text-slate-500">
                        <tr>
                          <th className="py-2.5">Symbol</th>
                          <th className="py-2.5 text-right">Live Price</th>
                          <th className="py-2.5 text-right">Change</th>
                          <th className="py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {detail.items.map((item) => {
                          const live = stocksMap[item.stock.symbol] || item.stock;
                          return (
                            <tr key={item.id}>
                              <td className="py-3">
                                <Link
                                  to={`/market/${live.symbol}`}
                                  className="font-bold text-slate-900 hover:text-orange-600"
                                >
                                  {live.symbol}
                                </Link>
                                <p className="text-xs text-slate-500">{live.companyName}</p>
                              </td>
                              <td className="py-3 text-right font-bold text-slate-900">
                                {formatINR(live.currentPrice)}
                              </td>
                              <td className={`py-3 text-right text-xs font-semibold ${pnlColorClass(live.changeAmount)}`}>
                                {formatINR(live.changeAmount, true)} ({formatPercent(live.changePercentage)})
                              </td>
                              <td className="py-3 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    onClick={() => openOrderModal(live.symbol, 'BUY')}
                                    className="rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                                  >
                                    Buy
                                  </button>
                                  <button
                                    onClick={() => openOrderModal(live.symbol, 'SELL')}
                                    className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                                  >
                                    Sell
                                  </button>
                                  <button
                                    onClick={() => handleRemoveStock(live.symbol)}
                                    className="rounded-md border border-slate-200 p-1 text-slate-500 hover:bg-red-50 hover:text-red-600"
                                    title="Remove from watchlist"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
