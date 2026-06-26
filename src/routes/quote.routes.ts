import { Router } from 'express';
import { quoteController } from '../controllers/quote.controller';
import { analysisController } from '../controllers/analysis.controller';
import { validate } from '../middleware/validate.middleware';
import {
  createQuoteSchema,
  updateStatusSchema,
  quoteIdParamSchema,
  quoteQuerySchema,
} from '../validators/quote.validator';

const router = Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     QuoteRequest:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         customer:
 *           type: string
 *         project:
 *           type: string
 *         status:
 *           type: string
 *           enum: [New, In Review, Needs Info, Completed]
 *         estimated_value:
 *           type: number
 *         created_date:
 *           type: string
 *           format: date-time
 *         analysis:
 *           $ref: '#/components/schemas/AnalysisResult'
 *     AnalysisResult:
 *       type: object
 *       nullable: true
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         quote_id:
 *           type: string
 *           format: uuid
 *         risk:
 *           type: string
 *         confidence:
 *           type: integer
 *         missing_items:
 *           type: array
 *           items:
 *             type: string
 *         analyzed_at:
 *           type: string
 *           format: date-time
 *     CreateQuoteBody:
 *       type: object
 *       required:
 *         - customer
 *         - project
 *       properties:
 *         customer:
 *           type: string
 *           minLength: 1
 *         project:
 *           type: string
 *           minLength: 1
 *         estimated_value:
 *           type: number
 *           minimum: 0
 *           default: 0
 *     UpdateStatusBody:
 *       type: object
 *       required:
 *         - status
 *       properties:
 *         status:
 *           type: string
 *           enum: [New, In Review, Needs Info, Completed]
 *     ApiResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *         data:
 *           type: object
 *         meta:
 *           type: object
 *     ApiError:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: false
 *         message:
 *           type: string
 *         error:
 *           type: string
 */

/**
 * @swagger
 * /api/v1/quotes:
 *   get:
 *     summary: List all quotes
 *     description: Returns a paginated list of quotes with optional search filters.
 *     tags: [Quotes]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *           maximum: 100
 *         description: Items per page
 *       - in: query
 *         name: customer
 *         schema:
 *           type: string
 *         description: Filter by customer name (partial match)
 *       - in: query
 *         name: project
 *         schema:
 *           type: string
 *         description: Filter by project name (partial match)
 *     responses:
 *       200:
 *         description: Paginated list of quotes
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/QuoteRequest'
 *                 meta:
 *                   type: object
 *                   properties:
 *                     page:
 *                       type: integer
 *                     limit:
 *                       type: integer
 *                     total:
 *                       type: integer
 *                     totalPages:
 *                       type: integer
 *                     hasNext:
 *                       type: boolean
 *                     hasPrev:
 *                       type: boolean
 */
router.get(
  '/',
  validate(quoteQuerySchema, 'query'),
  quoteController.getQuotes.bind(quoteController),
);

/**
 * @swagger
 * /api/v1/quotes/{id}:
 *   get:
 *     summary: Get a quote by ID
 *     description: Returns a single quote with its analysis result (if available).
 *     tags: [Quotes]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Quote UUID
 *     responses:
 *       200:
 *         description: Quote found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/QuoteRequest'
 *       404:
 *         description: Quote not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 */
router.get(
  '/:id',
  validate(quoteIdParamSchema, 'params'),
  quoteController.getQuoteById.bind(quoteController),
);

/**
 * @swagger
 * /api/v1/quotes:
 *   post:
 *     summary: Create a new quote
 *     description: Creates a new quote request with default status "New".
 *     tags: [Quotes]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateQuoteBody'
 *     responses:
 *       201:
 *         description: Quote created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/QuoteRequest'
 *       422:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 */
router.post(
  '/',
  validate(createQuoteSchema, 'body'),
  quoteController.createQuote.bind(quoteController),
);

/**
 * @swagger
 * /api/v1/quotes/{id}/status:
 *   patch:
 *     summary: Update quote status
 *     description: Updates the status of an existing quote. Allowed values are New, In Review, Needs Info, Completed.
 *     tags: [Quotes]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateStatusBody'
 *     responses:
 *       200:
 *         description: Status updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/QuoteRequest'
 *       404:
 *         description: Quote not found
 *       422:
 *         description: Invalid status value
 */
router.patch(
  '/:id/status',
  validate(quoteIdParamSchema, 'params'),
  validate(updateStatusSchema, 'body'),
  quoteController.updateStatus.bind(quoteController),
);

/**
 * @swagger
 * /api/v1/quotes/{id}/analyze:
 *   post:
 *     summary: Trigger AI analysis
 *     description: Sends the quote to the FastAPI AI service for analysis. Stores and returns the result.
 *     tags: [Analysis]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Analysis completed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/QuoteRequest'
 *       404:
 *         description: Quote not found
 *       502:
 *         description: Invalid response from FastAPI
 *       503:
 *         description: FastAPI service unavailable
 */
router.post(
  '/:id/analyze',
  validate(quoteIdParamSchema, 'params'),
  analysisController.analyzeQuote.bind(analysisController),
);

export { router as quoteRoutes };
