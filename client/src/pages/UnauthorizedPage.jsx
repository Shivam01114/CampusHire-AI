import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function UnauthorizedPage() {
  const { user } = useAuth();

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <div className="w-full rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-xl font-extrabold text-rose-600">
          403
        </span>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Access Restricted</h1>
        <p className="mt-2 text-sm text-slate-600">
          Your current role{' '}
          <span className="font-semibold capitalize text-slate-800">
            ({user?.role || 'guest'})
          </span>{' '}
          does not have permission to view this page.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Back to Home
          </Link>
          {user && (
            <Link
              to={user.role === 'admin' ? '/admin' : '/student'}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Go to My Dashboard
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
