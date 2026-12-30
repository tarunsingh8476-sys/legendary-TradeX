import { CheckCircle2, KeyRound, Mail, Shield, User as UserIcon } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { formatDateTime } from '../utils/format';

export function ProfilePage() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="hero-gradient mb-6 rounded-2xl p-6 text-white shadow-hero">
          <h1 className="text-2xl font-extrabold tracking-tight">Profile &amp; Security Settings</h1>
          <p className="mt-1 text-sm text-indigo-100/90">
            Account details retrieved securely from Spring Security context (`/api/auth/me`).
          </p>
        </header>

        <div className="card-elevated space-y-6 p-6">
          <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
              <UserIcon className="h-7 w-7" />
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
                Account Role
              </div>
              <p className="mt-1.5 text-sm font-bold text-slate-900">{user?.role}</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <KeyRound className="h-4 w-4 text-blue-600" />
                Authentication Provider
              </div>
              <p className="mt-1.5 text-sm font-bold text-slate-900">{user?.authProvider || 'LOCAL'}</p>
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
              JWT tokens automatically refresh every 15 minutes while signed in.
            </p>
            <button
              onClick={logout}
              className="rounded-xl border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
            >
              Sign Out Session
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
