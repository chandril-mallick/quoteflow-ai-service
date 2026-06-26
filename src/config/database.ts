import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Gracefully disconnect Prisma when the process terminates.
 */
async function gracefulShutdown(): Promise<void> {
  await prisma.$disconnect();
}

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);

export { prisma };
