import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import EmptyState from '../components/ui/EmptyState';
import ErrorBanner from '../components/ui/ErrorBanner';
import Loader from '../components/ui/Loader';
import {
  getInterviewById,
  getMyInterviews,
  startInterview,
  submitAnswer,
} from '../services/interviewService';
import { getJobs } from '../services/jobService';

const TOTAL_QUESTIONS = 5;

export default function MockInterviewPage() {
  const [searchParams] = useSearchParams();
  const initialRoleId = searchParams.get('roleId') || '';

  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState(initialRoleId);

  const [session, setSession] = useState(null);
  const [starting, setStarting] = useState(false);
  const [answer, setAnswer] = useState('');
  const [answerError, setAnswerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sessionError, setSessionError] = useState('');

  const [pastSessions, setPastSessions] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [loadingSelectedId, setLoadingSelectedId] = useState('');

  const fetchJobs = useCallback(async () => {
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

  const fetchPastSessions = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const data = await getMyInterviews();
      setPastSessions(data);
    } catch (err) {
      setHistoryError(err.message || 'Unable to load past interview sessions.');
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
    getMyInterviews()
      .then((data) => {
        if (active) setPastSessions(data);
      })
      .catch((err) => {
        if (active) setHistoryError(err.message || 'Unable to load past interview sessions.');
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleStartInterview = async (e) => {
    e.preventDefault();
    setSessionError('');
    if (!selectedRoleId) {
      setSessionError('Please select a target job role.');
      return;
    }

    setStarting(true);
    try {
      const created = await startInterview(selectedRoleId);
      setSession(created);
      setAnswer('');
      setAnswerError('');
      setPastSessions((prev) => [created, ...prev]);
    } catch (err) {
      setSessionError(err.message || 'Could not start mock interview.');
    } finally {
      setStarting(false);
    }
  };

  const handleAnswerSubmit = async (e) => {
    e.preventDefault();
    setAnswerError('');
    setSessionError('');

    const trimmed = answer.trim();
    if (trimmed.length < 5) {
      setAnswerError('Please write at least 5 characters before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await submitAnswer(session._id, trimmed);
      setSession(updated);
      setAnswer('');
      setPastSessions((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
    } catch (err) {
      setSessionError(err.message || 'Failed to submit your answer. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInspectSession = async (sessionId) => {
    setLoadingSelectedId(sessionId);
    setSessionError('');
    try {
      const fullSession = await getInterviewById(sessionId);
      setSession(fullSession);
      setAnswer('');
      setAnswerError('');
    } catch (err) {
      setSessionError(err.message || 'Unable to load interview session.');
    } finally {
      setLoadingSelectedId('');
    }
  };

  const turns = session?.turns || [];
  const isCompleted = session?.status === 'completed';
  const currentTurn = !isCompleted ? turns[turns.length - 1] : null;
  const previousTurns = isCompleted ? turns : turns.slice(0, -1);
  const currentQuestionNumber = Math.min(TOTAL_QUESTIONS, turns.length || 1);
  const answeredCount = turns.filter((t) => Boolean(t.answer)).length;
  const progressPercent = Math.round((answeredCount / TOTAL_QUESTIONS) * 100);

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            AI Mock Interview Studio
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Complete a 5-question role-specific interview with real-time AI scoring and feedback.
          </p>
        </div>

        {session && (
          <button
            type="button"
            onClick={() => {
              setSession(null);
              setAnswer('');
              setAnswerError('');
              setSessionError('');
            }}
            className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Start New Interview
          </button>
        )}
      </div>

      <ErrorBanner message={sessionError} />

      {/* 1. Start View */}
      {!session && (
        <section
          aria-labelledby="start-interview-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8"
        >
          <h2 id="start-interview-heading" className="text-lg font-bold text-slate-900">
            Choose a Target Job Role
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Questions adapt dynamically based on your selected role and previous answers.
          </p>

          <ErrorBanner message={jobsError} onRetry={fetchJobs} className="mt-4" />

          <form onSubmit={handleStartInterview} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="interviewJobRole"
                className="block text-sm font-semibold text-slate-700"
              >
                Job Role
              </label>
              {jobsLoading ? (
                <div className="mt-2">
                  <Loader size="sm" label="Loading active job roles..." />
                </div>
              ) : (
                <select
                  id="interviewJobRole"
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

            <button
              type="submit"
              disabled={starting || jobsLoading || jobs.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {starting ? (
                <Loader size="sm" label="Generating Question 1..." className="text-white" />
              ) : (
                'Start Mock Interview'
              )}
            </button>
          </form>
        </section>
      )}

      {/* 2. Active Session View */}
      {session && !isCompleted && (
        <div className="space-y-6">
          {/* Progress & Current Question */}
          <section
            aria-labelledby="active-question-heading"
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                  {session.jobRoleId?.title || 'Role'}{' '}
                  {session.jobRoleId?.company ? `· ${session.jobRoleId.company}` : ''}
                </p>
                <h2 id="active-question-heading" className="mt-1 text-lg font-bold text-slate-900">
                  Question {currentQuestionNumber} of {TOTAL_QUESTIONS}
                </h2>
              </div>
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                {progressPercent}% answered
              </span>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Interviewer Question
              </p>
              <p className="mt-1.5 text-base font-medium leading-relaxed text-slate-900">
                {currentTurn?.question}
              </p>
            </div>

            <form onSubmit={handleAnswerSubmit} noValidate className="mt-5 space-y-3">
              <div>
                <label htmlFor="answer" className="block text-sm font-semibold text-slate-700">
                  Your Answer
                </label>
                <textarea
                  id="answer"
                  name="answer"
                  rows={5}
                  disabled={submitting}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  aria-required="true"
                  aria-invalid={Boolean(answerError)}
                  placeholder="Explain your approach, architecture trade-offs, and measurable impact..."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none disabled:bg-slate-100"
                />
                {answerError && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                    {answerError}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  {answer.trim().split(/\s+/).filter(Boolean).length} words
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader size="sm" label="Evaluating Answer..." className="text-white" />
                  ) : (
                    'Submit Answer'
                  )}
                </button>
              </div>
            </form>
          </section>

          {/* Previous Turns */}
          {previousTurns.length > 0 && (
            <section aria-label="Previous interview turns" className="space-y-3">
              <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                Completed Turns
              </h3>
              {previousTurns.map((turn, idx) => (
                <article
                  key={`${idx}-${turn.question.slice(0, 16)}`}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-bold text-slate-900">
                      Q{idx + 1}: {turn.question}
                    </p>
                    <span className="shrink-0 rounded-full bg-indigo-50 px-3 py-1 text-xs font-extrabold text-indigo-700">
                      {turn.score ?? 0}/10
                    </span>
                  </div>
                  <p className="mt-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                    <span className="font-semibold text-slate-900">Your answer: </span>
                    {turn.answer}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-emerald-800">
                    <span className="font-bold">AI Feedback: </span>
                    {turn.feedback}
                  </p>
                </article>
              ))}
            </section>
          )}
        </div>
      )}

      {/* 3. Completed Summary View */}
      {session && isCompleted && (
        <section
          aria-labelledby="completed-summary-heading"
          className="space-y-6 rounded-2xl border border-emerald-200 bg-white p-6 shadow-2xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-emerald-800">
                Interview Completed
              </span>
              <h2 id="completed-summary-heading" className="mt-2 text-xl font-bold text-slate-900">
                {session.jobRoleId?.title || 'Mock Interview'}{' '}
                {session.jobRoleId?.company ? `· ${session.jobRoleId.company}` : ''}
              </h2>
            </div>

            <div className="text-right">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Overall Score
              </p>
              <p className="text-3xl font-extrabold text-emerald-600">
                {session.overallScore ?? 0}/100
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {turns.map((turn, idx) => (
              <article
                key={`${idx}-${turn.question.slice(0, 16)}`}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-sm font-bold text-slate-900">
                    Question {idx + 1}: {turn.question}
                  </h3>
                  <span className="shrink-0 rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-extrabold text-indigo-800">
                    {turn.score ?? 0}/10
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-700">
                  <span className="font-semibold text-slate-900">Your Answer: </span>
                  {turn.answer}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-emerald-800">
                  <span className="font-bold">Feedback: </span>
                  {turn.feedback}
                </p>
              </article>
            ))}
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                setSession(null);
                setAnswer('');
                setAnswerError('');
              }}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              Start New Interview
            </button>
          </div>
        </section>
      )}

      {/* 4. Past Sessions List */}
      <section
        aria-labelledby="past-sessions-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
      >
        <div className="flex items-center justify-between">
          <h2 id="past-sessions-heading" className="text-lg font-bold text-slate-900">
            Past Interview Sessions
          </h2>
          <span className="text-xs font-semibold text-slate-500">
            {pastSessions.length} session{pastSessions.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="mt-4">
          {historyError ? (
            <ErrorBanner message={historyError} onRetry={fetchPastSessions} />
          ) : historyLoading ? (
            <Loader variant="skeleton" label="Loading interview history..." />
          ) : pastSessions.length === 0 ? (
            <EmptyState
              title="No mock interviews yet"
              subtitle="Start a role-specific interview above to practice and track your scores."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {pastSessions.map((item) => {
                const isSelected = session?._id === item._id;
                const isDone = item.status === 'completed';
                return (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => handleInspectSession(item._id)}
                    className={`flex w-full items-center justify-between rounded-xl border p-4 text-left transition ${
                      isSelected
                        ? 'border-indigo-400 bg-indigo-50/40'
                        : 'border-slate-200 hover:border-indigo-200 hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {item.jobRoleId?.title || 'Mock Interview'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.jobRoleId?.company || 'Campus Drive'} ·{' '}
                        {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ''}
                      </p>
                    </div>
                    <div className="text-right">
                      {loadingSelectedId === item._id ? (
                        <Loader size="sm" label="Opening..." />
                      ) : isDone ? (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
                          {item.overallScore ?? 0}/100
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">
                          In Progress ({item.turns?.length || 1}/5)
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
