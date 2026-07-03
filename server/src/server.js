import { createApp } from './app.js';
import { config } from './config/env.js';
import { logger } from './config/logger.js';
import { connectDatabase, disconnectDatabase } from './config/prisma.js';
import { startScheduler, stopScheduler } from './jobs/reminder.scheduler.js';
import { closeTransport } from './integrations/email/transport.js';

/**
 * Server entrypoint.
 *
 * Building the app (app.js) is kept separate from starting it (here) so the
 * app can be imported into integration tests without binding a port.
 *
 * Boot sequence: verify the database connection first (fail-fast), then
 * start listening. Shutdown drains HTTP connections and closes the DB pool.
 */
async function bootstrap() {
  await connectDatabase();

  const app = createApp();

  const server = app.listen(config.app.port, () => {
    logger.info(
      `🚀 MediNotify AI API running in ${config.env} mode at http://localhost:${config.app.port}/api/${config.app.apiVersion}`
    );
  });

  // Start the reminder cron scan once the server is up.
  startScheduler();

  // Graceful shutdown: stop accepting connections, finish in-flight requests,
  // close the DB pool, then exit.
  async function shutdown(signal) {
    logger.info(`${signal} received — shutting down gracefully...`);
    stopScheduler();
    closeTransport();
    server.close(async () => {
      await disconnectDatabase();
      logger.info('HTTP server closed. Bye 👋');
      process.exit(0);
    });
    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10_000).unref();
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

// Last-resort safety nets for programmer errors.
process.on('unhandledRejection', (reason) => {
  logger.error({ reason }, 'Unhandled promise rejection');
});
process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'Uncaught exception — exiting');
  process.exit(1);
});

bootstrap().catch((err) => {
  logger.fatal({ err }, 'Failed to start server');
  process.exit(1);
});
