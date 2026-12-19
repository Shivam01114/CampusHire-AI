import { useCallback, useEffect, useState } from 'react';
import EmptyState from '../components/ui/EmptyState';
import ErrorBanner from '../components/ui/ErrorBanner';
import Loader from '../components/ui/Loader';
import { createJob, getAllJobs } from '../services/jobService';
import { getAdminAnalytics } from '../services/scanService';

const INITIAL_JOB_FORM = {
  title: '',
  company: '',
  location: '',
  ctcRange: '',
  type: 'Full-Time',
  openings: 5,
  skillsInput: '',
  description: '',
};

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal & Form state
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_JOB_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [analyticsData, jobsList] = await Promise.all([
        getAdminAnalytics(),
        getAllJobs(),
      ]);
      setAnalytics(analyticsData);
      setJobs(jobsList);
    } catch (err) {
      setError(err.message || 'Failed to load placement analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([getAdminAnalytics(), getAllJobs()])
      .then(([analyticsData, jobsList]) => {
        if (!active) return;
        setAnalytics(analyticsData);
        setJobs(jobsList);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Failed to load placement analytics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!modalOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const validateJobForm = () => {
    const next = {};
    if (!form.title.trim()) next.title = 'Job title is required.';
    if (!form.company.trim()) next.company = 'Company name is required.';
    if (!form.skillsInput.trim()) next.skillsInput = 'Provide at least one required skill.';
    setFormErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!validateJobForm()) return;

    const parsedSkills = form.skillsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setSubmitting(true);
    try {
      const created = await createJob({
        title: form.title,
        company: form.company,
        location: form.location,
        ctcRange: form.ctcRange,
        type: form.type,
        openings: form.openings,
        skills: parsedSkills,
        description: form.description,
      });
      setJobs((prev) => [created, ...prev]);
      setForm(INITIAL_JOB_FORM);
      setFormErrors({});
      setModalOpen(false);
    } catch (err) {
      setSubmitError(err.message || 'Could not create job role.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Placement Cell Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {analytics?.batchName || 'Cohort Overview'} — Monitor readiness and manage campus drives.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
        >
          + Create Job Role
        </button>
      </div>

      <ErrorBanner message={error} onRetry={loadDashboardData} />

      {loading ? (
        <div className="flex min-h-[45vh] items-center justify-center rounded-2xl border border-slate-200 bg-white">
          <Loader label="Loading cohort analytics..." size="lg" />
        </div>
      ) : (
        <>
          {/* Batch Readiness Summary Cards */}
          <section aria-label="Batch readiness metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Students Assessed
              </p>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {analytics?.totalStudentsAssessed ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {analytics?.totalScansRun ?? 0} total scans run
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Avg Batch Readiness
              </p>
              <p className="mt-2 text-3xl font-extrabold text-indigo-600">
                {analytics?.avgReadinessScore ?? 0}%
              </p>
              <p className="mt-1 text-xs text-slate-500">Across active campus JDs</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Interview-Ready Cohort
              </p>
              <p className="mt-2 text-3xl font-extrabold text-emerald-600">
                {analytics?.interviewReadyStudents ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">Scoring 75%+ heuristic fit</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Active Job Roles
              </p>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">{jobs.length}</p>
              <p className="mt-1 text-xs text-slate-500">Open for student matching</p>
            </div>
          </section>

          <div className="grid gap-8 lg:grid-cols-12">
            {/* Skill-Gap Breakdown Bars */}
            <section
              aria-labelledby="skill-gap-heading"
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs lg:col-span-6"
            >
              <h2 id="skill-gap-heading" className="text-lg font-bold text-slate-900">
                Cohort Skill-Gap Breakdown
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Proficiency vs. skill gap percentage across student resume scans.
              </p>

              <div className="mt-5 space-y-4">
                {(analytics?.skillGaps || []).map((item) => (
                  <div key={item.skill}>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">{item.skill}</span>
                      <span className="text-slate-600">
                        <strong className="text-rose-600">{item.gapPercent}% gap</strong> ·{' '}
                        {item.studentsAffected} students
                      </span>
                    </div>
                    <div className="flex h-3 w-full overflow-hidden rounded-full bg-rose-100">
                      <div
                        title={`Proficiency: ${item.proficiencyPercent}%`}
                        className="bg-indigo-600 transition-all"
                        style={{ width: `${item.proficiencyPercent}%` }}
                      />
                    </div>
                    <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                      <span>Proficient: {item.proficiencyPercent}%</span>
                      <span>Gap: {item.gapPercent}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Posted Job Roles List */}
            <section
              aria-labelledby="admin-jobs-heading"
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs lg:col-span-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 id="admin-jobs-heading" className="text-lg font-bold text-slate-900">
                    Published Job Roles
                  </h2>
                  <p className="text-xs text-slate-500">
                    Visible immediately to students on the Student Dashboard.
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                  {jobs.length} roles
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {jobs.length === 0 ? (
                  <EmptyState
                    title="No job roles published"
                    subtitle="Create your first campus job role to enable student resume matching."
                    actionLabel="Create Job Role"
                    onAction={() => setModalOpen(true)}
                  />
                ) : (
                  jobs.map((job) => (
                    <article
                      key={job._id}
                      className="rounded-xl border border-slate-200 p-4 transition hover:border-indigo-200"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">{job.title}</h3>
                          <p className="text-xs text-slate-500">
                            {job.company} · {job.location} · {job.ctcRange}
                          </p>
                        </div>
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                          {job.openings} openings
                        </span>
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {job.skills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </article>
                  ))
                )}
              </div>
            </section>
          </div>
        </>
      )}

      {/* Job Role Creation Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-job-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 id="create-job-modal-title" className="text-lg font-bold text-slate-900">
                Create Campus Job Role
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <ErrorBanner message={submitError} className="mt-4" />

            <form onSubmit={handleCreateJob} noValidate className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="job-title" className="block text-xs font-semibold text-slate-700">
                    Role Title <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="job-title"
                    name="title"
                    type="text"
                    value={form.title}
                    onChange={handleFieldChange}
                    aria-required="true"
                    placeholder="e.g. Backend Engineer"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                  {formErrors.title && (
                    <p className="mt-1 text-xs text-rose-600">{formErrors.title}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="job-company" className="block text-xs font-semibold text-slate-700">
                    Company Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="job-company"
                    name="company"
                    type="text"
                    value={form.company}
                    onChange={handleFieldChange}
                    aria-required="true"
                    placeholder="e.g. Acme Cloud"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                  {formErrors.company && (
                    <p className="mt-1 text-xs text-rose-600">{formErrors.company}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="job-location" className="block text-xs font-semibold text-slate-700">
                    Location
                  </label>
                  <input
                    id="job-location"
                    name="location"
                    type="text"
                    value={form.location}
                    onChange={handleFieldChange}
                    placeholder="Bengaluru"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="job-ctc" className="block text-xs font-semibold text-slate-700">
                    CTC / Stipend
                  </label>
                  <input
                    id="job-ctc"
                    name="ctcRange"
                    type="text"
                    value={form.ctcRange}
                    onChange={handleFieldChange}
                    placeholder="12 - 16 LPA"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="job-openings" className="block text-xs font-semibold text-slate-700">
                    Openings
                  </label>
                  <input
                    id="job-openings"
                    name="openings"
                    type="number"
                    min="1"
                    value={form.openings}
                    onChange={handleFieldChange}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="job-skills" className="block text-xs font-semibold text-slate-700">
                  Required Skills (comma-separated) <span className="text-rose-600">*</span>
                </label>
                <input
                  id="job-skills"
                  name="skillsInput"
                  type="text"
                  value={form.skillsInput}
                  onChange={handleFieldChange}
                  aria-required="true"
                  placeholder="React, Node.js, MongoDB, Docker"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
                {formErrors.skillsInput && (
                  <p className="mt-1 text-xs text-rose-600">{formErrors.skillsInput}</p>
                )}
              </div>

              <div>
                <label htmlFor="job-desc" className="block text-xs font-semibold text-slate-700">
                  Role Description
                </label>
                <textarea
                  id="job-desc"
                  name="description"
                  rows={3}
                  value={form.description}
                  onChange={handleFieldChange}
                  placeholder="Outline key responsibilities and expectations..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {submitting ? 'Publishing...' : 'Publish Job Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
