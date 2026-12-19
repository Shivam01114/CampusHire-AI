import api from './api';

function normalizeJob(job) {
  const skills = Array.isArray(job?.requiredSkills)
    ? job.requiredSkills
    : Array.isArray(job?.skills)
      ? job.skills
      : [];

  return {
    ...job,
    skills,
    requiredSkills: skills,
    location: job.location || 'Campus Drive',
    ctcRange: job.ctcRange || 'Standard Package',
    type: job.type || 'Full-Time',
    openings: job.openings || 1,
  };
}

/**
 * Fetches paginated, searchable, and sortable active job roles from `/api/jobs`.
 */
export async function getJobs({
  page = 1,
  limit = 20,
  search = '',
  sortBy = 'createdAt',
  sortOrder = 'desc',
} = {}) {
  // Backend jobQuerySchema supports createdAt | title | company
  const safeSortBy = ['createdAt', 'title', 'company'].includes(sortBy)
    ? sortBy
    : 'createdAt';

  const response = await api.get('/jobs', {
    params: {
      page,
      limit,
      search,
      sortBy: safeSortBy,
      sortOrder,
    },
  });

  const payload = response.data?.data || {};
  return {
    items: (payload.items || []).map(normalizeJob),
    total: payload.total ?? 0,
    page: payload.page ?? page,
    limit: payload.limit ?? limit,
    totalPages: payload.totalPages ?? 1,
  };
}

/**
 * Fetches all active job roles without pagination (used by selectors and admin overview).
 */
export async function getAllJobs() {
  const result = await getJobs({ page: 1, limit: 50 });
  return result.items;
}

/**
 * Creates a new job role from the Admin Dashboard via `POST /api/jobs`.
 */
export async function createJob(payload) {
  const requiredSkills = Array.isArray(payload.requiredSkills)
    ? payload.requiredSkills
    : Array.isArray(payload.skills)
      ? payload.skills
      : [];

  const response = await api.post('/jobs', {
    title: payload.title?.trim(),
    company: payload.company?.trim(),
    description:
      payload.description?.trim() ||
      `${payload.title?.trim()} role at ${payload.company?.trim()}`,
    requiredSkills,
  });

  return normalizeJob(response.data?.data || {});
}
