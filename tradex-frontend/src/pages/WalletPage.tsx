import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ArrowDownCircle, ArrowUpCircle, BookOpen, CheckCircle2, Lock, Wallet as WalletIcon } from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { walletApi } from '../api/services';
import { Navbar } from '../components/Navbar';
import { useMarket } from '../context/MarketContext';
import type { LedgerEntry, PageResponse, Wallet, WalletTransaction } from '../types/api';
import { formatDateTime, formatINR } from '../utils/format';

export function WalletPage() {
  const { tradeRevision, notify, bumpTradeRevision } = useMarket();

  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [txPage, setTxPage] = useState<PageResponse<WalletTransaction> | null>(null);
  const [ledgerPage, setLedgerPage] = useState<PageResponse<LedgerEntry> | null>(null);
  const [tab, setTab] = useState<'transactions' | 'ledger'>('transactions');
  const [pageIdx, setPageIdx] = useState(0);

  const [depositAmt, setDepositAmt] = useState('10000');
  const [withdrawAmt, setWithdrawAmt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [w, tx, lg] = await Promise.all([
        walletApi.getWallet(),
        walletApi.getTransactions(pageIdx, 10),
        walletApi.getLedger(pageIdx, 10),
      ]);
      setWallet(w);
      setTxPage(tx);
      setLedgerPage(lg);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load wallet data.'));
    }
  }, [pageIdx]);

  useEffect(() => {
    loadData();
  }, [loadData, tradeRevision]);

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const amount = Number(depositAmt);
    if (!amount || amount < 1) {
      setError('Enter a valid deposit amount (min ₹1).');
      return;
    }

    setBusy(true);
    try {
      const updated = await walletApi.deposit(amount);
      setWallet(updated);
      bumpTradeRevision();
      const msg = `Added ${formatINR(amount)} virtual funds to your wallet.`;
      setMessage(msg);
      notify('Virtual Deposit Successful', msg, 'success');
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Deposit failed.'));
    } finally {
      setBusy(false);
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const amount = Number(withdrawAmt);
    if (!amount || amount < 1) {
      setError('Enter a valid withdrawal amount (min ₹1).');
      return;
    }

    setBusy(true);
    try {
      const updated = await walletApi.withdraw(amount);
      setWallet(updated);
      setWithdrawAmt('');
      bumpTradeRevision();
      const msg = `Withdrew ${formatINR(amount)} virtual funds from your wallet.`;
      setMessage(msg);
      notify('Virtual Withdrawal Successful', msg, 'info');
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Withdrawal failed.'));
    } finally {
      setBusy(false);
    }
  };

  const activePage = tab === 'transactions' ? txPage : ledgerPage;

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="hero-gradient mb-6 rounded-2xl p-6 text-white shadow-hero">
          <h1 className="text-2xl font-extrabold tracking-tight">Virtual Wallet &amp; Audit Ledger</h1>
          <p className="mt-1 text-sm text-indigo-100/90">
            Simulated INR funds protected by ACID transactions, pessimistic row locks, and an immutable double-entry ledger.
          </p>
        </header>

        {/* Balance Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="card-elevated border-t-4 border-t-indigo-600 p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Total Balance</span>
              <WalletIcon className="h-4 w-4 text-indigo-600" />
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-slate-900">
              {formatINR(wallet?.balance)}
            </p>
          </div>

          <div className="card-elevated border-t-4 border-t-emerald-500 p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Available to Trade / Withdraw</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-emerald-700">
              {formatINR(wallet?.availableBalance)}
            </p>
          </div>

          <div className="card-elevated border-t-4 border-t-amber-500 p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Reserved (Pending Limit Orders)</span>
              <Lock className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-amber-700">
              {formatINR(wallet?.reservedBalance)}
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {message && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {/* Deposit & Withdraw Forms */}
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <form onSubmit={handleDeposit} className="card-elevated p-5">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <ArrowDownCircle className="h-5 w-5 text-emerald-600" />
              Add Virtual Cash
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {[10000, 50000, 100000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setDepositAmt(String(preset))}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  +{formatINR(preset)}
                </button>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <input
                type="number"
                step="1"
                min="1"
                max="10000000"
                value={depositAmt}
                onChange={(e) => setDepositAmt(e.target.value)}
                placeholder="Amount (₹)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                Deposit
              </button>
            </div>
          </form>

          <form onSubmit={handleWithdraw} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <ArrowUpCircle className="h-5 w-5 text-rose-600" />
              Withdraw Virtual Cash
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Only unlocked available balance can be withdrawn.
            </p>
            <div className="mt-5 flex gap-2">
              <input
                type="number"
                step="1"
                min="1"
                value={withdrawAmt}
                onChange={(e) => setWithdrawAmt(e.target.value)}
                placeholder="Amount (₹)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                Withdraw
              </button>
            </div>
          </form>
        </div>

        {/* Tabbed Transactions & Ledger */}
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex border-b border-slate-200 bg-slate-50 px-4">
            <button
              onClick={() => {
                setTab('transactions');
                setPageIdx(0);
              }}
              className={`border-b-2 px-4 py-3 text-sm font-semibold transition ${
                tab === 'transactions'
                  ? 'border-orange-600 text-orange-600'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Wallet Transactions
            </button>
            <button
              onClick={() => {
                setTab('ledger');
                setPageIdx(0);
              }}
              className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-3 text-sm font-semibold transition ${
                tab === 'ledger'
                  ? 'border-orange-600 text-orange-600'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              Immutable Ledger Entries
            </button>
          </div>

          <div className="overflow-x-auto">
            {tab === 'transactions' ? (
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3 text-right">Balance After</th>
                    <th className="px-4 py-3 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {txPage?.content.map((tx) => {
                    const isCredit = tx.type === 'DEPOSIT' || tx.type === 'TRADE_CREDIT' || tx.type === 'ORDER_RELEASE';
                    return (
                      <tr key={tx.id}>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600">{tx.referenceId}</td>
                        <td className="px-4 py-3">
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                            {tx.type}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-700">{tx.description}</td>
                        <td className={`px-4 py-3 text-right font-semibold ${isCredit ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {isCredit ? '+' : '-'}{formatINR(tx.amount)}
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-slate-900">
                          {formatINR(tx.balanceAfter)}
                        </td>
                        <td className="px-4 py-3 text-right text-xs text-slate-500">
                          {formatDateTime(tx.createdAt)}
                        </td>
                      </tr>
                    );
                  })}
                  {txPage && txPage.content.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                        No transactions recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Ref ID</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Entry</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3 text-right">Balance After</th>
                    <th className="px-4 py-3 text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ledgerPage?.content.map((entry) => (
                    <tr key={entry.id}>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">{entry.referenceId}</td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-700">{entry.category}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                            entry.type === 'CREDIT'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {entry.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{entry.description}</td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">
                        {formatINR(entry.amount)}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-800">
                        {formatINR(entry.balanceAfter)}
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-slate-500">
                        {formatDateTime(entry.createdAt)}
                      </td>
                    </tr>
                  ))}
                  {ledgerPage && ledgerPage.content.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                        No ledger entries found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>

          {activePage && activePage.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
              <span>
                Page {activePage.number + 1} of {activePage.totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  disabled={activePage.first}
                  onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1 font-medium disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  disabled={activePage.last}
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
