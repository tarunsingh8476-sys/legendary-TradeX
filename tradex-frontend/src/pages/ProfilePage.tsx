import { Check, CheckCircle2, KeyRound, Mail, Moon, Palette, Shield, Sun, User as UserIcon } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { formatDateTime } from '../utils/format';

export function ProfilePage() {
  const { user, logout } = useAuth();
  const { themeId, themes, setTheme } = useTheme();

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="hero-gradient hero-mesh mb-6 overflow-hidden rounded-3xl p-6 text-white">
          <h1 className="text-2xl font-extrabold tracking-tight">Profile &amp; Workspace Preferences</h1>
          <p className="mt-1 text-sm text-white/85">
            Manage your account overview, security status, and personalized color themes.
          </p>
        </header>

        <div className="card-elevated space-y-6 p-6">
          <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
            <div className="shape-hex flex h-14 w-14 items-center justify-center bg-indigo-50 text-indigo-600">
              <UserIcon className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">{user?.fullName}</h2>
              <p className="text-sm text-slate-600">{user?.email}</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <Shield className="h-4 w-4 text-indigo-600" />
                Account Tier
              </div>
              <p className="mt-1.5 text-sm font-bold text-slate-900">
                {user?.role === 'ROLE_ADMIN' ? 'Workspace Administrator' : 'Standard Trader'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <KeyRound className="h-4 w-4 text-blue-600" />
                Sign-In Method
              </div>
              <p className="mt-1.5 text-sm font-bold text-slate-900">
                {user?.authProvider === 'GOOGLE' ? 'Google Account' : 'Email & Password'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <Mail className="h-4 w-4 text-emerald-600" />
                Email Verification Status
              </div>
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                {user?.emailVerified === false ? 'Pending Verification' : 'Verified'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Member Since</p>
              <p className="mt-1.5 text-sm font-semibold text-slate-900">
                {formatDateTime(user?.createdAt)}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-5">
            <p className="text-xs text-slate-500">
              Your session stays securely signed in automatically while you trade.
            </p>
            <button
              onClick={logout}
              className="rounded-xl border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
            >
              Sign Out Session
            </button>
          </div>
        </div>

        {/* Appearance & Color Theme Studio */}
        <section className="card-elevated mt-6 p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
                <Palette className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-base font-bold text-slate-900">Terminal Color Theme</h2>
                <p className="text-xs text-slate-500">
                  Saved automatically in your browser — also switchable anytime via ⌘K / Ctrl+K.
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {themes.map((item) => {
              const active = item.id === themeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTheme(item.id)}
                  className={`group relative flex flex-col rounded-2xl border p-3.5 text-left transition ${
                    active
                      ? 'border-indigo-200 bg-indigo-50 ring-2 ring-indigo-200/70'
                      : 'border-slate-200 bg-slate-50/70 hover:border-indigo-200'
                  }`}
                >
                  {/* Mini Terminal Preview Bar */}
                  <div
                    className="mb-3 h-14 w-full overflow-hidden rounded-xl border border-black/10 p-2"
                    style={{ backgroundColor: item.swatches[0] }}
                  >
                    <div
                      className="h-4 w-full rounded-md"
                      style={{
                        background: `linear-gradient(135deg, ${item.swatches[1]}, ${item.swatches[2]})`,
                      }}
                    />
                    <div className="mt-2 flex gap-1.5">
                      <span
                        className="h-2.5 w-10 rounded-full opacity-80"
                        style={{ backgroundColor: item.swatches[1] }}
                      />
                      <span
                        className="h-2.5 w-6 rounded-full opacity-50"
                        style={{ backgroundColor: item.swatches[2] }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-slate-900">{item.name}</p>
                      <p className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        {item.mode === 'dark' ? (
                          <Moon className="h-3 w-3" />
                        ) : (
                          <Sun className="h-3 w-3" />
                        )}
                        {item.subtitle}
                      </p>
                    </div>
                    {active && (
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-white shadow-sm">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
