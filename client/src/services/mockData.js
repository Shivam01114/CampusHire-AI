export const DEMO_USERS = {
  student: {
    id: 'stu_demo_001',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@campus.edu',
    role: 'student',
    branch: 'B.Tech CSE (2026 Batch)',
  },
  admin: {
    id: 'adm_demo_001',
    name: 'Dr. Meera Nair',
    email: 'placement.cell@campus.edu',
    role: 'admin',
    department: 'Training & Placement Office',
  },
};

export const INITIAL_JOB_ROLES = [
  {
    _id: 'job_101',
    title: 'Software Development Engineer I',
    company: 'CloudScale Systems',
    location: 'Bengaluru (Hybrid)',
    ctcRange: '14 - 18 LPA',
    type: 'Full-Time',
    description:
      'Build scalable microservices, REST APIs, and distributed cloud workflows using Node.js, React, and MongoDB.',
    skills: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'REST APIs', 'Data Structures'],
    openings: 8,
    createdAt: '2026-12-10T09:30:00.000Z',
  },
  {
    _id: 'job_102',
    title: 'Frontend Product Engineer',
    company: 'FinPulse Labs',
    location: 'Hyderabad (On-site)',
    ctcRange: '12 - 15 LPA',
    type: 'Full-Time',
    description:
      'Craft accessible, high-performance fintech dashboards using React, TypeScript, Tailwind CSS, and modern state management.',
    skills: ['React', 'TypeScript', 'Tailwind CSS', 'Accessibility', 'REST APIs', 'Testing'],
    openings: 5,
    createdAt: '2026-12-12T11:15:00.000Z',
  },
  {
    _id: 'job_103',
    title: 'Associate Data & ML Engineer',
    company: 'NovaMetric AI',
    location: 'Pune (Hybrid)',
    ctcRange: '15 - 20 LPA',
    type: 'Full-Time',
    description:
      'Design NLP evaluation pipelines, feature stores, and inference APIs with Python, SQL, and Docker.',
    skills: ['Python', 'SQL', 'Machine Learning', 'NLP', 'Docker', 'FastAPI'],
    openings: 4,
    createdAt: '2026-12-14T14:00:00.000Z',
  },
  {
    _id: 'job_104',
    title: 'Backend Platform Intern',
    company: 'VelocityPay',
    location: 'Remote',
    ctcRange: '50k / month + PPO',
    type: 'Internship',
    description:
      'Assist in designing idempotent payment webhooks, Redis caching layers, and automated integration tests.',
    skills: ['Node.js', 'Express', 'PostgreSQL', 'Redis', 'Docker', 'System Design'],
    openings: 10,
    createdAt: '2026-12-15T08:45:00.000Z',
  },
  {
    _id: 'job_105',
    title: 'Cloud & DevOps Associate',
    company: 'AetherGrid Infra',
    location: 'Chennai (On-site)',
    ctcRange: '11 - 14 LPA',
    type: 'Full-Time',
    description:
      'Maintain CI/CD pipelines, Kubernetes clusters, observability stacks, and infrastructure-as-code.',
    skills: ['Linux', 'Docker', 'Kubernetes', 'AWS', 'CI/CD', 'Terraform'],
    openings: 3,
    createdAt: '2026-12-16T10:20:00.000Z',
  },
  {
    _id: 'job_106',
    title: 'Full-Stack Campus Hire',
    company: 'EduOrbit Technologies',
    location: 'Noida (Hybrid)',
    ctcRange: '10 - 13 LPA',
    type: 'Full-Time',
    description:
      'Develop collaborative student learning tools across React, Express, MongoDB, and WebSocket services.',
    skills: ['React', 'Node.js', 'Express', 'MongoDB', 'Tailwind CSS', 'Git'],
    openings: 6,
    createdAt: '2026-12-17T16:10:00.000Z',
  },
  {
    _id: 'job_107',
    title: 'QA & Automation Engineer',
    company: 'ShieldCore Security',
    location: 'Bengaluru (On-site)',
    ctcRange: '9 - 12 LPA',
    type: 'Full-Time',
    description:
      'Build end-to-end Playwright test suites, API contract validators, and regression gates in CI.',
    skills: ['JavaScript', 'Playwright', 'Testing', 'REST APIs', 'CI/CD', 'SQL'],
    openings: 4,
    createdAt: '2026-12-18T07:00:00.000Z',
  },
];

