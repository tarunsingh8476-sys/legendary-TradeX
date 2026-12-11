import { Link, Navigate } from 'react-router-dom';
import { ArrowRight, Bot, LineChart, ShieldCheck, Wallet } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

export function LandingPage() {
  const { isAuthenticated } = useAuth();

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700">
            Zero Real Money • 100% Simulated Stock Paper Trading
          </span>

          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Master Stock Trading Risk-Free with{' '}
            <span className="text-orange-600">TradeX</span>
          </h1>

          <p className="mt-5 text-lg text-slate-600">
            Practice Market and Limit orders with ₹1,00,000 in virtual funds, track real-time
            simulated price ticks, analyze unrealized & realized P&amp;L, and research stocks
            with a read-only AI assistant.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-6 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-orange-700"
            >
              Start Paper Trading
              <ArrowRight className="h-5 w-5" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-base font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Sign In
            </Link>
          </div>
        </div>

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
              <Wallet className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-slate-900">₹1,00,000 Virtual Wallet</h3>
            <p className="mt-2 text-sm text-slate-600">
              Start immediately with virtual cash backed by an immutable double-entry ledger.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <LineChart className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-slate-900">Market &amp; Limit Orders</h3>
            <p className="mt-2 text-sm text-slate-600">
              Execute instant market orders or queue target-price limit orders with live price ticks.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-slate-900">Portfolio &amp; P&amp;L Engine</h3>
            <p className="mt-2 text-sm text-slate-600">
              Automatic weighted-average buy price, holdings breakdown, and realized vs unrealized P&amp;L.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
              <Bot className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-slate-900">Agentic AI Analyst</h3>
            <p className="mt-2 text-sm text-slate-600">
              Ask read-only questions about your holdings, P&amp;L, and simulated stock metrics.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
