import { CheckCircle2, Shield } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

export function DashboardHome() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-orange-600">Authenticated Session Active</p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">
                Welcome to TradeX, {user?.fullName}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Signed in as <span className="font-medium text-slate-800">{user?.email}</span>
              </p>
            </div>

            <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700">
              <Shield className="h-4 w-4 text-orange-600" />
              Role: {user?.role}
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <p className="font-semibold">Phase 8 Step 1 (Auth &amp; Routing) is live!</p>
                <p className="mt-1 text-emerald-700">
                  Your JWT access token and automatic refresh-token flow are wired to Spring Boot.
                  Next up, we will add the live Market Overview, Watchlists, Wallet, Trading Modal,
                  Portfolio P&amp;L, and AI Assistant pages.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