export const INITIAL_RESUME_SCANS = [
  {
    _id: 'scan_201',
    userId: 'stu_demo_001',
    jobRoleId: 'job_101',
    jobTitle: 'Software Development Engineer I',
    company: 'CloudScale Systems',
    fileName: 'Aarav_Sharma_SDE_2026.pdf',
    status: 'complete',
    heuristicScore: 84,
    matchedSkills: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'REST APIs'],
    missingSkills: ['Data Structures'],
    summary:
      'Strong MERN project alignment and REST API experience. Highlighting timed DSA problem-solving or algorithmic optimization metrics will strengthen your fit.',
    createdAt: '2026-12-15T12:30:00.000Z',
  },
  {
    _id: 'scan_202',
    userId: 'stu_demo_001',
    jobRoleId: 'job_102',
    jobTitle: 'Frontend Product Engineer',
    company: 'FinPulse Labs',
    fileName: 'Aarav_Sharma_Frontend.pdf',
    status: 'complete',
    heuristicScore: 72,
    matchedSkills: ['React', 'Tailwind CSS', 'REST APIs'],
    missingSkills: ['TypeScript', 'Accessibility', 'Testing'],
    summary:
      'Solid React and Tailwind UI background. Consider adding a TypeScript project, WCAG accessibility audit details, and Vitest/RTL test coverage metrics.',
    createdAt: '2026-12-16T15:45:00.000Z',
  },
  {
    _id: 'scan_203',
    userId: 'stu_demo_001',
    jobRoleId: 'job_106',
    jobTitle: 'Full-Stack Campus Hire',
    company: 'EduOrbit Technologies',
    fileName: 'Aarav_Sharma_FullStack.pdf',
    status: 'complete',
    heuristicScore: 91,
    matchedSkills: ['React', 'Node.js', 'Express', 'MongoDB', 'Tailwind CSS', 'Git'],
    missingSkills: [],
    summary:
      'High keyword and project alignment across the full MERN stack. Emphasize measurable latency or user adoption outcomes during interviews.',
    createdAt: '2026-12-17T18:10:00.000Z',
  },
];

export const ADMIN_BATCH_ANALYTICS = {
  batchName: 'Class of 2026 — Engineering',
  totalStudentsAssessed: 312,
  totalScansRun: 948,
  avgReadinessScore: 74,
  interviewReadyStudents: 198,
  skillGaps: [
    {
      skill: 'System Design',
      proficiencyPercent: 42,
      gapPercent: 58,
      studentsAffected: 181,
    },
    {
      skill: 'TypeScript & Testing',
      proficiencyPercent: 51,
      gapPercent: 49,
      studentsAffected: 153,
    },
    {
      skill: 'Docker & CI/CD',
      proficiencyPercent: 46,
      gapPercent: 54,
      studentsAffected: 168,
    },
    {
      skill: 'SQL Query Optimization',
      proficiencyPercent: 64,
      gapPercent: 36,
      studentsAffected: 112,
    },
    {
      skill: 'REST API Security',
      proficiencyPercent: 59,
      gapPercent: 41,
      studentsAffected: 128,
    },
    {
      skill: 'Data Structures & Algorithms',
      proficiencyPercent: 78,
      gapPercent: 22,
      studentsAffected: 69,
    },
  ],
};

export const INTERVIEW_QUESTION_TEMPLATES = [
  {
    id: 1,
    topic: 'Role Motivation & Project Depth',
    buildPrompt: (role) =>
      `Welcome! You are interviewing for ${role.title} at ${role.company}. Walk me through one technical project from your resume that best demonstrates your readiness for ${role.skills.slice(0, 2).join(' and ')}.`,
  },
  {
    id: 2,
    topic: 'Core Technical Architecture',
    buildPrompt: (role) =>
      `For ${role.title}, how would you design a reliable, maintainable feature using ${role.skills[0] || 'modern web technologies'} and ${role.skills[1] || 'APIs'}? Mention key trade-offs you considered.`,
  },
  {
    id: 3,
    topic: 'Debugging & Problem Solving',
    buildPrompt: () =>
      'Tell me about a challenging bug or performance bottleneck you encountered recently. How did you isolate the root cause and verify the fix?',
  },
  {
    id: 4,
    topic: 'Collaboration & Ownership (Behavioral)',
    buildPrompt: () =>
      'Describe a situation where you disagreed with a teammate on an implementation approach or had to adapt to a sudden requirement change before a deadline.',
  },
  {
    id: 5,
    topic: 'Edge Cases & Production Readiness',
    buildPrompt: (role) =>
      `Before shipping a production release for ${role.company}, what security checks, error handling, or testing practices do you prioritize?`,
  },
];
