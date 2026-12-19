import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const FEATURES = [
  {
    title: 'Resume-to-JD Heuristic Analyzer',
    description:
      'Compare student resumes against campus job descriptions to surface matched competencies, missing keywords, and actionable improvements.',
    badge: 'Student Tool',
  },
  {
    title: 'Role-Based AI Mock Interviews',
    description:
      'Practice 5-stage technical and behavioral interviews tailored to each target company role with structured feedback after every answer.',
    badge: 'Interactive Practice',
  },
  {
    title: 'Placement Cell Batch Analytics',
    description:
      'Empower T&P coordinators to publish campus job roles, monitor cohort readiness scores, and spot batch-wide skill gaps early.',
    badge: 'Admin Insights',
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const [health, setHealth] = useState({ status: 'checking', message: 'Checking API...' });

  const checkBackendHealth = useCallback(async () => {
    setHealth({ status: 'checking', message: 'Checking /api/health...' });
    try {
      const response = await api.get('/health');
      const ok = Boolean(response?.data?.success);
      setHealth({
        status: ok ? 'online' : 'degraded',
        message: response?.data?.message || 'API Reachable',
      });
    } catch {
      setHealth({
        status: 'offline',
        message: 'Backend offline (Day 2 mock mode active)',
      });
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get('/health')
      .then((response) => {
        if (!active) return;
        const ok = Boolean(response?.data?.success);
        setHealth({
          status: ok ? 'online' : 'degraded',
          message: response?.data?.message || 'API Reachable',
        });
      })
      .catch(() => {
        if (!active) return;
        setHealth({
          status: 'offline',
          message: 'Backend offline (Day 2 mock mode active)',
        });
      });

    return () => {
      active = false;
    };
  }, []);

  const badgeStyle = {
    checking: 'border-slate-200 bg-slate-100 text-slate-700',
    online: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    degraded: 'border-amber-200 bg-amber-50 text-amber-800',
    offline: 'border-rose-200 bg-rose-50 text-rose-800',
  }[health.status];

  const dotStyle = {
    checking: 'bg-slate-400 animate-pulse',
    online: 'bg-emerald-500',
    degraded: 'bg-amber-500',
    offline: 'bg-rose-500',
  }[health.status];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white px-6 py-12 shadow-xs sm:px-12 sm:py-16">
        <div className="max-w-3xl">
          {/* Live Backend Health Status Badge */}
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <span
              role="status"
              aria-live="polite"
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-semibold ${badgeStyle}`}
            >
              <span aria-hidden="true" className={`h-2 w-2 rounded-full ${dotStyle}`} />
              <span>API /api/health: {health.message}</span>
            </span>
            <button
              type="button"
              onClick={checkBackendHealth}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
            >
              Refresh status
            </button>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Prepare your campus cohort for{' '}
            <span className="text-indigo-600">day-one placement readiness</span>.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
            CampusHire AI connects students and placement cells in one unified workspace:
            benchmark resumes against live campus job descriptions, rehearse role-specific mock
            interviews, and close cohort-wide skill gaps before recruiters arrive.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {user ? (
              <Link
                to={user.role === 'admin' ? '/admin' : '/student'}
                className="inline-flex items-center rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
              >
                Go to {user.role === 'admin' ? 'Admin' : 'Student'} Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex items-center rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                >
                  Sign In to Get Started
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section aria-labelledby="features-heading" className="mt-12">
        <div className="mb-6">
          <h2 id="features-heading" className="text-xl font-bold text-slate-900 sm:text-2xl">
            Built for Students &amp; Placement Coordinators
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            End-to-end preparation workflows tailored for campus recruitment drives.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {FEATURES.map((feature) => (
            <article
              key={feature.title}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs transition hover:border-indigo-200 hover:shadow-sm"
            >
              <div>
                <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                  {feature.badge}
                </span>
                <h3 className="mt-4 text-lg font-bold text-slate-900">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {feature.description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
