import api from './api';

/**
 * Starts a new 5-question AI mock interview session for the selected JobRole.
 */
export async function startInterview(jobRoleId) {
  const response = await api.post('/interviews', { jobRoleId });
  return response.data?.data;
}

/**
 * Submits an answer for the current question and receives evaluation + next question (or completion).
 */
export async function submitAnswer(sessionId, answer) {
  const response = await api.post(`/interviews/${sessionId}/answer`, { answer });
  return response.data?.data;
}

/**
 * Fetches all past and active mock interview sessions for the authenticated user.
 */
export async function getMyInterviews() {
  const response = await api.get('/interviews/my');
  return response.data?.data || [];
}

/**
 * Fetches a single mock interview session by ID.
 */
export async function getInterviewById(sessionId) {
  const response = await api.get(`/interviews/${sessionId}`);
  return response.data?.data;
}
