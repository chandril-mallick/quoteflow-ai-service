import { z } from 'zod';
import { QUOTE_STATUSES } from '../types';

// ─── Create Quote ─────────────────────────────────
export const createQuoteSchema = z.object({
  customer: z
    .string({ required_error: 'Customer is required' })
    .min(1, 'Customer cannot be empty')
    .trim(),
  project: z
    .string({ required_error: 'Project is required' })
    .min(1, 'Project cannot be empty')
    .trim(),
  estimated_value: z
    .number({ invalid_type_error: 'Estimated value must be a number' })
    .min(0, 'Estimated value must be >= 0')
    .optional()
    .default(0),
});

// ─── Update Status ────────────────────────────────
export const updateStatusSchema = z.object({
  status: z.enum(QUOTE_STATUSES, {
    errorMap: () => ({
      message: `Status must be one of: ${QUOTE_STATUSES.join(', ')}`,
    }),
  }),
});

// ─── Params ───────────────────────────────────────
export const quoteIdParamSchema = z.object({
  id: z.string().uuid('Invalid quote ID format'),
});

// ─── Pagination & Search Query ────────────────────
export const quoteQuerySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 1))
    .pipe(z.number().int().positive()),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 10))
    .pipe(z.number().int().min(1).max(100)),
  customer: z.string().optional(),
  project: z.string().optional(),
});

// ─── Inferred Types ──────────────────────────────
export type CreateQuoteInput = z.infer<typeof createQuoteSchema>;
export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;
export type QuoteQueryInput = z.infer<typeof quoteQuerySchema>;
