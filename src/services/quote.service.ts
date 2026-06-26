import { quoteRepository, QuoteFilters } from '../repositories/quote.repository';
import { NotFoundError } from '../utils/errors';
import { buildPaginationMeta } from '../utils/helpers';
import { ApiResponse, PaginationMeta, QuoteStatus } from '../types';

interface QuoteListQuery {
  page: number;
  limit: number;
  skip: number;
  customer?: string;
  project?: string;
}

/**
 * Service layer for QuoteRequest business logic.
 * Orchestrates between repository and controllers.
 */
export class QuoteService {
  /**
   * Get all quotes with pagination and optional search filters.
   * Returns data + pagination metadata.
   */
  async getAllQuotes(query: QuoteListQuery) {
    const filters: QuoteFilters = {};
    if (query.customer) filters.customer = query.customer;
    if (query.project) filters.project = query.project;

    const [quotes, total] = await Promise.all([
      quoteRepository.findAll(query.skip, query.limit, filters),
      quoteRepository.count(filters),
    ]);

    const meta: PaginationMeta = buildPaginationMeta(total, query.page, query.limit);

    // Parse missing_items JSON in analysis results
    const formattedQuotes = quotes.map((q) => this.formatQuote(q));

    return { data: formattedQuotes, meta };
  }

  /**
   * Get a single quote by ID, including its analysis result.
   * @throws NotFoundError if quote does not exist
   */
  async getQuoteById(id: string) {
    const quote = await quoteRepository.findById(id);

    if (!quote) {
      throw new NotFoundError('Quote', id);
    }

    return this.formatQuote(quote);
  }

  /**
   * Create a new quote request.
   */
  async createQuote(data: { customer: string; project: string; estimated_value: number }) {
    const quote = await quoteRepository.create(data);
    return this.formatQuote(quote);
  }

  /**
   * Update the status of an existing quote.
   * @throws NotFoundError if quote does not exist
   */
  async updateQuoteStatus(id: string, status: QuoteStatus) {
    // Verify quote exists before updating
    const existing = await quoteRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Quote', id);
    }

    const updated = await quoteRepository.updateStatus(id, status);
    return this.formatQuote(updated);
  }

  /**
   * Format a quote record, parsing JSON-serialized missing_items in analysis.
   */
  private formatQuote(quote: Record<string, unknown>): Record<string, unknown> {
    const analysis = quote.analysis as Record<string, unknown> | null;

    if (analysis && typeof analysis.missing_items === 'string') {
      try {
        return {
          ...quote,
          analysis: {
            ...analysis,
            missing_items: JSON.parse(analysis.missing_items as string),
          },
        };
      } catch {
        return quote;
      }
    }

    return quote;
  }
}

export const quoteService = new QuoteService();
