import { Link } from 'react-router-dom';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMarket } from '../context/MarketContext';
import { formatINR, formatPercent } from '../utils/format';

export function MarketTickerBar() {
  const { isAuthenticated } = useAuth();
  const { stocksList, tickDirections } = useMarket();

  if (!isAuthenticated || stocksList.length === 0) {
    return null;
  }

  // Duplicate list to produce a seamless continuous ticker tape loop
  const tapeItems = [...stocksList, ...stocksList];

  return (
    <div className="theme-ticker relative overflow-hidden">
      <div className="mx-auto flex h-9 max-w-7xl items-center">
        <div className="z-10 flex h-full shrink-0 items-center gap-1.5 border-r border-slate-200/80 px-3 text-[10px] font-extrabold uppercase tracking-widest text-indigo-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Tape
        </div>

        <div className="relative flex-1 overflow-hidden">
          <div className="ticker-track items-center gap-6 px-4">
            {tapeItems.map((stock, idx) => {
              const isPositive = stock.changePercentage >= 0;
              const dir = tickDirections[stock.symbol];
              return (
                <Link
                  key={`${stock.symbol}-${idx}`}
                  to={`/market/${stock.symbol}`}
                  className={`inline-flex items-center gap-2 rounded-lg px-2 py-0.5 text-xs transition hover:bg-indigo-50 ${
                    dir === 'up'
                      ? 'bg-emerald-50'
                      : dir === 'down'
                        ? 'bg-rose-50'
                        : ''
                  }`}
                >
                  <span className="font-bold tracking-wide text-slate-900">
                    {stock.symbol}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-slate-700">
                    {formatINR(stock.currentPrice)}
                  </span>
                  <span
                    className={`inline-flex items-center gap-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                      isPositive ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {isPositive ? (
                      <TrendingUp className="h-3 w-3" />
                    ) : (
                      <TrendingDown className="h-3 w-3" />
                    )}
                    {formatPercent(stock.changePercentage)}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
