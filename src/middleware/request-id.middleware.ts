import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { AppRequest } from '../types';

/**
 * Generates a unique request ID (UUID v4) for every incoming request.
 * Attaches it to `req.requestId` and sets `X-Request-Id` response header.
 */
export function requestIdMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const appReq = req as AppRequest;
  const requestId = (req.headers['x-request-id'] as string) || uuidv4();

  appReq.requestId = requestId;
  _res.setHeader('X-Request-Id', requestId);

  next();
}
