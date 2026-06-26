import { Request, Response, NextFunction } from 'express';
import { AppError, ValidationError } from '../utils/errors';
import { ApiErrorResponse } from '../types';
import { config } from '../config';

/**
 * Centralized error handling middleware.
 * Catches all errors thrown in route handlers and middleware,
 * and returns a consistent JSON error response.
 */
export function errorHandlerMiddleware(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  // Log the error
  if (config.isDevelopment) {
    console.error(`[Error] ${err.message}`);
    console.error(err.stack);
  } else {
    console.error(`[Error] ${err.message}`);
  }

  // Handle known operational errors
  if (err instanceof AppError) {
    const response: ApiErrorResponse = {
      success: false,
      message: err.message,
    };

    // Attach validation details if present
    if (err instanceof ValidationError && err.details) {
      response.details = err.details;
    }

    // Include error name in development
    if (config.isDevelopment) {
      response.error = err.constructor.name;
    }

    res.status(err.statusCode).json(response);
    return;
  }

  // Handle unexpected errors
  const response: ApiErrorResponse = {
    success: false,
    message: 'An unexpected error occurred',
  };

  if (config.isDevelopment) {
    response.error = err.message;
  }

  res.status(500).json(response);
}
