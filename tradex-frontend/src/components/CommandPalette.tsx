import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Bot,
  Briefcase,
  ClipboardList,
  LayoutDashboard,
  Palette,
  Search,
  Shield,
  Star,
  TrendingUp,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMarket } from '../context/MarketContext';
import { useTheme } from '../context/ThemeContext';
import { formatINR, formatPercent } from '../utils/format';
import { StockAvatar } from './StockAvatar';

export const OPEN_COMMAND_PALETTE_EVENT = 'tradex:open-command-palette';

export function openCommandPalette() {
  window.dispatchEvent(new CustomEvent(OPEN_COMMAND_PALETTE_EVENT));
}

interface PaletteAction {
  id: string;
  group: 'Stocks' | 'Navigate' | 'Color Themes';
  title: string;
  subtitle: string;
  keywords: string;
  badge?: string;
  badgePositive?: boolean;
  swatch?: [string, string];
  icon: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
  quickTradeSymbol?: string;
}

export function CommandPalette() {
  const { user, isAuthenticated } = useAuth();
  const { stocksList, openOrderModal } = useMarket();
  const { themes, themeId, setTheme } = useTheme();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    const onCustomOpen = () => setOpen(true);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, onCustomOpen);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, onCustomOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const actions = useMemo<PaletteAction[]>(() => {
    const list: PaletteAction[] = [];

    if (isAuthenticated) {
      stocksList.forEach((stock) => {
        list.push({
          id: `stock-${stock.symbol}`,
          group: 'Stocks',
          title: stock.symbol,
          subtitle: `${stock.companyName} • ${stock.sector}`,
          keywords: `${stock.symbol} ${stock.companyName} ${stock.sector} trade buy sell`,
          badge: `${formatINR(stock.currentPrice)} (${formatPercent(stock.changePercentage)})`,
          badgePositive: stock.changePercentage >= 0,
          icon: TrendingUp,
          quickTradeSymbol: stock.symbol,
          onSelect: () => {
            setOpen(false);
            navigate(`/market/${stock.symbol}`);
          },
        });
      });

      const navRoutes = [
        { to: '/dashboard', title: 'Dashboard', subtitle: 'Account summary & top movers', icon: LayoutDashboard },
        { to: '/market', title: 'Market Overview', subtitle: 'Live simulated stocks & search', icon: TrendingUp },
        { to: '/watchlists', title: 'Watchlists', subtitle: 'Manage your tracked symbols', icon: Star },
        { to: '/portfolio', title: 'Portfolio & P&L', subtitle: 'Holdings chart & valuations', icon: Briefcase },
        { to: '/orders', title: 'Orders', subtitle: 'Pending limit orders & history', icon: ClipboardList },
        { to: '/trades', title: 'Executed Trades', subtitle: 'Completed buy & sell fills', icon: ClipboardList },
        { to: '/wallet', title: 'Virtual Wallet', subtitle: 'Virtual cash & balance statements', icon: Wallet },
        { to: '/ai', title: 'AI Copilot', subtitle: 'Read-only portfolio & market analyst', icon: Bot },
        { to: '/notifications', title: 'Notifications', subtitle: 'Recent alerts and trade events', icon: Bell },
        { to: '/profile', title: 'Profile & Security', subtitle: 'Account details & settings', icon: User },
      ];

      if (user?.role === 'ROLE_ADMIN') {
        navRoutes.push({
          to: '/admin',
          title: 'Admin Console',
          subtitle: 'Manage stocks, ticks & platform health',
          icon: Shield,
        });
      }

      navRoutes.forEach((r) => {
        list.push({
          id: `nav-${r.to}`,
          group: 'Navigate',
          title: r.title,
          subtitle: r.subtitle,
          keywords: `${r.title} ${r.subtitle} ${r.to}`,
          icon: r.icon,
          onSelect: () => {
            setOpen(false);
            navigate(r.to);
          },
        });
      });
    } else {
      list.push(
        {
          id: 'nav-login',
          group: 'Navigate',
          title: 'Sign In',
          subtitle: 'Access your paper-trading terminal',
          keywords: 'login sign in account',
          icon: User,
          onSelect: () => {
            setOpen(false);
            navigate('/login');
          },
        },
        {
          id: 'nav-register',
          group: 'Navigate',
          title: 'Open Free Account',
          subtitle: 'Start with ₹1,00,000 simulated virtual cash',
          keywords: 'register sign up free account',
          icon: TrendingUp,
          onSelect: () => {
            setOpen(false);
            navigate('/register');
          },
        }
      );
    }

    themes.forEach((t) => {
      list.push({
        id: `theme-${t.id}`,
        group: 'Color Themes',
        title: `Theme: ${t.name}`,
        subtitle: `${t.subtitle} (${t.mode === 'dark' ? 'Dark' : 'Light'})${t.id === themeId ? ' • Active' : ''}`,
        keywords: `theme color dark light mode ${t.name} ${t.subtitle} ${t.mode}`,
        swatch: [t.swatches[1], t.swatches[2]],
        icon: Palette,
        onSelect: () => {
          setTheme(t.id);
          setOpen(false);
        },
      });
    });

    return list;
  }, [isAuthenticated, navigate, setTheme, stocksList, themeId, themes, user?.role]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      const topStocks = actions.filter((a) => a.group === 'Stocks').slice(0, 5);
      const topNav = actions.filter((a) => a.group === 'Navigate').slice(0, 5);
      const allThemes = actions.filter((a) => a.group === 'Color Themes');
      return [...topStocks, ...topNav, ...allThemes];
    }
    return actions.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
    );
  }, [actions, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      filtered[activeIndex].onSelect();
    }
  };

  const groups: Array<'Stocks' | 'Navigate' | 'Color Themes'> = [
    'Stocks',
    'Navigate',
    'Color Themes',
  ];

  let runningIdx = -1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick command palette"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 px-4 pt-[12vh] backdrop-blur-sm"
    >
      <div className="animate-popover card-elevated w-full max-w-xl overflow-hidden shadow-2xl">
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-indigo-600" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search stocks, jump to a page, or switch color themes..."
            className="w-full bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No matching stocks, pages, or themes found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            groups.map((group) => {
              const items = filtered.filter((item) => item.group === group);
              if (items.length === 0) return null;
              return (
                <div key={group} className="mb-2 last:mb-0">
                  <p className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    {group}
                  </p>
                  <div className="space-y-0.5">
                    {items.map((item) => {
                      runningIdx += 1;
                      const currentIdx = runningIdx;
                      const isActive = currentIdx === activeIndex;
                      const Icon = item.icon;
                      return (
                        <div
                          key={item.id}
                          onMouseEnter={() => setActiveIndex(currentIdx)}
                          className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition ${
                            isActive ? 'bg-indigo-50 ring-1 ring-indigo-200/70' : 'hover:bg-slate-50'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={item.onSelect}
                            className="flex flex-1 items-center gap-3 text-left"
                          >
                            {item.swatch ? (
                              <span
                                className="h-8 w-8 shrink-0 rounded-lg border border-black/10 shadow-sm"
                                style={{
                                  background: `linear-gradient(135deg, ${item.swatch[0]}, ${item.swatch[1]})`,
                                }}
                              />
                            ) : item.quickTradeSymbol ? (
                              <StockAvatar
                                symbol={item.quickTradeSymbol}
                                sector={item.subtitle.split('•')[1]?.trim()}
                                size="sm"
                              />
                            ) : (
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-indigo-600">
                                <Icon className="h-4 w-4" />
                              </span>
                            )}
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-slate-900">
                                {item.title}
                              </p>
                              <p className="truncate text-xs text-slate-500">{item.subtitle}</p>
                            </div>
                          </button>

                          <div className="flex shrink-0 items-center gap-2">
                            {item.badge && (
                              <span
                                className={`hidden font-mono text-xs font-semibold tabular-nums sm:inline ${
                                  item.badgePositive ? 'text-emerald-600' : 'text-rose-600'
                                }`}
                              >
                                {item.badge}
                              </span>
                            )}
                            {item.quickTradeSymbol ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpen(false);
                                  openOrderModal(item.quickTradeSymbol!, 'BUY');
                                }}
                                className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white transition hover:opacity-90"
                              >
                                Trade
                              </button>
                            ) : (
                              <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2 text-[11px] text-slate-500">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px]">↑↓</kbd>{' '}
              Navigate
            </span>
            <span>
              <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px]">↵</kbd>{' '}
              Open
            </span>
            <span>
              <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px]">Esc</kbd>{' '}
              Close
            </span>
          </div>
          <span className="font-semibold text-indigo-600">TradeX Quick Jump</span>
        </div>
      </div>
    </div>
  );
}
