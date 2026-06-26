import { prisma } from '../config/database';

export interface CreateAnalysisData {
  quote_id: string;
  risk: string;
  confidence: number;
  missing_items: string; // JSON-serialized string array
}

/**
 * Repository handling all AnalysisResult database operations via Prisma.
 */
export class AnalysisRepository {
  /**
   * Find analysis result by quote ID.
   */
  async findByQuoteId(quoteId: string) {
    return prisma.analysisResult.findUnique({
      where: { quote_id: quoteId },
    });
  }

  /**
   * Create or update an analysis result for a quote.
   * Uses upsert to support re-analysis scenarios.
   */
  async upsert(data: CreateAnalysisData) {
    return prisma.analysisResult.upsert({
      where: { quote_id: data.quote_id },
      create: data,
      update: {
        risk: data.risk,
        confidence: data.confidence,
        missing_items: data.missing_items,
        analyzed_at: new Date(),
      },
    });
  }
}

export const analysisRepository = new AnalysisRepository();
