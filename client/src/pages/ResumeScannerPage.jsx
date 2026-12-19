import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import EmptyState from '../components/ui/EmptyState';
import ErrorBanner from '../components/ui/ErrorBanner';
import Loader from '../components/ui/Loader';
import { getJobs } from '../services/jobService';
import { getMyScans, uploadResumeScan } from '../services/scanService';

const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5MB

export default function ResumeScannerPage() {
  const [searchParams] = useSearchParams();
  const initialRoleId = searchParams.get('roleId') || '';

  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState(initialRoleId);

  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [latestScan, setLatestScan] = useState(null);

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');

  const fetchJobRoles = useCallback(async () => {
    setJobsLoading(true);
    setJobsError('');
    try {
      const data = await getJobs({ page: 1, limit: 50 });
      const items = data.items || [];
      setJobs(items);
      setSelectedRoleId((prev) => prev || initialRoleId || items[0]?._id || '');
    } catch (err) {
      setJobsError(err.message || 'Unable to load job roles.');
    } finally {
      setJobsLoading(false);
    }
  }, [initialRoleId]);

  const fetchScanHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const scans = await getMyScans();
      setHistory(scans);
      setLatestScan((prev) => prev || scans[0] || null);
    } catch (err) {
      setHistoryError(err.message || 'Unable to load your scan history.');
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getJobs({ page: 1, limit: 50 })
      .then((data) => {
        if (!active) return;
        const items = data.items || [];
        setJobs(items);
        setSelectedRoleId((prev) => prev || initialRoleId || items[0]?._id || '');
      })
      .catch((err) => {
        if (active) setJobsError(err.message || 'Unable to load job roles.');
      })
      .finally(() => {
        if (active) setJobsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [initialRoleId]);

  useEffect(() => {
    let active = true;
    getMyScans()
      .then((scans) => {
        if (!active) return;
        setHistory(scans);
        setLatestScan((prev) => prev || scans[0] || null);
      })
      .catch((err) => {
        if (active) setHistoryError(err.message || 'Unable to load your scan history.');
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleFileChange = (e) => {
    setFileError('');
    setScanError('');
    const file = e.target.files?.[0] || null;

    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (file.type !== 'application/pdf') {
      setSelectedFile(null);
      setFileError('Only PDF files (application/pdf) are accepted.');
      return;
    }

    if (file.size > MAX_PDF_BYTES) {
      setSelectedFile(null);
      setFileError('File size must be 5MB or smaller.');
      return;
    }

    setSelectedFile(file);
  };

  const handleScanSubmit = async (e) => {
    e.preventDefault();
    setScanError('');
    setFileError('');

    if (!selectedRoleId) {
      setScanError('Please select a target job role.');
      return;
    }

    if (!selectedFile) {
      setFileError('Please select a PDF resume (up to 5MB).');
      return;
    }

    setScanning(true);
    try {
      const created = await uploadResumeScan(selectedFile, selectedRoleId);
      setLatestScan(created);
      setHistory((prev) => [created, ...prev]);
      setSelectedFile(null);
    } catch (err) {
      setScanError(err.message || 'Resume scan failed. Please try again.');
    } finally {
      setScanning(false);
    }
  };

  const scoreBarColor = (score) => {
    if (score >= 80) return 'bg-emerald-600';
    if (score >= 60) return 'bg-amber-500';
    return 'bg-rose-600';
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          PDF Resume Skill-Gap Scanner
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Upload your PDF resume and compare it against a target campus job role.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Upload Form */}
        <section
          aria-labelledby="upload-scan-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs lg:col-span-5"
        >
          <h2 id="upload-scan-heading" className="text-lg font-bold text-slate-900">
            New Resume Scan
          </h2>

          <div
            role="note"
            className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900"
          >
            AI-generated heuristic assessment, not an official corporate ATS score.
          </div>

          <ErrorBanner message={jobsError} onRetry={fetchJobRoles} className="mt-4" />

          <form onSubmit={handleScanSubmit} noValidate className="mt-4 space-y-4">
            <div>
              <label htmlFor="jobRole" className="block text-sm font-semibold text-slate-700">
                Target Job Role
              </label>
              {jobsLoading ? (
                <div className="mt-2">
                  <Loader size="sm" label="Loading job roles..." />
                </div>
              ) : (
                <select
                  id="jobRole"
                  name="jobRoleId"
                  value={selectedRoleId}
                  onChange={(e) => setSelectedRoleId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
                >
                  {jobs.length === 0 ? (
                    <option value="">No active job roles available</option>
                  ) : (
                    jobs.map((job) => (
                      <option key={job._id} value={job._id}>
                        {job.title} — {job.company}
                      </option>
                    ))
                  )}
                </select>
              )}
            </div>

            <div>
              <label htmlFor="resumePdf" className="block text-sm font-semibold text-slate-700">
                Resume PDF (max 5MB)
              </label>
              <input
                id="resumePdf"
                type="file"
                accept="application/pdf"
                onChange={handleFileChange}
                className="mt-1.5 block w-full rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-600 file:px-3 py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-indigo-700"
              />
              {selectedFile && (
                <p className="mt-1.5 text-xs font-medium text-emerald-700">
                  Ready: {selectedFile.name} ({Math.round(selectedFile.size / 1024)} KB)
                </p>
              )}
              {fileError && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
                  {fileError}
                </p>
              )}
            </div>

            <ErrorBanner message={scanError} />

            <button
              type="submit"
              disabled={scanning || jobsLoading || jobs.length === 0}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {scanning ? (
                <>
                  <Loader size="sm" label="Scanning PDF..." className="text-white" />
                </>
              ) : (
                'Analyze Resume PDF'
              )}
            </button>
          </form>
        </section>

        {/* Latest Result Card */}
        <section
          aria-labelledby="latest-result-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs lg:col-span-7"
        >
          <h2 id="latest-result-heading" className="text-lg font-bold text-slate-900">
            Latest Analysis Result
          </h2>

          {scanning ? (
            <div className="flex min-h-[240px] items-center justify-center">
              <Loader size="lg" label="Extracting PDF and evaluating skills..." />
            </div>
          ) : !latestScan ? (
            <div className="mt-4">
              <EmptyState
                title="No scan selected yet"
                subtitle="Upload a PDF resume on the left to view your heuristic match score and skill breakdown."
              />
            </div>
          ) : (
            <div className="mt-4 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {latestScan.jobRoleId?.title || 'Target Role'}{' '}
                    {latestScan.jobRoleId?.company ? `· ${latestScan.jobRoleId.company}` : ''}
                  </h3>
                  <p className="text-xs text-slate-500">File: {latestScan.fileName}</p>
                </div>
                <span className="rounded-full bg-indigo-50 px-3.5 py-1 text-sm font-extrabold text-indigo-700">
                  {latestScan.heuristicScore ?? 0}% Match
                </span>
              </div>

              {/* 0-100 Progress Bar */}
              <div>
                <div className="mb-1 flex justify-between text-xs font-semibold text-slate-600">
                  <span>Heuristic Alignment Score</span>
                  <span>{latestScan.heuristicScore ?? 0} / 100</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${scoreBarColor(
                      latestScan.heuristicScore ?? 0
                    )}`}
                    style={{ width: `${latestScan.heuristicScore ?? 0}%` }}
                  />
                </div>
              </div>

              {/* Matched Skills */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                  Matched Skills ({latestScan.matchedSkills?.length || 0})
                </h4>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(latestScan.matchedSkills || []).length === 0 ? (
                    <span className="text-xs text-slate-500">No direct matches detected.</span>
                  ) : (
                    latestScan.matchedSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800"
                      >
                        {skill}
                      </span>
                    ))
                  )}
                </div>
              </div>

              {/* Missing Skills */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wide text-rose-700">
                  Missing Skills ({latestScan.missingSkills?.length || 0})
                </h4>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(latestScan.missingSkills || []).length === 0 ? (
                    <span className="text-xs text-emerald-700">
                      All listed role skills are covered!
                    </span>
                  ) : (
                    latestScan.missingSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-800"
                      >
                        {skill}
                      </span>
                    ))
                  )}
                </div>
              </div>

              {/* Feedback */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h4 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                  Actionable Feedback
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                  {latestScan.feedback || 'No feedback available.'}
                </p>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* My Scan History */}
      <section
        aria-labelledby="scan-history-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
      >
        <div className="flex items-center justify-between">
          <h2 id="scan-history-heading" className="text-lg font-bold text-slate-900">
            My Scan History
          </h2>
          <span className="text-xs font-semibold text-slate-500">
            {history.length} scan{history.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="mt-4">
          {historyError ? (
            <ErrorBanner message={historyError} onRetry={fetchScanHistory} />
          ) : historyLoading ? (
            <Loader variant="skeleton" label="Loading scan history..." />
          ) : history.length === 0 ? (
            <EmptyState
              title="No past scans yet"
              subtitle="Run your first PDF resume scan above and it will appear here."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {history.map((scan) => (
                <article
                  key={scan._id}
                  onClick={() => setLatestScan(scan)}
                  className={`cursor-pointer rounded-xl border p-4 transition ${
                    latestScan?._id === scan._id
                      ? 'border-indigo-400 bg-indigo-50/40'
                      : 'border-slate-200 hover:border-indigo-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {scan.jobRoleId?.title || 'Job Role'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {scan.jobRoleId?.company || 'Campus Drive'}
                      </p>
                    </div>
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                      {scan.heuristicScore ?? 0}%
                    </span>
                  </div>
                  <p className="mt-2 truncate text-xs text-slate-600">{scan.fileName}</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {scan.createdAt ? new Date(scan.createdAt).toLocaleString() : ''}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
