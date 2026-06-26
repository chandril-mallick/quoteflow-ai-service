import { app } from './app';
import { config } from './config';

const server = app.listen(config.port, () => {
  console.log(`
  ┌─────────────────────────────────────────────┐
  │                                             │
  │   Quote Management API                      │
  │                                             │
  │   Server:    http://localhost:${config.port}          │
  │   Swagger:   http://localhost:${config.port}/api-docs │
  │   Env:       ${config.nodeEnv.padEnd(30)}│
  │                                             │
  └─────────────────────────────────────────────┘
  `);
});

// ─── Graceful Shutdown ────────────────────────────
function shutdown(signal: string): void {
  console.log(`\n[${signal}] Shutting down gracefully...`);
  server.close(() => {
    console.log('Server closed.');
    process.exit(0);
  });

  // Force shutdown after 10 seconds
  setTimeout(() => {
    console.error('Forced shutdown after timeout.');
    process.exit(1);
  }, 10_000);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
