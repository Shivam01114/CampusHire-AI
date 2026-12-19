import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/ui/EmptyState';
import ErrorBanner from '../components/ui/ErrorBanner';
import Loader from '../components/ui/Loader';
import { useAuth } from '../context/AuthContext';
import { getAllJobs, getJobs } from '../services/jobService';
import { analyzeResume, getStudentScans } from '../services/scanService';

const PAGE_LIMIT = 4;

export default function StudentDashboard() {
  const { user } = useAuth();

  // Paginated Job Roles table state
  const [jobsData, setJobsData] = useState({ items: [], total: 0, page: 1, totalPages: 1 });
  const [allJobs, setAllJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  // Student Resume Scans state
  const [scans, setScans] = useState([]);
  const [scansLoading, setScansLoading] = useState(true);
  const [scansError, setScansError] = useState('');

  // Heuristic Analyzer state
  const [selectedJobId, setSelectedJobId] = useState('');
  const [resumeFileName, setResumeFileName] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState('');
  const [latestResult, setLatestResult] = useState(null);

  const userId = user?.id;

  const loadJobs = useCallback(async () => {
    setJobsLoading(true);
    setJobsError('');
    try {
      const [paginated, catalog] = await Promise.all([
        getJobs({ page, limit: PAGE_LIMIT, search, sortBy, sortOrder }),
        getAllJobs(),
      ]);
      setJobsData(paginated);
      setAllJobs(catalog);
      setSelectedJobId((prev) => prev || catalog[0]?._id || '');
    } catch (err) {
      setJobsError(err.message || 'Failed to load campus job roles.');
    } finally {
      setJobsLoading(false);
    }
  }, [page, search, sortBy, sortOrder]);

  const loadScans = useCallback(async () => {
    setScansLoading(true);
    setScansError('');
    try {
      const data = await getStudentScans(userId);
      setScans(data);
      setLatestResult((prev) => prev || data[0] || null);
    } catch (err) {
      setScansError(err.message || 'Failed to load your resume scans.');
    } finally {
      setScansLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadJobs();
    });
    return () => {
      active = false;
    };
  }, [loadJobs]);

  useEffect(() => {
    let active = true;
    getStudentScans(userId)
      .then((data) => {
        if (!active) return;
        setScans(data);
        setLatestResult((prev) => prev || data[0] || null);
      })
      .catch((err) => {
        if (!active) return;
        setScansError(err.message || 'Failed to load your resume scans.');
      })
      .finally(() => {
        if (active) setScansLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const averageHeuristicScore = useMemo(() => {
    if (scans.length === 0) return 0;
    const sum = scans.reduce((acc, scan) => acc + (scan.heuristicScore || 0), 0);
    return Math.round(sum / scans.length);
  }, [scans]);

  const selectedJobRole = useMemo(
    () => allJobs.find((job) => job._id === selectedJobId) || null,
    [allJobs, selectedJobId]
  );

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleSortChange = (e) => {
    setSortBy(e.target.value);
    setPage(1);
  };

  const toggleSortOrder = () => {
    setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    setPage(1);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setResumeFileName(file ? file.name : '');
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setAnalyzeError('');

    if (!selectedJobRole) {
      setAnalyzeError('Please select a target job role to analyze against.');
      return;
    }

    if (!resumeFileName && !resumeText.trim()) {
      setAnalyzeError('Attach a resume file or paste your resume skills/summary text.');
      return;
    }

    setAnalyzing(true);
    try {
      const result = await analyzeResume({
        userId: user?.id,
        jobRole: selectedJobRole,
        fileName: resumeFileName || 'Pasted_Resume_Profile.txt',
        resumeText,
      });
      setScans((prev) => [result, ...prev]);
      setLatestResult(result);
    } catch (err) {
      setAnalyzeError(err.message || 'Resume analysis failed. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  const scoreTone = (score) => {
    if (score >= 80) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (score >= 65) return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-rose-50 text-rose-700 border-rose-200';
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Student Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Welcome back, <span className="font-semibold text-slate-800">{user?.name}</span>.
            Benchmark your resume and prepare for upcoming campus drives.
          </p>
        </div>
        <Link
          to="/mock-interview"
          className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
        >
          Launch Mock Interview
        </Link>
      </div>

      {/* Overview Cards */}
      <section aria-label="Readiness overview" className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Resume Scans Completed
          </p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {scansLoading ? '—' : scans.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Across campus job descriptions</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Average Heuristic Score
          </p>
          <p className="mt-2 text-3xl font-extrabold text-indigo-600">
            {scansLoading ? '—' : `${averageHeuristicScore}%`}
          </p>
          <p className="mt-1 text-xs text-slate-500">Estimated keyword &amp; skill overlap</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Open Campus Job Roles
          </p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {jobsLoading ? '—' : allJobs.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Active roles posted by Placement Cell</p>
        </div>
      </section>

      {/* Main Content Split: Job Roles Table + Heuristic Analyzer */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Job Roles Table */}
        <section
          aria-labelledby="job-roles-heading"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-7"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 id="job-roles-heading" className="text-lg font-bold text-slate-900">
                Campus Job Roles
              </h2>
              <p className="text-xs text-slate-500">
                Search, sort, and select a role to scan your resume fit.
              </p>
            </div>
            <span className="text-xs font-medium text-slate-500">
              {jobsData.total} matching role{jobsData.total === 1 ? '' : 's'}
            </span>
          </div>

          {/* Filter & Sort Controls */}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex-1">
              <label htmlFor="job-search" className="sr-only">
                Search job roles by title, company, or skill
              </label>
              <input
                id="job-search"
                type="search"
                value={search}
                onChange={handleSearchChange}
                placeholder="Search title, company, or skill (e.g. React)..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="job-sort" className="sr-only">
                Sort job roles by
              </label>
              <select
                id="job-sort"
                value={sortBy}
                onChange={handleSortChange}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
              >
                <option value="createdAt">Newest</option>
                <option value="title">Title</option>
                <option value="company">Company</option>
                <option value="skillsCount">Skills Count</option>
                <option value="openings">Openings</option>
              </select>

              <button
                type="button"
                onClick={toggleSortOrder}
                aria-label={`Sort order: ${sortOrder === 'asc' ? 'Ascending' : 'Descending'}`}
                className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                {sortOrder === 'asc' ? 'Asc ↑' : 'Desc ↓'}
              </button>
            </div>
          </div>

          {/* Table States */}
          <div className="mt-4">
            {jobsError ? (
              <ErrorBanner message={jobsError} onRetry={loadJobs} />
            ) : jobsLoading ? (
              <div className="py-8">
                <Loader variant="skeleton" label="Loading campus job roles..." />
              </div>
            ) : jobsData.items.length === 0 ? (
              <EmptyState
                title="No matching job roles"
                subtitle="Try clearing your search query to view all open campus drives."
                actionLabel="Reset search"
                onAction={() => {
                  setSearch('');
                  setPage(1);
                }}
              />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <th className="py-3 pr-3">Role &amp; Company</th>
                        <th className="px-3 py-3">Key Skills</th>
                        <th className="px-3 py-3">CTC / Type</th>
                        <th className="py-3 pl-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {jobsData.items.map((job) => {
                        const isSelected = job._id === selectedJobId;
                        return (
                          <tr
                            key={job._id}
                            className={isSelected ? 'bg-indigo-50/40' : 'hover:bg-slate-50'}
                          >
                            <td className="py-3.5 pr-3 align-top">
                              <p className="font-semibold text-slate-900">{job.title}</p>
                              <p className="text-xs text-slate-500">
                                {job.company} · {job.location}
                              </p>
                            </td>
                            <td className="px-3 py-3.5 align-top">
                              <div className="flex flex-wrap gap-1">
                                {job.skills.slice(0, 3).map((skill) => (
                                  <span
                                    key={skill}
                                    className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                                  >
                                    {skill}
                                  </span>
                                ))}
                                {job.skills.length > 3 && (
                                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                                    +{job.skills.length - 3}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-3 py-3.5 align-top text-xs text-slate-600">
                              <p className="font-medium text-slate-800">{job.ctcRange}</p>
                              <p>{job.type}</p>
                            </td>
                            <td className="py-3.5 pl-3 text-right align-top">
                              <div className="flex flex-col items-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setSelectedJobId(job._id)}
                                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                                    isSelected
                                      ? 'bg-indigo-600 text-white'
                                      : 'border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                                  }`}
                                >
                                  {isSelected ? 'Selected' : 'Analyze Fit'}
                                </button>
                                <Link
                                  to={`/resume-scanner?roleId=${job._id}`}
                                  className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-indigo-700"
                                >
                                  Scan Resume
                                </Link>
                                <Link
                                  to={`/mock-interview?roleId=${job._id}`}
                                  className="text-[11px] font-semibold text-slate-600 hover:text-indigo-600 hover:underline"
                                >
                                  Mock Interview →
                                </Link>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <p className="text-xs text-slate-500">
                    Page <span className="font-semibold text-slate-800">{jobsData.page}</span> of{' '}
                    <span className="font-semibold text-slate-800">{jobsData.totalPages}</span>
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={jobsData.page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={jobsData.page >= jobsData.totalPages}
                      onClick={() => setPage((p) => Math.min(jobsData.totalPages, p + 1))}
                      className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Resume-to-JD Heuristic Analyzer */}
        <section
          aria-labelledby="analyzer-heading"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-5"
        >
          <h2 id="analyzer-heading" className="text-lg font-bold text-slate-900">
            Resume-to-JD Heuristic Analyzer
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Evaluate how well your resume aligns with a campus role&apos;s skill requirements.
          </p>

          {/* Required Heuristic Disclaimer */}
          <div
            role="note"
            className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900"
          >
            AI-generated heuristic assessment, not an official corporate ATS score.
          </div>

          <form onSubmit={handleAnalyze} className="mt-4 space-y-4">
            <div>
              <label htmlFor="analyzer-role" className="block text-xs font-semibold text-slate-700">
                Target Job Role
              </label>
              <select
                id="analyzer-role"
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                {allJobs.map((job) => (
                  <option key={job._id} value={job._id}>
                    {job.title} — {job.company}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="resume-file" className="block text-xs font-semibold text-slate-700">
                Upload Resume (PDF / DOCX / TXT)
              </label>
              <input
                id="resume-file"
                type="file"
                accept=".pdf,.doc,.docx,.txt"
                onChange={handleFileChange}
                className="mt-1 block w-full rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-600 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-indigo-700"
              />
              {resumeFileName && (
                <p className="mt-1 text-xs text-emerald-700">Selected: {resumeFileName}</p>
              )}
            </div>

            <div>
              <label htmlFor="resume-text" className="block text-xs font-semibold text-slate-700">
                Optional: Paste Resume Skills / Summary for Keyword Matching
              </label>
              <textarea
                id="resume-text"
                rows={3}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="e.g. Built MERN apps with React, Node.js, MongoDB, REST APIs, and Docker..."
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
              />
            </div>

            <ErrorBanner message={analyzeError} />

            <button
              type="submit"
              disabled={analyzing}
              className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {analyzing ? 'Running Heuristic Scan...' : 'Run Heuristic Scan'}
            </button>
          </form>

          {/* Latest Analysis Output */}
          {latestResult && (
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Latest Scan Result
                  </p>
                  <h3 className="text-sm font-bold text-slate-900">
                    {latestResult.jobTitle} · {latestResult.company}
                  </h3>
                  <p className="text-xs text-slate-500">{latestResult.fileName}</p>
                </div>
                <span
                  className={`rounded-full border px-3 py-1 text-sm font-extrabold ${scoreTone(
                    latestResult.heuristicScore
                  )}`}
                >
                  {latestResult.heuristicScore}%
                </span>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-slate-700">
                {latestResult.summary}
              </p>

              <div className="mt-3 space-y-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase text-emerald-700">
                    Matched Skills ({latestResult.matchedSkills.length})
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {latestResult.matchedSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {latestResult.missingSkills.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold uppercase text-amber-800">
                      Missing / Unverified Skills ({latestResult.missingSkills.length})
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {latestResult.missingSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-900"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Recent Scans History */}
      <section
        aria-labelledby="scan-history-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
      >
        <h2 id="scan-history-heading" className="text-lg font-bold text-slate-900">
          Recent Resume Scans
        </h2>
        <div className="mt-4">
          {scansError ? (
            <ErrorBanner message={scansError} onRetry={loadScans} />
          ) : scansLoading ? (
            <Loader variant="skeleton" label="Loading scan history..." />
          ) : scans.length === 0 ? (
            <EmptyState
              title="No resume scans yet"
              subtitle="Use the Heuristic Analyzer above to run your first resume comparison."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-3">
              {scans.slice(0, 6).map((scan) => (
                <article
                  key={scan._id}
                  onClick={() => setLatestResult(scan)}
                  className="cursor-pointer rounded-xl border border-slate-200 p-4 transition hover:border-indigo-300 hover:bg-slate-50"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900">{scan.jobTitle}</p>
                      <p className="text-xs text-slate-500">{scan.company}</p>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${scoreTone(
                        scan.heuristicScore
                      )}`}
                    >
                      {scan.heuristicScore}%
                    </span>
                  </div>
                  <p className="mt-2 truncate text-xs text-slate-500">{scan.fileName}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
