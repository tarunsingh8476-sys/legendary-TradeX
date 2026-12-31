import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Bot,
  Briefcase,
  ClipboardList,
  LogOut,
  Menu,
  Search,
  Shield,
  Sparkles,
  Star,
  TrendingUp,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMarket } from '../context/MarketContext';
import { openCommandPalette } from './CommandPalette';
import { MarketTickerBar } from './MarketTickerBar';
import { ThemeSwitcher } from './ThemeSwitcher';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: TrendingUp },
  { to: '/market', label: 'Market', icon: TrendingUp },
  { to: '/watchlists', label: 'Watchlists', icon: Star },
  { to: '/portfolio', label: 'Portfolio', icon: Briefcase },
  { to: '/orders', label: 'Orders', icon: ClipboardList },
  { to: '/trades', label: 'Trades', icon: ClipboardList },
  { to: '/wallet', label: 'Wallet', icon: Wallet },
  { to: '/ai', label: 'AI Analyst', icon: Bot },
];

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { wsConnected, unreadCount } = useMarket();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="sticky top-0 z-30">
      <header className="theme-navbar shadow-[0_1px_14px_rgba(15,23,42,0.04)]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <Link to={isAuthenticated ? '/dashboard' : '/'} className="group flex items-center gap-2.5 shrink-0">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-md transition group-hover:scale-105"
                style={{ background: 'var(--hero-gradient)' }}
              >
                <TrendingUp className="h-5 w-5" />
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-extrabold tracking-tight text-slate-900">
                  Trade<span className="text-indigo-600">X</span>
                </span>
              </div>
            </Link>
            <span className="hidden items-center gap-1 rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-700 2xl:inline-flex">
              <Sparkles className="h-2.5 w-2.5" />
              Simulated
            </span>
          </div>

          {isAuthenticated && user ? (
            <>
              <nav className="hidden items-center gap-0.5 lg:flex">
                {NAV_ITEMS.map(({ to, label }) => (
                  <NavLink
                    key={to}
                    to={to}
                    className={({ isActive }) =>
                      `whitespace-nowrap rounded-xl px-2 py-1.5 text-[13px] font-semibold transition ${
                        isActive
                          ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/70'
                          : 'text-slate-600 hover:bg-slate-100/90 hover:text-slate-900'
                      }`
                    }
                  >
                    {label}
                  </NavLink>
                ))}
                {user.role === 'ROLE_ADMIN' && (
                  <NavLink
                    to="/admin"
                    className={({ isActive }) =>
                      `inline-flex whitespace-nowrap items-center gap-1 rounded-xl px-2 py-1.5 text-[13px] font-semibold transition ${
                        isActive
                          ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/70'
                          : 'text-slate-600 hover:bg-slate-100/90 hover:text-slate-900'
                      }`
                    }
                  >
                    <Shield className="h-3.5 w-3.5 text-indigo-600" />
                    Admin
                  </NavLink>
                )}
              </nav>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={openCommandPalette}
                  className="hidden items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-2 py-1.5 text-xs font-medium text-slate-500 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700 md:inline-flex"
                  title="Quick search stocks, pages & themes (Ctrl+K)"
                >
                  <Search className="h-3.5 w-3.5" />
                  <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500">
                    ⌘K
                  </kbd>
                </button>

                <span
                  title={wsConnected ? 'Live STOMP WebSocket connected' : 'Connecting to market feed'}
                  className={`hidden items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-1 text-[11px] font-semibold 2xl:inline-flex ${
                    wsConnected
                      ? 'border-emerald-200 bg-emerald-50/90 text-emerald-700'
                      : 'border-amber-200 bg-amber-50/90 text-amber-700'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      wsConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'
                    }`}
                  />
                  {wsConnected ? 'Live' : 'Syncing'}
                </span>

                <ThemeSwitcher compact />

                <Link
                  to="/notifications"
                  className="relative rounded-xl border border-slate-200/90 bg-white p-2 text-slate-600 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700"
                  title="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white shadow-sm">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Link>

                <Link
                  to="/profile"
                  className="hidden items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700 sm:inline-flex"
                  title={`Profile & Appearance (${user.fullName})`}
                >
                  <User className="h-4 w-4 text-indigo-500" />
                  <span className="hidden max-w-[82px] truncate xl:inline">{user.fullName}</span>
                </Link>

                <button
                  onClick={handleLogout}
                  className="hidden items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white p-2 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 sm:inline-flex"
                  title="Logout"
                  aria-label="Logout"
                >
                  <LogOut className="h-4 w-4" />
                </button>

                <button
                  onClick={() => setMobileOpen((prev) => !prev)}
                  className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700 shadow-sm lg:hidden"
                  aria-label="Toggle Menu"
                >
                  {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 sm:gap-2.5">
              <ThemeSwitcher />
              <Link
                to="/login"
                className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="btn-primary-gradient px-4 py-2 text-sm"
              >
                Open Free Account
              </Link>
            </div>
          )}
        </div>

        {isAuthenticated && user && mobileOpen && (
          <div className="border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                openCommandPalette();
              }}
              className="mb-3 flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-500"
            >
              <Search className="h-3.5 w-3.5" />
              Search stocks, pages &amp; themes...
            </button>
            <div className="grid grid-cols-2 gap-1.5">
              {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold ${
                      isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700 hover:bg-slate-100'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </NavLink>
              ))}
              <NavLink
                to="/profile"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold ${
                    isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700 hover:bg-slate-100'
                  }`
                }
              >
                <User className="h-4 w-4" />
                Profile
              </NavLink>
              {user.role === 'ROLE_ADMIN' && (
                <NavLink
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold ${
                      isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700 hover:bg-slate-100'
                    }`
                  }
                >
                  <Shield className="h-4 w-4 text-indigo-600" />
                  Admin
                </NavLink>
              )}
            </div>
            <button
              onClick={() => {
                setMobileOpen(false);
                handleLogout();
              }}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2 text-sm font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        )}
      </header>
      <MarketTickerBar />
    </div>
  );
}
