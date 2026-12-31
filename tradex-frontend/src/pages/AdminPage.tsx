import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Plus, Shield, ToggleLeft, ToggleRight, Users } from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { adminApi } from '../api/services';
import { Navbar } from '../components/Navbar';
import { useMarket } from '../context/MarketContext';
import type { AdminPlatformStats, AdminUser, PageResponse, Stock } from '../types/api';
import { formatDateTime, formatINR } from '../utils/format';

export function AdminPage() {
  const { stocksList, refreshStocks } = useMarket();

  const [stats, setStats] = useState<AdminPlatformStats | null>(null);
  const [usersPage, setUsersPage] = useState<PageResponse<AdminUser> | null>(null);
  const [pageIdx, setPageIdx] = useState(0);

  // Add stock form
  const [symbol, setSymbol] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [sector, setSector] = useState('');
  const [currentPrice, setCurrentPrice] = useState('');
  const [previousClosePrice, setPreviousClosePrice] = useState('');

  // Quick price update state
  const [editStock, setEditStock] = useState<Stock | null>(null);
  const [editPrice, setEditPrice] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadAdminData = useCallback(async () => {
    try {
      const [s, u] = await Promise.all([adminApi.getStats(), adminApi.getUsers(pageIdx, 10)]);
      setStats(s);
      setUsersPage(u);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load admin console data.'));
    }
  }, [pageIdx]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleToggleUser = async (userId: number) => {
    setError(null);
    setMessage(null);
    try {
      const updated = await adminApi.toggleUserStatus(userId);
      setMessage(`Updated ${updated.email}: account ${updated.enabled ? 'ENABLED' : 'DISABLED'}.`);
      await loadAdminData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not update user status.'));
    }
  };

  const handleAddStock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      const created = await adminApi.addStock({
        symbol: symbol.trim().toUpperCase(),
        companyName: companyName.trim(),
        sector: sector.trim(),
        currentPrice: Number(currentPrice),
        previousClosePrice: Number(previousClosePrice),
      });
      setMessage(`Added new simulated stock ${created.symbol} (${created.companyName}).`);
      setSymbol('');
      setCompanyName('');
      setSector('');
      setCurrentPrice('');
      setPreviousClosePrice('');
      await Promise.all([loadAdminData(), refreshStocks()]);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not add stock.'));
    }
  };

  const handleUpdateStockPrice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editStock) return;
    setError(null);
    setMessage(null);
    try {
      const updated = await adminApi.updateStock(editStock.id, {
        currentPrice: Number(editPrice),
      });
      setMessage(`Updated ${updated.symbol} price to ${formatINR(updated.currentPrice)}.`);
      setEditStock(null);
      setEditPrice('');
      await refreshStocks();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not update stock price.'));
    }
  };

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="hero-gradient hero-mesh mb-6 flex items-center gap-3.5 overflow-hidden rounded-3xl p-6 text-white">
          <div className="glass-pill shape-shield flex h-12 w-12 items-center justify-center text-amber-300">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Admin Control Dashboard</h1>
            <p className="text-sm text-white/85">
              Platform overview, member controls, and simulated stock price management.
            </p>
          </div>
        </header>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {message && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {/* Platform Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: 'Total Users', value: stats?.totalUsers ?? '...' },
            { label: 'Listed Stocks', value: stats?.totalListedStocks ?? '...' },
            { label: 'Total Orders', value: stats?.totalOrdersPlaced ?? '...' },
            { label: 'Executed Trades', value: stats?.totalTrades ?? '...' },
            {
              label: 'Total Volume',
              value: stats ? formatINR(stats.totalTradeVolume) : '...',
            },
          ].map((card) => (
            <div key={card.label} className="card-elevated border-t-4 border-t-indigo-600 p-4">
              <p className="text-xs font-semibold text-slate-500">{card.label}</p>
              <p className="mt-1.5 font-mono text-xl font-extrabold tabular-nums text-slate-900">{card.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {/* Add New Simulated Stock */}
          <form onSubmit={handleAddStock} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Plus className="h-4 w-4 text-orange-600" />
              Add Simulated Stock
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <input
                required
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                placeholder="Symbol (e.g. ZOMATO)"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
              />
              <input
                required
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                placeholder="Sector (e.g. Tech)"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Company Name"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
              />
              <input
                required
                type="number"
                step="0.05"
                min="0.05"
                value={currentPrice}
                onChange={(e) => setCurrentPrice(e.target.value)}
                placeholder="Current Price (₹)"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                required
                type="number"
                step="0.05"
                min="0.05"
                value={previousClosePrice}
                onChange={(e) => setPreviousClosePrice(e.target.value)}
                placeholder="Prev Close Price (₹)"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="mt-4 rounded-xl bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
            >
              Add Stock to Market
            </button>
          </form>

          {/* Update Existing Stock Price */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Manage Simulated Prices</h2>
            <p className="mt-1 text-xs text-slate-500">Pick a stock to override its simulated price:</p>

            {editStock ? (
              <form onSubmit={handleUpdateStockPrice} className="mt-4 space-y-3">
                <p className="text-sm font-semibold text-slate-800">
                  Editing {editStock.symbol} ({editStock.companyName})
                </p>
                <div className="flex gap-2">
                  <input
                    required
                    type="number"
                    step="0.05"
                    min="0.05"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditStock(null)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-600"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-3 max-h-48 space-y-1.5 overflow-y-auto pr-1">
                {stocksList.map((st) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs"
                  >
                    <span className="font-semibold text-slate-800">
                      {st.symbol} <span className="font-normal text-slate-500">({formatINR(st.currentPrice)})</span>
                    </span>
                    <button
                      onClick={() => {
                        setEditStock(st);
                        setEditPrice(String(st.currentPrice));
                      }}
                      className="font-semibold text-orange-600 hover:underline"
                    >
                      Edit Price
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Users Management Table */}
        <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
            <Users className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-bold text-slate-900">Registered Platform Users</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3 text-right">Wallet Balance</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3 text-right">Toggle Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usersPage?.content.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{u.fullName}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">{u.role}</td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {formatINR(u.walletBalance)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          u.enabled ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {u.enabled ? 'ACTIVE' : 'DISABLED'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(u.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleToggleUser(u.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        {u.enabled ? (
                          <ToggleRight className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <ToggleLeft className="h-4 w-4 text-slate-400" />
                        )}
                        {u.enabled ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {usersPage && usersPage.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
              <span>
                Page {usersPage.number + 1} of {usersPage.totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  disabled={usersPage.first}
                  onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1 font-medium disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  disabled={usersPage.last}
                  onClick={() => setPageIdx((p) => p + 1)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1 font-medium disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
