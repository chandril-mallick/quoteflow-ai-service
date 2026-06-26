import axios from 'axios';
import { z } from 'zod';
import { fastapiClient } from '../utils/axios-client';
import { analysisRepository } from '../repositories/analysis.repository';
import { quoteRepository } from '../repositories/quote.repository';
import { NotFoundError, ServiceUnavailableError, BadGatewayError } from '../utils/errors';
import { FastAPIAnalyzeResponse } from '../types';

/**
 * Zod schema to validate the FastAPI response shape.
 * Ensures we don't store garbage data from a misbehaving upstream service.
 */
const fastapiResponseSchema = z.object({
  risk: z.string(),
  confidence: z.number(),
  missing_items: z.array(z.string()),
});

/**
 * Service handling AI analysis of quotes via FastAPI integration.
 */
export class AnalysisService {
  /**
   * Analyze a quote by calling the external FastAPI service.
   *
   * Flow:
   * 1. Verify quote exists
   * 2. Call FastAPI POST /analyze
   * 3. Validate response
   * 4. Upsert AnalysisResult
   * 5. Return merged quote + analysis
   *
   * @throws NotFoundError if quote doesn't exist
   * @throws ServiceUnavailableError if FastAPI is unreachable
   * @throws BadGatewayError if FastAPI returns invalid data
   */
  async analyzeQuote(quoteId: string) {
    // 1. Verify quote exists
    const quote = await quoteRepository.findById(quoteId);
    if (!quote) {
      throw new NotFoundError('Quote', quoteId);
    }

    // 2. Call FastAPI
    let fastapiResponse: FastAPIAnalyzeResponse;
    try {
      const response = await fastapiClient.post('/analyze', {
        quote_id: quoteId,
      });
      fastapiResponse = response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        // Connection refused, timeout, network error
        if (error.code === 'ECONNREFUSED' || error.code === 'ECONNABORTED' || !error.response) {
          throw new ServiceUnavailableError('FastAPI Analysis Service');
        }

        // Non-2xx response from FastAPI
        throw new BadGatewayError(
          `FastAPI returned status ${error.response.status}: ${error.response.statusText}`,
        );
      }
      throw error;
    }

    // 3. Validate response shape
    const parsed = fastapiResponseSchema.safeParse(fastapiResponse);
    if (!parsed.success) {
      throw new BadGatewayError('FastAPI returned an invalid response format');
    }

    // 4. Store analysis result (upsert supports re-analysis)
    const analysisResult = await analysisRepository.upsert({
      quote_id: quoteId,
      risk: parsed.data.risk,
      confidence: parsed.data.confidence,
      missing_items: JSON.stringify(parsed.data.missing_items),
    });

    // 5. Return merged response
    return {
      ...quote,
      analysis: {
        ...analysisResult,
        missing_items: parsed.data.missing_items,
      },
    };
  }
}

export const analysisService = new AnalysisService();
