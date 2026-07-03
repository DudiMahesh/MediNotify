import { config } from '../../config/env.js';

/**
 * HTML email templates.
 *
 * Emails are rendered with inline styles only — mail clients strip <style>
 * blocks and external CSS, so every visual rule lives on the element. Each
 * builder returns `{ subject, html }` ready to hand to `sendMail()`.
 */

const BRAND = config.app.name;
const PRIMARY = '#0ea5e9'; // sky-500, matches the app's azure-blue theme
const appUrl = config.app.clientOrigins[0] ?? 'http://localhost:4200';

/** Shared shell: header band + card + muted footer. `body` is inner HTML. */
function layout(body) {
  return `
  <div style="margin:0;padding:24px;background:#f1f5f9;font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
      <div style="background:${PRIMARY};padding:20px 24px;">
        <span style="font-size:18px;font-weight:700;color:#ffffff;">💊 ${BRAND}</span>
      </div>
      <div style="padding:24px;">
        ${body}
      </div>
      <div style="padding:16px 24px;background:#f8fafc;border-top:1px solid #e2e8f0;">
        <p style="margin:0;font-size:12px;color:#64748b;">
          You're receiving this because you use ${BRAND}. Manage reminders any time at
          <a href="${appUrl}" style="color:${PRIMARY};text-decoration:none;">${appUrl}</a>.
        </p>
      </div>
    </div>
  </div>`;
}

/** A solid call-to-action button. */
function button(href, label) {
  return `<a href="${href}" style="display:inline-block;background:${PRIMARY};color:#ffffff;
    text-decoration:none;font-weight:600;padding:12px 22px;border-radius:8px;font-size:14px;">${label}</a>`;
}

/** Format an ISO/Date instant as a friendly local time, e.g. "08:00 AM". */
function formatTime(value) {
  const d = new Date(value);
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

/**
 * Dose reminder email — sent when the scheduler generates a due dose.
 * @param {object} p
 * @param {string} p.userName
 * @param {{ name: string, dosage?: string }} p.medicine
 * @param {Date|string} p.scheduledFor
 */
export function doseReminderTemplate({ userName, medicine, scheduledFor }) {
  const time = formatTime(scheduledFor);
  const dosage = medicine.dosage ? ` (${medicine.dosage})` : '';
  const dosesUrl = `${appUrl}/doses`;

  const subject = `⏰ Time for your ${medicine.name}`;
  const html = layout(`
    <h1 style="margin:0 0 12px;font-size:20px;">Hi ${userName}, it's medicine time</h1>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.5;color:#334155;">
      This is your reminder to take the following dose, scheduled for <strong>${time}</strong>:
    </p>
    <div style="margin:0 0 20px;padding:16px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;">
      <div style="font-size:16px;font-weight:700;">${medicine.name}${dosage}</div>
      <div style="margin-top:4px;font-size:13px;color:#64748b;">Scheduled for ${time}</div>
    </div>
    <p style="margin:0 0 20px;font-size:14px;color:#334155;">
      Open ${BRAND} to mark it as taken, skip, or snooze.
    </p>
    ${button(dosesUrl, 'View today’s doses')}
  `);

  return { subject, html };
}

/**
 * Password-reset email — sent from the forgot-password flow.
 * @param {object} p
 * @param {string} p.userName
 * @param {string} p.resetUrl
 * @param {string} p.expiresIn  Human-readable validity, e.g. "15m".
 */
export function passwordResetTemplate({ userName, resetUrl, expiresIn }) {
  const subject = `Reset your ${BRAND} password`;
  const html = layout(`
    <h1 style="margin:0 0 12px;font-size:20px;">Password reset requested</h1>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.5;color:#334155;">
      Hi ${userName}, we received a request to reset your password. Click the button
      below to choose a new one. This link expires in <strong>${expiresIn}</strong>.
    </p>
    <p style="margin:0 0 22px;">${button(resetUrl, 'Reset password')}</p>
    <p style="margin:0;font-size:13px;color:#64748b;line-height:1.5;">
      If you didn't request this, you can safely ignore this email — your password
      won't change. If the button doesn't work, copy this link into your browser:<br />
      <a href="${resetUrl}" style="color:${PRIMARY};word-break:break-all;">${resetUrl}</a>
    </p>
  `);

  return { subject, html };
}
