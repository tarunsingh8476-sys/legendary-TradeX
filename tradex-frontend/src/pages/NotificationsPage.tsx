import { Bell, CheckCheck, Radio, Trash2 } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useMarket } from '../context/MarketContext';
import { formatDateTime } from '../utils/format';

export function NotificationsPage() {
  const { notifications, unreadCount, wsConnected, markAllRead, clearNotifications } = useMarket();

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="hero-gradient mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6 text-white shadow-hero">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Notifications &amp; Live Alerts</h1>
            <p className="mt-1 flex items-center gap-2 text-sm text-indigo-100/90">
              <Radio className={`h-4 w-4 ${wsConnected ? 'text-emerald-300' : 'text-amber-300'}`} />
              WebSocket /topic/trades stream: {wsConnected ? 'Connected' : 'Reconnecting...'} ({unreadCount} unread)
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={markAllRead}
              disabled={unreadCount === 0}
              className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20 disabled:opacity-50"
            >
              <CheckCheck className="h-4 w-4" />
              Mark All Read
            </button>
            <button
              onClick={clearNotifications}
              disabled={notifications.length === 0}
              className="keep-white inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-rose-600 shadow-sm transition hover:bg-rose-50 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              Clear
            </button>
          </div>
        </header>

        {notifications.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
            <Bell className="mx-auto mb-3 h-8 w-8 text-slate-300" />
            No notifications yet. Place an order, deposit virtual money, or wait for a limit fill to see live alerts here!
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`card-elevated p-4 ${
                  n.read ? '' : 'border-indigo-300 ring-2 ring-indigo-500/15'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          n.severity === 'success'
                            ? 'bg-emerald-500'
                            : n.severity === 'warning'
                              ? 'bg-amber-500'
                              : n.severity === 'error'
                                ? 'bg-rose-500'
                                : 'bg-blue-500'
                        }`}
                      />
                      <h3 className="text-sm font-bold text-slate-900">{n.title}</h3>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                  </div>
                  <span className="text-xs text-slate-400 whitespace-nowrap">
                    {formatDateTime(n.timestamp)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
