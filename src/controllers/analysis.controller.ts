import { Response, NextFunction } from 'express';
import { analysisService } from '../services/analysis.service';
import { AppRequest, ApiResponse } from '../types';

/**
 * Controller handling AI analysis HTTP endpoints.
 */
export class AnalysisController {
  /**
   * POST /quotes/:id/analyze
   * Trigger AI analysis for a quote via FastAPI.
   */
  async analyzeQuote(req: AppRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const result = await analysisService.analyzeQuote(id);

      res.json({
        success: true,
        data: result,
      } as ApiResponse<typeof result>);
    } catch (error) {
      next(error);
    }
  }
}

export const analysisController = new AnalysisController();
