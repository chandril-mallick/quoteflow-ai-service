import { Request, Response, NextFunction } from 'express';
import { AppRequest } from '../types';

/**
 * Logs incoming requests and their completion with timing information.
 *
 * Format: [TIMESTAMP] METHOD URL — STATUS (DURATION ms) [REQUEST_ID]
 */
export function loggerMiddleware(req: Request, res: Response, next: NextFunction): void {
  const appReq = req as AppRequest;
  const start = Date.now();
  const timestamp = new Date().toISOString();

  // Log incoming request
  console.log(`[${timestamp}] → ${req.method} ${req.originalUrl} [${appReq.requestId}]`);

  // Log completion on response finish
  res.on('finish', () => {
    const duration = Date.now() - start;
    const statusCode = res.statusCode;
    const level = statusCode >= 400 ? '⚠' : '✓';

    console.log(
      `[${new Date().toISOString()}] ${level} ${req.method} ${req.originalUrl} — ${statusCode} (${duration}ms) [${appReq.requestId}]`,
    );
  });

  next();
}
