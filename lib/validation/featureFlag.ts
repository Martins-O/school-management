import { z } from 'zod';

export const createFeatureFlagSchema = z.object({
  key: z
    .string()
    .min(1)
    .max(64)
    .regex(/^[a-z0-9_-]+$/, 'Key must be lowercase alphanumeric with hyphens/underscores'),
  name: z.string().min(1).max(128),
  description: z.string().max(512).optional().default(''),
  enabled: z.boolean().optional().default(false),
  rolloutPercentage: z.number().min(0).max(100).optional().default(0),
  allowedSchoolIds: z.array(z.string()).optional().default([]),
  deniedSchoolIds: z.array(z.string()).optional().default([]),
});

export const updateFeatureFlagSchema = z.object({
  name: z.string().min(1).max(128).optional(),
  description: z.string().max(512).optional(),
  enabled: z.boolean().optional(),
  rolloutPercentage: z.number().min(0).max(100).optional(),
  allowedSchoolIds: z.array(z.string()).optional(),
  deniedSchoolIds: z.array(z.string()).optional(),
});
