import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { ValidationError } from '../utils/errors';

type ValidationTarget = 'body' | 'params' | 'query';

/**
 * Factory function that returns Express middleware for Zod schema validation.
 * Validates the specified request property (body, params, or query) against the schema.
 *
 * On validation failure, throws a structured ValidationError (422).
 */
export function validate(schema: ZodSchema, target: ValidationTarget = 'body') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      const parsed = schema.parse(req[target]);

      // Replace the target with parsed (and transformed) data
      (req as unknown as Record<string, unknown>)[target] = parsed;

      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const formattedErrors = error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
        }));

        next(new ValidationError('Validation failed', formattedErrors));
        return;
      }

      next(error);
    }
  };
}
