import { PrismaClient } from '@prisma/client';
import { config } from './env.js';
import { logger } from './logger.js';

/**
 * Prisma Client singleton.
 *
 * A single shared instance is reused across the whole process. We attach it
 * to `globalThis` in development so that `node --watch` hot-restarts don't
 * spawn a new client (and a new connection pool) on every file change.
 */
const createPrismaClient = () =>
  new PrismaClient({
    log: config.isDev ? ['warn', 'error'] : ['error'],
  });

const globalForPrisma = globalThis;

export const prisma = globalForPrisma.__prisma ?? createPrismaClient();

if (!config.isProd) {
  globalForPrisma.__prisma = prisma;
}

/** Verify connectivity at boot (fail-fast). */
export async function connectDatabase() {
  await prisma.$connect();
  logger.info('🗄️  Database connected');
}

/** Cleanly close the pool during graceful shutdown. */
export async function disconnectDatabase() {
  await prisma.$disconnect();
  logger.info('🗄️  Database disconnected');
}
