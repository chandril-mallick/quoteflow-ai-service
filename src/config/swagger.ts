import swaggerJsdoc from 'swagger-jsdoc';
import { config } from './index';

const swaggerOptions: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Quote Management API',
      version: '1.0.0',
      description:
        'Production-quality Quote Management Backend with AI Analysis integration via FastAPI.',
      contact: {
        name: 'API Support',
      },
    },
    servers: [
      {
        url: `http://localhost:${config.port}`,
        description: 'Development server',
      },
    ],
    tags: [
      { name: 'Quotes', description: 'Quote request management' },
      { name: 'Analysis', description: 'AI-powered quote analysis' },
      { name: 'System', description: 'System health and diagnostics' },
    ],
  },
  apis: ['./src/routes/*.ts'],
};

export const swaggerSpec = swaggerJsdoc(swaggerOptions);
