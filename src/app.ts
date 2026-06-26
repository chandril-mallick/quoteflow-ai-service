import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import { appRoutes } from './routes';
import { requestIdMiddleware } from './middleware/request-id.middleware';
import { loggerMiddleware } from './middleware/logger.middleware';
import { errorHandlerMiddleware } from './middleware/error-handler.middleware';
import { swaggerSpec } from './config/swagger';

const app = express();

// ─── Global Middleware ────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestIdMiddleware);
app.use(loggerMiddleware);

// ─── Swagger Documentation ───────────────────────
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'Quote Management API Docs',
}));

// Serve raw OpenAPI spec as JSON
app.get('/api-docs.json', (_req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// ─── Routes ───────────────────────────────────────
app.use(appRoutes);

// ─── 404 Handler ──────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${_req.method} ${_req.originalUrl} not found`,
  });
});

// ─── Error Handler (must be last) ─────────────────
app.use(errorHandlerMiddleware);

export { app };
