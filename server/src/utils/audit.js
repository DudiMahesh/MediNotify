import { prisma } from '../config/prisma.js';
import { logger } from '../config/logger.js';

/**
 * Write an immutable audit-log entry. Used for security-relevant and admin
 * actions (logins, password resets, user blocks, deletes...).
 *
 * Deliberately NON-throwing: a failed audit write must never break the
 * primary operation — we log the failure and move on.
 *
 * @param {object} p
 * @param {string|null} [p.actorId]  User who performed the action.
 * @param {string} p.action          e.g. "USER_LOGIN", "PASSWORD_RESET".
 * @param {string} [p.entity]        Affected entity type, e.g. "User".
 * @param {string} [p.entityId]      Affected entity id.
 * @param {object} [p.metadata]      Extra context (no secrets).
 * @param {import('express').Request} [p.req]  For ip + user-agent.
 */
export async function recordAudit({ actorId = null, action, entity, entityId, metadata, req }) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId,
        action,
        entity,
        entityId,
        metadata,
        ipAddress: req?.ip,
        userAgent: req?.headers?.['user-agent'],
      },
    });
  } catch (err) {
    logger.error({ err, action }, 'Failed to write audit log');
  }
}
