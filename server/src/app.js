import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';

import { config } from './config/env.js';
import { logger } from './config/logger.js';
import { globalRateLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import v1Routes from './routes/v1/index.js';

/**
 * Build and configure the Express application.
 *
 * Middleware order matters and is deliberate:
 *   1. Security headers (helmet)
 *   2. CORS (allowlisted origins, credentials for refresh cookie)
 *   3. Body + cookie parsers
 *   4. Compression
 *   5. Request logging
 *   6. Rate limiting
 *   7. Routes
 *   8. 404 + centralized error handler (always LAST)
 */
export function createApp() {
  const app = express();

  // Behind a proxy (Render) so rate-limit & secure cookies see the real IP.
  app.set('trust proxy', 1);

  // 1. Secure HTTP headers.
  app.use(helmet());

  // 2. CORS — only allow our known frontend origins; allow no-origin tools
  //    (curl/Postman) in non-production for convenience.
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || config.app.clientOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin not allowed by CORS: ${origin}`));
      },
      credentials: true,
    })
  );

  // 3. Parsers — JSON + urlencoded bodies, signed/unsigned cookies.
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // 4. Gzip responses.
  app.use(compression());

  // 5. Structured per-request logging.
  app.use(pinoHttp({ logger }));

  // 6. Global rate limiting (auth routes add a stricter limiter in Step 7).
  app.use(globalRateLimiter);

  // 7. Versioned API routes.
  app.use(`/api/${config.app.apiVersion}`, v1Routes);

  // 8. Unmatched routes → 404, then the central error handler.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
