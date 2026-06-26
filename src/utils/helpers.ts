import { PaginationMeta } from '../types';

/**
 * Parse pagination parameters with safe defaults.
 */
export function parsePagination(page?: unknown, limit?: unknown): { page: number; limit: number; skip: number } {
  const parsedPage = Math.max(1, Number(page) || 1);
  const parsedLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const skip = (parsedPage - 1) * parsedLimit;

  return { page: parsedPage, limit: parsedLimit, skip };
}

/**
 * Build pagination metadata from total count and current page/limit.
 */
export function buildPaginationMeta(total: number, page: number, limit: number): PaginationMeta {
  const totalPages = Math.ceil(total / limit);

  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
}

/**
 * Format a date to ISO string, handling null/undefined gracefully.
 */
export function formatDate(date: Date | null | undefined): string | null {
  return date ? date.toISOString() : null;
}
