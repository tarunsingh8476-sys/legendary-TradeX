import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Bot,
  Briefcase,
  ClipboardList,
  LogOut,
  Menu,
  Shield,
  Star,
  TrendingUp,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMarket } from '../context/MarketContext';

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
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Link to={isAuthenticated ? '/dashboard' : '/'} className="flex items-center gap-2 shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-600 text-white shadow-sm">
              <TrendingUp className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">TradeX</span>
          </Link>
          <span className="hidden rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold tracking-wide text-amber-800 xl:inline-block">
            SIMULATED
          </span>
        </div>

        {isAuthenticated && user ? (
          <>
            <nav className="hidden items-center gap-1 lg:flex">
              {NAV_ITEMS.map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `rounded-lg px-2.5 py-1.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-orange-50 text-orange-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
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
                    `inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-orange-50 text-orange-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`
                  }
                >
                  <Shield className="h-3.5 w-3.5 text-orange-600" />
                  Admin
                </NavLink>
              )}
            </nav>

            <div className="flex items-center gap-2 sm:gap-3">
              <span
                title={wsConnected ? 'Live STOMP WebSocket connected' : 'Connecting to market feed'}
                className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 sm:inline-flex"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    wsConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'
                  }`}
                />
                {wsConnected ? 'Live' : 'Connecting'}
              </span>

              <Link
                to="/notifications"
                className="relative rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                title="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-orange-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>

              <Link
                to="/profile"
                className="hidden items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 sm:inline-flex"
                title="Profile & Settings"
              >
                <User className="h-4 w-4 text-slate-500" />
                <span className="max-w-[110px] truncate">{user.fullName}</span>
              </Link>

              <button
                onClick={handleLogout}
                className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 sm:inline-flex"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden xl:inline">Logout</span>
              </button>

              <button
                onClick={() => setMobileOpen((prev) => !prev)}
                className="rounded-lg border border-slate-200 p-2 text-slate-700 lg:hidden"
                aria-label="Toggle Menu"
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700"
            >
              Open Free Account
            </Link>
          </div>
        )}
      </div>

      {isAuthenticated && user && mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
          <div className="grid grid-cols-2 gap-1.5">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                    isActive ? 'bg-orange-50 text-orange-700' : 'text-slate-700 hover:bg-slate-100'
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
                `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive ? 'bg-orange-50 text-orange-700' : 'text-slate-700 hover:bg-slate-100'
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
                  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                    isActive ? 'bg-orange-50 text-orange-700' : 'text-slate-700 hover:bg-slate-100'
                  }`
                }
              >
                <Shield className="h-4 w-4 text-orange-600" />
                Admin
              </NavLink>
            )}
          </div>
          <button
            onClick={() => {
              setMobileOpen(false);
              handleLogout();
            }}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      )}
    </header>
  );
}
