import dotenv from 'dotenv';
import { z } from 'zod';

// Load variables from `.env` into process.env. When the app is started with
// `node --env-file=.env` they're already loaded; this call is a harmless
// no-op in that case and a safety net for tests / direct execution.
dotenv.config({ quiet: true });

/**
 * Schema for ALL environment variables the server understands.
 *
 * Validating at boot (fail-fast) means a misconfigured deploy crashes
 * immediately with a clear message instead of failing mysteriously later.
 * Integration secrets (SMTP / Gemini / Cloudinary) are optional here and
 * validated by their own modules when those features are enabled.
 */
const envSchema = z.object({
  // App
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  API_VERSION: z.string().default('v1'),
  // Display name used in emails and notifications.
  APP_NAME: z.string().default('MediNotify AI'),
  // Comma-separated allowlist of frontend origins for CORS
  CLIENT_URL: z.string().default('http://localhost:4200'),

  // Database
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  DIRECT_URL: z.string().optional(),

  // JWT
  JWT_ACCESS_SECRET: z.string().min(16, 'JWT_ACCESS_SECRET must be at least 16 chars'),
  JWT_REFRESH_SECRET: z.string().min(16, 'JWT_REFRESH_SECRET must be at least 16 chars'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  JWT_REFRESH_REMEMBER_EXPIRES_IN: z.string().default('30d'),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(8).max(15).default(12),

  // Admin
  ADMIN_SECRET_KEY: z.string().min(1, 'ADMIN_SECRET_KEY is required'),

  // Email (optional until enabled)
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().optional(),
  SMTP_SECURE: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  EMAIL_FROM: z.string().optional(),

  // Gemini (optional until enabled)
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-1.5-flash'),

  // Cloudinary (optional until enabled)
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),

  // Rate limiting
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),

  // Password reset
  RESET_TOKEN_EXPIRES_IN: z.string().default('15m'),

  // Reminder scheduler
  SCHEDULER_ENABLED: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .default('true'),
  // IANA timezone for the cron scan (e.g. "Asia/Kolkata"); blank = server local.
  SCHEDULER_TIMEZONE: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // Pretty-print every invalid/missing variable, then exit.
  const issues = parsed.error.issues
    .map((i) => `  • ${i.path.join('.')}: ${i.message}`)
    .join('\n');
  // eslint-disable-next-line no-console
  console.error(`\n❌ Invalid environment configuration:\n${issues}\n`);
  process.exit(1);
}

const env = parsed.data;

/**
 * Strongly-grouped, frozen config object consumed across the app.
 * Group everything by concern so call sites read like `config.jwt.accessSecret`.
 */
export const config = Object.freeze({
  env: env.NODE_ENV,
  isProd: env.NODE_ENV === 'production',
  isDev: env.NODE_ENV === 'development',
  isTest: env.NODE_ENV === 'test',

  app: {
    name: env.APP_NAME,
    port: env.PORT,
    apiVersion: env.API_VERSION,
    // Build a clean array of allowed origins from the comma list
    clientOrigins: env.CLIENT_URL.split(',').map((o) => o.trim()).filter(Boolean),
  },

  db: {
    url: env.DATABASE_URL,
    directUrl: env.DIRECT_URL,
  },

  jwt: {
    accessSecret: env.JWT_ACCESS_SECRET,
    refreshSecret: env.JWT_REFRESH_SECRET,
    accessExpiresIn: env.JWT_ACCESS_EXPIRES_IN,
    refreshExpiresIn: env.JWT_REFRESH_EXPIRES_IN,
    refreshRememberExpiresIn: env.JWT_REFRESH_REMEMBER_EXPIRES_IN,
  },

  bcrypt: {
    saltRounds: env.BCRYPT_SALT_ROUNDS,
  },

  admin: {
    secretKey: env.ADMIN_SECRET_KEY,
  },

  smtp: {
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
    from: env.EMAIL_FROM,
  },

  gemini: {
    apiKey: env.GEMINI_API_KEY,
    model: env.GEMINI_MODEL,
  },

  cloudinary: {
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    apiKey: env.CLOUDINARY_API_KEY,
    apiSecret: env.CLOUDINARY_API_SECRET,
  },

  rateLimit: {
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.RATE_LIMIT_MAX,
    authMax: env.AUTH_RATE_LIMIT_MAX,
  },

  resetToken: {
    expiresIn: env.RESET_TOKEN_EXPIRES_IN,
  },

  scheduler: {
    enabled: env.SCHEDULER_ENABLED,
    timezone: env.SCHEDULER_TIMEZONE,
  },
});
