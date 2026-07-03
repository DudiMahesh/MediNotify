import { AppError } from '../utils/AppError.js';
import { config } from '../config/env.js';
import { logger } from '../config/logger.js';
import { ROLES } from '../constants/roles.js';
import { userRepository } from '../repositories/user.repository.js';
import { roleRepository } from '../repositories/role.repository.js';
import {
  hashPassword,
  comparePassword,
  generateResetToken,
  hashResetToken,
} from '../utils/password.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.js';
import { toPublicUser } from '../utils/sanitize.js';
import { recordAudit } from '../utils/audit.js';
import { parseDurationToMs } from '../utils/time.js';
import { sendMail } from '../integrations/email/transport.js';
import { passwordResetTemplate } from '../integrations/email/templates.js';

/**
 * Issue an access token + refresh token pair for a user.
 * @param {{ id: string, email: string, role: { name: string } }} user
 */
function issueTokens(user, remember = false) {
  const accessToken = signAccessToken({
    sub: user.id,
    email: user.email,
    role: user.role.name,
  });
  const refreshToken = signRefreshToken({ sub: user.id }, remember);
  return { accessToken, refreshToken };
}

export const authService = {
  /**
   * Register a new user (and log them in). Validates the admin secret key
   * when the requested role is ADMIN.
   */
  async register(input, req) {
    const existing = await userRepository.findByEmail(input.email, { includeDeleted: true });
    if (existing) {
      throw AppError.conflict('An account with this email already exists');
    }

    // Guard admin self-registration behind the server-side secret key.
    if (input.role === ROLES.ADMIN) {
      if (input.adminSecretKey !== config.admin.secretKey) {
        throw AppError.forbidden('Invalid admin secret key');
      }
    }

    const role = await roleRepository.findByName(input.role);
    if (!role) {
      // Roles are seeded; missing role means a misconfigured environment.
      throw AppError.badRequest(`Role "${input.role}" is not configured`);
    }

    const passwordHash = await hashPassword(input.password);
    const user = await userRepository.create({
      fullName: input.fullName,
      email: input.email,
      phone: input.phone,
      passwordHash,
      roleId: role.id,
    });

    await recordAudit({
      actorId: user.id,
      action: 'USER_REGISTERED',
      entity: 'User',
      entityId: user.id,
      metadata: { role: role.name },
      req,
    });

    const tokens = issueTokens(user, false);
    return { user: toPublicUser(user), ...tokens, remember: false };
  },

  /** Authenticate by email + password. */
  async login(input, req) {
    const user = await userRepository.findByEmail(input.email);

    // Same generic error whether the email is unknown or the password is
    // wrong — avoids leaking which emails are registered.
    if (!user || !(await comparePassword(input.password, user.passwordHash))) {
      throw AppError.unauthorized('Invalid email or password');
    }
    if (user.status === 'BLOCKED') {
      throw AppError.forbidden('Your account has been blocked. Contact an administrator.');
    }

    await userRepository.updateById(user.id, { lastLoginAt: new Date() });

    await recordAudit({
      actorId: user.id,
      action: 'USER_LOGIN',
      entity: 'User',
      entityId: user.id,
      req,
    });

    const tokens = issueTokens(user, input.rememberMe);
    return { user: toPublicUser(user), ...tokens, remember: input.rememberMe };
  },

  /** Exchange a valid refresh token for a fresh access token. */
  async refresh(refreshToken) {
    if (!refreshToken) throw AppError.unauthorized('No refresh token provided');

    let payload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw AppError.unauthorized('Invalid or expired refresh token');
    }

    const user = await userRepository.findById(payload.sub);
    if (!user) throw AppError.unauthorized('User no longer exists');
    if (user.status === 'BLOCKED') throw AppError.forbidden('Your account has been blocked');

    const accessToken = signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role.name,
    });
    return { user: toPublicUser(user), accessToken };
  },

  /**
   * Begin the forgot-password flow. Always resolves the same way regardless of
   * whether the email exists (prevents account enumeration). Emailing the link
   * is wired up in Step 11; for now the URL is logged in development.
   */
  async forgotPassword(email, req) {
    const user = await userRepository.findByEmail(email);
    const genericMessage =
      'If an account exists for that email, a password reset link has been sent.';

    if (!user) return { message: genericMessage };

    const { raw, hash } = generateResetToken();
    const expiry = new Date(Date.now() + parseDurationToMs(config.resetToken.expiresIn));
    await userRepository.updateById(user.id, {
      resetTokenHash: hash,
      resetTokenExpiry: expiry,
    });

    const resetUrl = `${config.app.clientOrigins[0]}/auth/reset-password?token=${raw}`;

    await recordAudit({
      actorId: user.id,
      action: 'PASSWORD_RESET_REQUESTED',
      entity: 'User',
      entityId: user.id,
      req,
    });

    // Email the reset link. `sendMail` no-ops (and warns in dev) when SMTP is
    // not configured, so the flow still works locally via the dev URL below.
    const { subject, html } = passwordResetTemplate({
      userName: user.fullName,
      resetUrl,
      expiresIn: config.resetToken.expiresIn,
    });
    await sendMail({ to: user.email, subject, html });

    // In development also surface the URL so the flow is testable without SMTP.
    if (!config.isProd) {
      logger.info({ resetUrl }, 'Password reset link (dev only)');
    }

    return {
      message: genericMessage,
      ...(config.isProd ? {} : { devResetUrl: resetUrl }),
    };
  },

  /** Complete the reset using the raw token from the email link. */
  async resetPassword(rawToken, newPassword, req) {
    const user = await userRepository.findByValidResetToken(hashResetToken(rawToken));
    if (!user) {
      throw AppError.badRequest('Invalid or expired password reset token');
    }

    const passwordHash = await hashPassword(newPassword);
    await userRepository.updateById(user.id, {
      passwordHash,
      resetTokenHash: null,
      resetTokenExpiry: null,
    });

    await recordAudit({
      actorId: user.id,
      action: 'PASSWORD_RESET',
      entity: 'User',
      entityId: user.id,
      req,
    });

    return { message: 'Password has been reset successfully. You can now log in.' };
  },

  /** Return the currently authenticated user's public profile. */
  async getMe(userId) {
    const user = await userRepository.findById(userId);
    if (!user) throw AppError.notFound('User not found');
    return toPublicUser(user);
  },
};
