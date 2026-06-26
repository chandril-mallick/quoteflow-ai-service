import { prisma } from '../config/database';
import { Prisma } from '@prisma/client';

export interface QuoteFilters {
  customer?: string;
  project?: string;
}

/**
 * Repository handling all QuoteRequest database operations via Prisma.
 * This layer contains zero business logic — only data access.
 */
export class QuoteRepository {
  /**
   * Find all quotes with pagination and optional search filters.
   */
  async findAll(skip: number, take: number, filters: QuoteFilters = {}) {
    const where = this.buildWhereClause(filters);

    return prisma.quoteRequest.findMany({
      where,
      skip,
      take,
      orderBy: { created_date: 'desc' },
      include: { analysis: true },
    });
  }

  /**
   * Count total quotes matching the given filters (for pagination meta).
   */
  async count(filters: QuoteFilters = {}): Promise<number> {
    const where = this.buildWhereClause(filters);
    return prisma.quoteRequest.count({ where });
  }

  /**
   * Find a single quote by ID, including its analysis result.
   */
  async findById(id: string) {
    return prisma.quoteRequest.findUnique({
      where: { id },
      include: { analysis: true },
    });
  }

  /**
   * Create a new quote request.
   */
  async create(data: { customer: string; project: string; estimated_value: number }) {
    return prisma.quoteRequest.create({
      data,
      include: { analysis: true },
    });
  }

  /**
   * Update the status of an existing quote.
   */
  async updateStatus(id: string, status: string) {
    return prisma.quoteRequest.update({
      where: { id },
      data: { status },
      include: { analysis: true },
    });
  }

  /**
   * Build Prisma where clause from search filters.
   * Uses case-insensitive `contains` for partial matching.
   */
  private buildWhereClause(filters: QuoteFilters): Prisma.QuoteRequestWhereInput {
    const where: Prisma.QuoteRequestWhereInput = {};

    if (filters.customer) {
      where.customer = { contains: filters.customer };
    }

    if (filters.project) {
      where.project = { contains: filters.project };
    }

    return where;
  }
}

export const quoteRepository = new QuoteRepository();
