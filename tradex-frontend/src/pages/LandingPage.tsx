import { Link, Navigate } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Compass,
  LineChart,
  Palette,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
  Zap,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { StockAvatar } from '../components/StockAvatar';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const PREVIEW_STOCKS = [
  { symbol: 'RELIANCE', name: 'Reliance Industries', sector: 'Energy', price: '₹2,948.50', change: '+1.84%', positive: true },
  { symbol: 'ITC', name: 'ITC Limited', sector: 'FMCG', price: '₹542.80', change: '+2.14%', positive: true },
  { symbol: 'HDFCBANK', name: 'HDFC Bank Ltd', sector: 'Banking', price: '₹1,684.75', change: '-0.42%', positive: false },
  { symbol: 'INFY', name: 'Infosys Limited', sector: 'IT', price: '₹1,842.40', change: '+1.95%', positive: true },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const { themeId, themes, setTheme } = useTheme();

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen pb-14">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Signature Architectural Hero with Geometric Mesh & Orbital Accents */}
        <section className="hero-gradient hero-mesh relative overflow-hidden rounded-[2rem] p-7 text-white sm:p-11 lg:p-14">
          {/* Decorative geometric rings & prisms */}
          <svg
            className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] opacity-20"
            viewBox="0 0 400 400"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="200" cy="200" r="185" stroke="white" strokeWidth="1" strokeDasharray="6 8" />
            <circle cx="200" cy="200" r="135" stroke="white" strokeWidth="1" />
            <polygon points="200,55 325,128 325,272 200,345 75,272 75,128" stroke="white" strokeWidth="1" strokeOpacity="0.65" />
          </svg>
          <div className="pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-white/10 blur-3xl" />

          <div className="relative grid items-center gap-10 lg:grid-cols-12">
            {/* Left Editorial Copy */}
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  100% Paper Trading • Zero Real Risk
                </span>
                <span className="keep-white inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-mono text-xs font-bold text-slate-900 shadow-sm">
                  ₹1,00,000 Virtual Cash
                </span>
              </div>

              <h1 className="mt-6 text-3xl font-extrabold leading-[1.12] tracking-tight sm:text-5xl">
                Trade Smarter, Learn Faster —{' '}
                <span className="bg-gradient-to-r from-amber-200 via-white to-emerald-200 bg-clip-text text-transparent">
                  Risk-Free.
                </span>
              </h1>

              <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
                Experience a modern trading workspace built for practice and clarity. Place Market
                &amp; Limit orders on live simulated equities, visualize your portfolio allocation,
                and chat with an AI market copilot.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link to="/register" className="hero-cta-primary px-6 py-3.5 text-sm sm:text-base">
                  Open Free Account
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="glass-pill inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/20 sm:text-base"
                >
                  Sign In to Workspace
                </Link>
              </div>

              {/* Interactive Live Color Theme Preview Bar */}
              <div className="mt-6 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-white/75">
                  <Palette className="h-3.5 w-3.5" />
                  Theme:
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

              {/* Key Metric Strip */}
              <div className="mt-8 grid max-w-xl grid-cols-3 gap-4 border-t border-white/15 pt-6">
                <div>
                  <p className="font-mono text-lg font-extrabold text-white sm:text-xl">₹1,00,000</p>
                  <p className="text-xs text-white/75">Starter Paper Balance</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-extrabold text-emerald-300 sm:text-xl">Live</p>
                  <p className="text-xs text-white/75">Simulated Price Pulse</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-extrabold text-amber-200 sm:text-xl">5 Themes</p>
                  <p className="text-xs text-white/75">Light &amp; Dark Modes</p>
                </div>
              </div>
            </div>

            {/* Right Interactive Terminal Preview Card */}
            <div className="lg:col-span-5">
              <div className="relative rounded-3xl border border-white/20 bg-slate-950/50 p-5 shadow-2xl backdrop-blur-xl">
                <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                  <div className="flex items-center gap-2">
                    <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-xs font-bold uppercase tracking-wider text-white/90">
                      Simulated Market Pulse
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
                    <TrendingUp className="h-3 w-3" />
                    +4.28%
                  </span>
                </div>

                {/* Equity Curve Card */}
                <div className="mt-4 rounded-2xl border border-white/10 bg-slate-900/65 p-4">
                  <div className="flex items-center justify-between text-xs text-white/75">
                    <span>Virtual Equity Curve</span>
                    <span className="font-mono font-bold text-white">₹1,04,280.00</span>
                  </div>
                  <svg viewBox="0 0 320 72" className="mt-2 h-16 w-full" aria-hidden="true">
                    <defs>
                      <linearGradient id="previewArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#34d399" stopOpacity="0.4" />
                        <stop offset="100%" stopColor="#34d399" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0 58 Q 35 50, 65 44 T 130 35 T 195 27 T 255 18 T 312 10 L 312 72 L 0 72 Z"
                      fill="url(#previewArea)"
                    />
                    <path
                      d="M0 58 Q 35 50, 65 44 T 130 35 T 195 27 T 255 18 T 312 10"
                      fill="none"
                      stroke="#34d399"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                    <circle cx="312" cy="10" r="4.5" fill="#34d399" />
                    <circle cx="312" cy="10" r="9" fill="#34d399" fillOpacity="0.28" />
                  </svg>
                </div>

                {/* Geometric Sector-Avatar Ticker List */}
                <div className="mt-3.5 space-y-2">
                  {PREVIEW_STOCKS.map((s) => (
                    <div
                      key={s.symbol}
                      className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.06] px-3 py-2.5 transition hover:bg-white/[0.12]"
                    >
                      <div className="flex items-center gap-2.5">
                        <StockAvatar symbol={s.symbol} sector={s.sector} size="sm" />
                        <div>
                          <p className="text-xs font-extrabold tracking-wide text-white">{s.symbol}</p>
                          <p className="text-[11px] text-white/65">{s.name}</p>
                        </div>
                      </div>
                      <div className="text-right font-mono">
                        <p className="text-xs font-bold text-white">{s.price}</p>
                        <p
                          className={`inline-flex items-center gap-0.5 text-[11px] font-bold ${
                            s.positive ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          {s.positive ? (
                            <TrendingUp className="h-3 w-3" />
                          ) : (
                            <TrendingDown className="h-3 w-3" />
                          )}
                          {s.change}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-3.5 flex items-center justify-between text-[11px] text-white/75">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                    Instant Order Protection
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Bot className="h-3.5 w-3.5 text-amber-300" />
                    Built-in AI Copilot
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Hexagonal 3-Step Visual Journey */}
        <section className="card-elevated mt-8 p-6 sm:p-7">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="flex items-center gap-3.5">
              <span className="shape-hex flex h-10 w-10 shrink-0 items-center justify-center bg-indigo-600 font-mono text-sm font-extrabold text-white shadow-sm">
                01
              </span>
              <div>
                <p className="text-sm font-extrabold text-slate-900">Create Free Account</p>
                <p className="text-xs text-slate-500">Claim ₹1,00,000 in virtual cash instantly</p>
              </div>
            </div>

            <div className="hidden h-px flex-1 border-t border-dashed border-slate-300 md:block" />

            <div className="flex items-center gap-3.5">
              <span className="shape-chamfer flex h-10 w-10 shrink-0 items-center justify-center bg-indigo-600 font-mono text-sm font-extrabold text-white shadow-sm">
                02
              </span>
              <div>
                <p className="text-sm font-extrabold text-slate-900">Practice Live Trades</p>
                <p className="text-xs text-slate-500">Place Market &amp; Limit orders on moving stocks</p>
              </div>
            </div>

            <div className="hidden h-px flex-1 border-t border-dashed border-slate-300 md:block" />

            <div className="flex items-center gap-3.5">
              <span className="shape-octagon flex h-10 w-10 shrink-0 items-center justify-center bg-emerald-600 text-white shadow-sm">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-slate-900">Review P&amp;L &amp; Insights</p>
                <p className="text-xs text-slate-500">Interactive charts + AI market guidance</p>
              </div>
            </div>
          </div>
        </section>

        {/* Asymmetric Bento Feature Showcase */}
        <section className="mt-10 grid gap-5 lg:grid-cols-12">
          {/* Large Bento Tile: Geometric Sector Watchlist + Breadth */}
          <div className="bento-tile p-6 sm:p-7 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                  <Compass className="h-3.5 w-3.5" />
                  Visual Market Discovery
                </span>
                <h2 className="mt-3 text-xl font-extrabold tracking-tight text-slate-900">
                  Distinctive sector emblems &amp; live breadth
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Scan gainers, decliners, intraday curves, and custom watchlists without visual clutter.
                </p>
              </div>
            </div>

            {/* Simulated Market Sentiment Bar */}
            <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-emerald-600">▲ 75% Advancing</span>
                <span className="text-slate-500">Simulated Market Breadth</span>
                <span className="text-rose-600">25% Declining ▼</span>
              </div>
              <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div className="h-full w-3/4 rounded-l-full bg-gradient-to-r from-emerald-500 to-teal-400" />
                <div className="h-full w-1/4 rounded-r-full bg-gradient-to-r from-rose-400 to-rose-500" />
              </div>
            </div>

            {/* Sector Shapes Legend */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                { sym: 'RE', name: 'Energy', sector: 'Energy', shape: 'Hexagon' },
                { sym: 'HD', name: 'Banking', sector: 'Banking', shape: 'Shield' },
                { sym: 'IN', name: 'Tech / IT', sector: 'IT', shape: 'Chamfer' },
                { sym: 'TM', name: 'Auto', sector: 'Auto', shape: 'Octagon' },
              ].map((item) => (
                <div
                  key={item.name}
                  className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-2.5"
                >
                  <StockAvatar symbol={item.sym} sector={item.sector} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">{item.name}</p>
                    <p className="text-[10px] text-slate-500">{item.shape}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Bento Tile: AI Copilot Showcase */}
          <div className="bento-tile flex flex-col justify-between p-6 sm:p-7 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Copilot
                </span>
                <span className="shape-diamond flex h-9 w-9 items-center justify-center bg-indigo-600 text-white shadow-sm">
                  <Bot className="h-4 w-4" />
                </span>
              </div>

              <h2 className="mt-3 text-xl font-extrabold tracking-tight text-slate-900">
                Ask questions about your own portfolio
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Strictly read-only research companion that summarizes your holdings, P&amp;L, and
                order history in plain language.
              </p>
            </div>

            <div className="mt-5 space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2 text-xs font-medium text-white shadow-sm">
                How is my simulated portfolio doing today?
              </div>
              <div className="max-w-[92%] rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-700 shadow-sm">
                <p className="font-semibold text-slate-900">Simulated Portfolio Snapshot</p>
                <p className="mt-1 leading-relaxed text-slate-600">
                  Your virtual cash is <strong className="font-mono">₹1,00,000.00</strong>. Top
                  movers right now are <strong className="font-mono">ITC (+2.14%)</strong> and{' '}
                  <strong className="font-mono">INFY (+1.95%)</strong>.
                </p>
              </div>
            </div>
          </div>

          {/* Bottom 3 Geometric Feature Tiles */}
          <div className="bento-tile p-6 lg:col-span-4">
            <div className="shape-hex flex h-12 w-12 items-center justify-center bg-indigo-50 text-indigo-600">
              <Wallet className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-extrabold text-slate-900">Virtual Wallet &amp; Statements</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Top up or reset virtual funds anytime and review crystal-clear balance statements for
              every simulated buy, sell, and hold.
            </p>
          </div>

          <div className="bento-tile p-6 lg:col-span-4">
            <div className="shape-shield flex h-12 w-12 items-center justify-center bg-emerald-50 text-emerald-600">
              <LineChart className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-extrabold text-slate-900">Precision Order Controls</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Execute Market orders immediately or set custom Limit target prices that automatically
              fill when simulated prices cross your target.
            </p>
          </div>

          <div className="bento-tile p-6 lg:col-span-4">
            <div className="shape-octagon flex h-12 w-12 items-center justify-center bg-amber-50 text-amber-600">
              <Zap className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-extrabold text-slate-900">Tailored Color Workspaces</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Switch effortlessly between 5 curated Light &amp; Dark terminal themes plus instant{' '}
              <kbd className="rounded border border-slate-300 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px]">
                ⌘K
              </kbd>{' '}
              quick navigation.
            </p>
          </div>
        </section>

        {/* Clean Consumer Disclaimer Footer */}
        <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-4 text-xs text-slate-500">
          <p>
            <strong className="font-bold text-slate-900">TradeX Paper Trading</strong> — All quotes,
            balances, and orders are 100% simulated for education &amp; practice. No real money or
            financial advice.
          </p>
          <div className="flex items-center gap-4 font-semibold">
            <Link to="/register" className="text-indigo-600 hover:underline">
              Open Free Account
            </Link>
            <Link to="/login" className="text-slate-600 hover:text-slate-900">
              Sign In
            </Link>
          </div>
        </footer>
      </main>
    </div>
  );
}
