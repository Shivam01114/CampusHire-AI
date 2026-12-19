import { z } from 'zod';

export const startInterviewSchema = z.object({
  jobRoleId: z
    .string({ required_error: 'Job role ID is required' })
    .trim()
    .regex(/^[a-fA-F0-9]{24}$/, 'Invalid job role ID'),
});

export const submitAnswerSchema = z.object({
  answer: z
    .string({ required_error: 'Answer is required' })
    .trim()
    .min(5, 'Answer must be at least 5 characters')
    .max(3000, 'Answer must be at most 3000 characters'),
});

export const llmEvaluationSchema = z.object({
  score: z.number().min(0).max(10),
  feedback: z.string().trim().min(1),
});
