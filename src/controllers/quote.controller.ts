import { Response, NextFunction } from 'express';
import { quoteService } from '../services/quote.service';
import { AppRequest, ApiResponse } from '../types';
import { parsePagination } from '../utils/helpers';

/**
 * Controller handling QuoteRequest HTTP endpoints.
 * Responsible for: parsing request data, calling service, formatting response.
 * Contains zero business logic.
 */
export class QuoteController {
  /**
   * GET /quotes
   * List all quotes with pagination and optional search.
   */
  async getQuotes(req: AppRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { page, limit } = req.query as unknown as { page: number; limit: number };
      const { skip } = parsePagination(page, limit);
      const customer = req.query.customer as string | undefined;
      const project = req.query.project as string | undefined;

      const result = await quoteService.getAllQuotes({
        page,
        limit,
        skip,
        customer,
        project,
      });

      res.json({
        success: true,
        data: result.data,
        meta: result.meta,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /quotes/:id
   * Get a single quote with its analysis result.
   */
  async getQuoteById(req: AppRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const quote = await quoteService.getQuoteById(id);

      res.json({
        success: true,
        data: quote,
      } as ApiResponse<typeof quote>);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /quotes
   * Create a new quote request.
   */
  async createQuote(req: AppRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { customer, project, estimated_value } = req.body;
      const quote = await quoteService.createQuote({ customer, project, estimated_value });

      res.status(201).json({
        success: true,
        data: quote,
      } as ApiResponse<typeof quote>);
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /quotes/:id/status
   * Update the status of an existing quote.
   */
  async updateStatus(req: AppRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const { status } = req.body;
      const quote = await quoteService.updateQuoteStatus(id, status);

      res.json({
        success: true,
        data: quote,
      } as ApiResponse<typeof quote>);
    } catch (error) {
      next(error);
    }
  }
}

export const quoteController = new QuoteController();
