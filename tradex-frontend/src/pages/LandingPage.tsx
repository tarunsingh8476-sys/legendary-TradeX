import { Link, Navigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bot,
  CheckCircle2,
  Cpu,
  Database,
  LineChart,
  Lock,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
  Zap,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const PREVIEW_STOCKS = [
  { symbol: 'RELIANCE', name: 'Reliance Industries', price: '₹2,948.50', change: '+1.84%', positive: true },
  { symbol: 'ITC', name: 'ITC Limited', price: '₹542.80', change: '+2.14%', positive: true },
  { symbol: 'HDFCBANK', name: 'HDFC Bank Ltd', price: '₹1,684.75', change: '-0.42%', positive: false },
  { symbol: 'INFY', name: 'Infosys Limited', price: '₹1,842.40', change: '+1.95%', positive: true },
];

const ARCHITECTURE_PILLS = [
  'Java 21 & Spring Boot 3',
  'PostgreSQL ACID + Pessimistic Locks',
  'Redis Cache-Aside & Pub/Sub',
  'STOMP WebSockets',
  'Python FastAPI + Google ADK AI',
  'React 18 + TypeScript',
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const { themeId, themes, setTheme } = useTheme();

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Signature Deep-Indigo Hero Card */}
        <section className="hero-gradient relative overflow-hidden rounded-3xl p-8 text-white shadow-hero sm:p-11 lg:p-14">
          {/* Ambient radial glow orbs */}
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-indigo-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-emerald-400/15 blur-3xl" />

          <div className="relative grid items-center gap-10 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-100">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  100% Simulated • Zero Real Money
                </span>
                <span className="keep-white inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-900 shadow-sm">
                  ₹1,00,000 Starter Cash
                </span>
              </div>

              <h1 className="mt-6 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
                Master Stock Trading Risk-Free with{' '}
                <span className="bg-gradient-to-r from-amber-200 via-white to-indigo-200 bg-clip-text text-transparent">
                  TradeX
                </span>
              </h1>

              <p className="mt-4 max-w-2xl text-base leading-relaxed text-indigo-100/90 sm:text-lg">
                Practice Market &amp; Limit orders on real-time simulated price ticks, inspect your
                double-entry audit ledger, track live unrealized &amp; realized P&amp;L, and consult a
                read-only Google ADK AI analyst.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/register"
                  className="hero-cta-primary px-6 py-3.5 text-sm sm:text-base"
                >
                  Open Free Account
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="glass-pill inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/20 sm:text-base"
                >
                  Sign In to Terminal
                </Link>
              </div>

              {/* Interactive Live Color Theme Preview Bar */}
              <div className="mt-6 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-white/75">
                  Try Theme:
                </span>
                {themes.map((t) => {
                  const active = t.id === themeId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTheme(t.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                        active
                          ? 'keep-white !bg-white !text-slate-900 shadow-md ring-2 ring-white/40'
                          : 'glass-pill !text-white hover:bg-white/25'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-black/20"
                        style={{
                          background: `linear-gradient(135deg, ${t.swatches[1]}, ${t.swatches[2]})`,
                        }}
                      />
                      {t.name}
                    </button>
                  );
                })}
              </div>

              <div className="mt-8 grid max-w-xl grid-cols-3 gap-3 border-t border-white/15 pt-6">
                <div>
                  <p className="font-mono text-lg font-bold text-white sm:text-xl">₹1,00,000</p>
                  <p className="text-xs text-indigo-200">Virtual Opening Balance</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-bold text-emerald-300 sm:text-xl">5 sec</p>
                  <p className="text-xs text-indigo-200">Live STOMP Price Ticks</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-bold text-amber-200 sm:text-xl">ACID</p>
                  <p className="text-xs text-indigo-200">Locks + Audit Ledger</p>
                </div>
              </div>
            </div>

            {/* Right Interactive Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/20 bg-slate-950/45 p-5 shadow-2xl backdrop-blur-md">
                <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                  <div className="flex items-center gap-2">
                    <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-100">
                      Simulated Market Preview
                    </span>
                  </div>
                  <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                    +₹4,280 (+4.28%)
                  </span>
                </div>

                {/* Stylized SVG Sparkline */}
                <div className="mt-4 rounded-xl border border-white/10 bg-slate-900/60 p-3.5">
                  <div className="flex items-center justify-between text-xs text-indigo-200">
                    <span>Simulated Portfolio Equity Curve</span>
                    <span className="font-mono font-semibold text-white">₹1,04,280.00</span>
                  </div>
                  <svg viewBox="0 0 320 68" className="mt-2 h-16 w-full" aria-hidden="true">
                    <defs>
                      <linearGradient id="previewArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#34d399" stopOpacity="0.38" />
                        <stop offset="100%" stopColor="#34d399" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0 54 Q 35 48, 65 42 T 130 34 T 195 26 T 255 18 T 320 10 L 320 68 L 0 68 Z"
                      fill="url(#previewArea)"
                    />
                    <path
                      d="M0 54 Q 35 48, 65 42 T 130 34 T 195 26 T 255 18 T 320 10"
                      fill="none"
                      stroke="#34d399"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                {/* Sample Simulated Tickers */}
                <div className="mt-3.5 space-y-2">
                  {PREVIEW_STOCKS.map((s) => (
                    <div
                      key={s.symbol}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 transition hover:bg-white/10"
                    >
                      <div>
                        <p className="text-xs font-bold tracking-wide text-white">{s.symbol}</p>
                        <p className="text-[11px] text-indigo-200/80">{s.name}</p>
                      </div>
                      <div className="text-right font-mono">
                        <p className="text-xs font-bold text-white">{s.price}</p>
                        <p
                          className={`text-[11px] font-semibold ${
                            s.positive ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          {s.change}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-3.5 flex items-center justify-between text-[11px] text-indigo-200/80">
                  <span className="inline-flex items-center gap-1">
                    <Lock className="h-3 w-3 text-indigo-300" />
                    Idempotency-Key &amp; Row Locks
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Bot className="h-3 w-3 text-amber-300" />
                    Read-Only AI Analyst
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Signature 3-Step Visual Stepper (Inspired by Society Registration Flow) */}
        <section className="card-elevated mt-8 p-6 sm:p-7">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="flex items-center gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white shadow-sm shadow-indigo-600/30">
                1
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900">Create Free Account</p>
                <p className="text-xs text-slate-500">Instant ₹1,00,000 virtual wallet &amp; ledger</p>
              </div>
            </div>

            <div className="hidden h-px flex-1 bg-gradient-to-r from-indigo-200 via-slate-200 to-indigo-200 md:block" />

            <div className="flex items-center gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white shadow-sm shadow-indigo-600/30">
                2
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900">Trade Live Simulated Stocks</p>
                <p className="text-xs text-slate-500">Market &amp; Limit orders with WebSocket ticks</p>
              </div>
            </div>

            <div className="hidden h-px flex-1 bg-gradient-to-r from-indigo-200 via-slate-200 to-indigo-200 md:block" />

            <div className="flex items-center gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white shadow-sm shadow-emerald-600/30">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900">Analyze P&amp;L with AI</p>
                <p className="text-xs text-slate-500">Real-time charts + Google ADK research</p>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Grid */}
        <section className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card-interactive border-t-4 border-t-indigo-600 p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
              <Wallet className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900">₹1,00,000 Virtual Wallet</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Every deposit, reservation, and trade settlement writes to an immutable double-entry
              ledger inside ACID transactions.
            </p>
          </div>

          <div className="card-interactive border-t-4 border-t-blue-600 p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
              <LineChart className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900">Market &amp; Limit Engine</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Execute instant market orders or queue target-price limit orders that auto-match on
              5-second simulated ticks.
            </p>
          </div>

          <div className="card-interactive border-t-4 border-t-emerald-600 p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900">Live Portfolio &amp; P&amp;L</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Weighted-average buy price tracking, Recharts visualizations, and live unrealized vs
              realized profit breakdowns.
            </p>
          </div>

          <div className="card-interactive border-t-4 border-t-violet-600 p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600 ring-1 ring-violet-100">
              <Bot className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900">Agentic AI Analyst</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Powered by Python FastAPI + Google ADK with SSE streaming and read-only tool-calling
              over your live portfolio.
            </p>
          </div>
        </section>

        {/* Engineering Highlights Strip */}
        <section className="card-elevated mt-10 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-indigo-300">
                <Cpu className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">Built with Production Backend Engineering</h2>
                <p className="text-xs text-slate-500">
                  Pessimistic row locking, idempotency keys, Redis Pub/Sub fanout, and JWT-verified AI tooling.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {ARCHITECTURE_PILLS.map((pill) => (
                <span
                  key={pill}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700"
                >
                  <Zap className="h-3 w-3 text-indigo-600" />
                  {pill}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Clean Footer Disclaimer */}
        <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-6 text-xs text-slate-500">
          <div className="flex items-center gap-2 font-semibold text-slate-700">
            <TrendingUp className="h-4 w-4 text-indigo-600" />
            <span>TradeX Paper-Trading Simulator</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1">
              <Database className="h-3.5 w-3.5 text-slate-400" />
              Educational Simulation Only
            </span>
            <span className="inline-flex items-center gap-1">
              <Activity className="h-3.5 w-3.5 text-emerald-500" />
              No Real Brokerage or Money Involved
            </span>
          </div>
        </footer>
      </main>
    </div>
  );
}
