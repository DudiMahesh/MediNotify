import nodemailer from 'nodemailer';
import { config } from '../../config/env.js';
import { logger } from '../../config/logger.js';

/**
 * Email transport (Nodemailer / SMTP).
 *
 * SMTP is OPTIONAL: the rest of the app must work even when no mail server is
 * configured (common in local dev and the academic demo). So this module is
 * defensive by design:
 *   • `isEmailConfigured()` reports whether the minimum SMTP settings exist.
 *   • The transporter is created lazily and cached (one connection pool).
 *   • `sendMail()` never throws — it returns `{ sent, skipped?, error? }` so
 *     callers (scheduler, auth flow) can decide what to do without try/catch
 *     leaking transport details everywhere.
 */

let transporter = null;

/** True when enough SMTP settings are present to attempt sending. */
export function isEmailConfigured() {
  const { host, port, user, pass } = config.smtp;
  return Boolean(host && port && user && pass);
}

/** Lazily build (and cache) the Nodemailer transporter. */
function getTransporter() {
  if (transporter) return transporter;

  transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure ?? config.smtp.port === 465, // 465 = implicit TLS
    auth: { user: config.smtp.user, pass: config.smtp.pass },
  });

  return transporter;
}

/** Sender identity — falls back to the SMTP user when EMAIL_FROM is unset. */
function fromAddress() {
  const from = config.smtp.from || config.smtp.user;
  return `${config.app.name} <${from}>`;
}

/**
 * Send one email. Safe to call unconditionally — if SMTP isn't configured the
 * send is skipped (and logged in dev) instead of erroring.
 *
 * @param {object} p
 * @param {string} p.to       Recipient address.
 * @param {string} p.subject  Subject line.
 * @param {string} p.html     HTML body.
 * @param {string} [p.text]   Optional plain-text fallback (auto-derived if omitted).
 * @returns {Promise<{ sent: boolean, skipped?: boolean, messageId?: string, error?: string }>}
 */
export async function sendMail({ to, subject, html, text }) {
  if (!isEmailConfigured()) {
    if (!config.isProd) {
      logger.warn({ to, subject }, '✉️  Email skipped (SMTP not configured)');
    }
    return { sent: false, skipped: true };
  }

  try {
    const info = await getTransporter().sendMail({
      from: fromAddress(),
      to,
      subject,
      html,
      // Derive a crude text fallback from the HTML if none was supplied.
      text: text ?? html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
    });
    logger.info({ to, subject, messageId: info.messageId }, '✉️  Email sent');
    return { sent: true, messageId: info.messageId };
  } catch (err) {
    logger.error({ err, to, subject }, 'Failed to send email');
    return { sent: false, error: err.message };
  }
}

/** Close the pooled SMTP connection on graceful shutdown (no-op if unused). */
export function closeTransport() {
  if (transporter) {
    transporter.close();
    transporter = null;
  }
}
