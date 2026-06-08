import { z } from 'zod'

export const createFeedbackSchema = z.object({
  category: z.enum(['BUG', 'FEATURE_REQUEST', 'IMPROVEMENT', 'OTHER']),
  subject: z.string().min(1).max(100),
  message: z.string().min(1).max(2000),
})

export const updateFeedbackSchema = z.object({
  status: z.enum(['NEW', 'IN_PROGRESS', 'RESOLVED']).optional(),
  adminNote: z.string().max(1000).optional(),
})

export const feedbackQuerySchema = z.object({
  category: z.enum(['BUG', 'FEATURE_REQUEST', 'IMPROVEMENT', 'OTHER']).optional(),
  status: z.enum(['NEW', 'IN_PROGRESS', 'RESOLVED']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})
