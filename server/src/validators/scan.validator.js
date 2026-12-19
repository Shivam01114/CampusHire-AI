import { z } from 'zod';

export const createScanBodySchema = z.object({
  jobRoleId: z
    .string({ required_error: 'Job role ID is required' })
    .trim()
    .regex(/^[a-fA-F0-9]{24}$/, 'Invalid job role ID'),
});

export const llmScanOutputSchema = z.object({
  heuristicScore: z.number().min(0).max(100),
  matchedSkills: z.array(z.string().trim().min(1)),
  missingSkills: z.array(z.string().trim().min(1)),
  feedback: z.string().trim().min(1),
});
