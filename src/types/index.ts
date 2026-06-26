import { Request } from 'express';

// ─── Quote Status ─────────────────────────────────
export const QUOTE_STATUSES = ['New', 'In Review', 'Needs Info', 'Completed'] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

// ─── DTOs ─────────────────────────────────────────
export interface CreateQuoteDTO {
  customer: string;
  project: string;
  estimated_value?: number;
}

export interface UpdateStatusDTO {
  status: QuoteStatus;
}

export interface AnalysisResultDTO {
  risk: string;
  confidence: number;
  missing_items: string[];
}

// ─── Query Types ──────────────────────────────────
export interface PaginationQuery {
  page: number;
  limit: number;
}

export interface QuoteSearchQuery extends PaginationQuery {
  customer?: string;
  project?: string;
}

// ─── API Response Types ───────────────────────────
export interface ApiResponse<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  error?: string;
  details?: unknown;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

// ─── Extended Request ─────────────────────────────
export interface AppRequest extends Request {
  requestId?: string;
}

// ─── FastAPI Types ────────────────────────────────
export interface FastAPIAnalyzeRequest {
  quote_id: string;
}

export interface FastAPIAnalyzeResponse {
  risk: string;
  missing_items: string[];
  confidence: number;
}
