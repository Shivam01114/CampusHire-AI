import api from './api';
import {
  ADMIN_BATCH_ANALYTICS,
  INITIAL_JOB_ROLES,
  INITIAL_RESUME_SCANS,
  INTERVIEW_QUESTION_TEMPLATES,
} from './mockData';

const SIMULATED_DELAY_MS = 400;

const delay = (ms = SIMULATED_DELAY_MS) =>
  new Promise((resolve) => setTimeout(resolve, ms));

let scansStore = [...INITIAL_RESUME_SCANS];

/**
 * Uploads a PDF resume and target jobRoleId to `POST /api/scans`.
 */
export async function uploadResumeScan(file, jobRoleId) {
  const formData = new FormData();
  formData.append('resume', file);
  formData.append('jobRoleId', jobRoleId);

  const response = await api.post('/scans', formData);
  return response.data?.data;
}

/**
 * Fetches the authenticated user's scan history from `GET /api/scans/my`.
 */
export async function getMyScans() {
  const response = await api.get('/scans/my');
  return response.data?.data || [];
}

/**
 * Fetches resume scan history for a student (wraps real API with mock fallback).
 */
export async function getStudentScans() {
  return getMyScans();
}

/**
 * Legacy Day 2 text-based heuristic helper kept for StudentDashboard inline widget.
 */
export async function analyzeResume({ userId, jobRole, fileName, resumeText = '' }) {
  await delay(500);

  const targetSkills = jobRole?.skills || jobRole?.requiredSkills || [];
  const normalizedResume = `${fileName} ${resumeText}`.toLowerCase();

  const matchedSkills = [];
  const missingSkills = [];

  targetSkills.forEach((skill, idx) => {
    const token = skill.toLowerCase();
    const mentioned = normalizedResume.includes(token);
    const baselineMatch = !resumeText.trim() && idx % 3 !== 2;
    if (mentioned || baselineMatch) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  });

  const ratio = targetSkills.length > 0 ? matchedSkills.length / targetSkills.length : 0.75;
  const heuristicScore = Math.min(96, Math.max(42, Math.round(ratio * 90 + 6)));

  const summary =
    missingSkills.length === 0
      ? 'Strong keyword coverage across all listed role skills. Focus on quantifying project impact and preparing architecture deep-dives.'
      : `Matched ${matchedSkills.length} of ${targetSkills.length} target skills. Consider demonstrating hands-on work with ${missingSkills.slice(0, 3).join(', ')} in your project bullets.`;

  const newScan = {
    _id: `scan_${Date.now()}`,
    userId: userId || 'stu_demo_001',
    jobRoleId: jobRole._id,
    jobTitle: jobRole.title,
    company: jobRole.company,
    fileName: fileName || 'Resume_Upload.pdf',
    status: 'complete',
    heuristicScore,
    matchedSkills,
    missingSkills,
    summary,
    createdAt: new Date().toISOString(),
  };

  scansStore = [newScan, ...scansStore];
  return newScan;
}

/**
 * Fetches placement cell batch readiness analytics for AdminDashboard.
 */
export async function getAdminAnalytics() {
  await delay();
  return {
    ...ADMIN_BATCH_ANALYTICS,
    totalScansRun:
      ADMIN_BATCH_ANALYTICS.totalScansRun + (scansStore.length - INITIAL_RESUME_SCANS.length),
  };
}

/**
 * Generates 5 structured mock interview questions tailored to the selected role.
 */
export async function getInterviewQuestions(jobRoleId) {
  await delay();

  const role =
    INITIAL_JOB_ROLES.find((item) => item._id === jobRoleId) || INITIAL_JOB_ROLES[0];

  return {
    role,
    questions: INTERVIEW_QUESTION_TEMPLATES.map((tpl) => ({
      id: tpl.id,
      topic: tpl.topic,
      prompt: tpl.buildPrompt(role),
    })),
  };
}

/**
 * Evaluates a candidate's mock interview answer and returns structured simulated feedback.
 */
export async function submitInterviewAnswer({ role, question, answer }) {
  await delay(500);

  const wordCount = answer.trim().split(/\s+/).filter(Boolean).length;
  const mentionsRoleSkill = (role?.skills || []).some((skill) =>
    answer.toLowerCase().includes(skill.toLowerCase())
  );

  let score = 68;
  if (wordCount >= 35) score += 12;
  else if (wordCount >= 18) score += 6;
  if (mentionsRoleSkill) score += 10;
  score = Math.min(95, score);

  const strengths = [];
  const improvements = [];

  if (wordCount >= 30) {
    strengths.push('Good level of detail and narrative context.');
  } else {
    improvements.push(
      'Expand your response with concrete metrics and STAR structure (Situation, Task, Action, Result).'
    );
  }

  if (mentionsRoleSkill) {
    strengths.push(`Effectively tied your answer to relevant ${role.title} stack skills.`);
  } else {
    improvements.push(
      `Try referencing role-specific technologies such as ${(role?.skills || []).slice(0, 2).join(' or ')}.`
    );
  }

  if (improvements.length === 0) {
    improvements.push(
      'Consider quantifying latency, scale, or user impact to make the answer even sharper.'
    );
  }

  return {
    score,
    topic: question.topic,
    strengths,
    improvements,
    summary:
      score >= 85
        ? 'Strong, structured answer that communicates technical ownership clearly.'
        : 'Solid foundation — adding specific trade-offs and measurable outcomes will elevate this response.',
  };
}
