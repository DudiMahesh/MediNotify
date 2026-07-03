import pino from 'pino';
import { config } from './env.js';

/**
 * Application logger (Pino).
 *
 * - Development: pretty, colorized, human-readable output.
 * - Production:  fast structured JSON (ideal for log aggregators).
 *
 * Use this everywhere instead of console.log so logs are structured,
 * level-controlled, and consistent.
 */
export const logger = pino({
  level: config.isProd ? 'info' : 'debug',
  // Never log secrets if an object containing them is ever passed in.
  redact: {
    paths: ['req.headers.authorization', 'req.headers.cookie', '*.password', '*.token'],
    censor: '[redacted]',
  },
  transport: config.isProd
    ? undefined
    : {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:HH:MM:ss',
          ignore: 'pid,hostname',
        },
      },
});
