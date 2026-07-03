import { AppError } from '../utils/AppError.js';
import { reminderHistoryRepository } from '../repositories/reminderHistory.repository.js';
import { toPublicDose } from '../utils/sanitize.js';
import { recordAudit } from '../utils/audit.js';

/** Start/end of the local calendar day containing `date`. */
function dayBounds(date) {
  const from = new Date(date);
  from.setHours(0, 0, 0, 0);
  const to = new Date(from);
  to.setDate(to.getDate() + 1);
  return { from, to };
}

/**
 * Dose logic: listing a user's scheduled doses and recording their response
 * (taken / skipped / snoozed). Doses themselves are created by the scheduler.
 */
export const doseService = {
  async list(userId, query) {
    let from = query.from;
    let to = query.to;
    if (query.date) {
      ({ from, to } = dayBounds(query.date));
    }

    const doses = await reminderHistoryRepository.findManyByUser({
      userId,
      status: query.status,
      from,
      to,
    });
    return doses.map(toPublicDose);
  },

  /** Mark a dose TAKEN or SKIPPED. */
  async mark(userId, id, status, req) {
    const dose = await reminderHistoryRepository.findByIdForUser(id, userId);
    if (!dose) throw AppError.notFound('Dose not found');

    const updated = await reminderHistoryRepository.updateById(id, {
      status,
      respondedAt: new Date(),
      snoozeUntil: null,
    });

    await recordAudit({
      actorId: userId,
      action: status === 'TAKEN' ? 'DOSE_TAKEN' : 'DOSE_SKIPPED',
      entity: 'ReminderHistory',
      entityId: id,
      req,
    });
    return toPublicDose(updated);
  },

  /** Snooze a dose for `minutes` minutes. */
  async snooze(userId, id, minutes, req) {
    const dose = await reminderHistoryRepository.findByIdForUser(id, userId);
    if (!dose) throw AppError.notFound('Dose not found');

    const snoozeUntil = new Date(Date.now() + minutes * 60_000);
    const updated = await reminderHistoryRepository.updateById(id, {
      status: 'SNOOZED',
      snoozeUntil,
      respondedAt: new Date(),
    });

    await recordAudit({
      actorId: userId,
      action: 'DOSE_SNOOZED',
      entity: 'ReminderHistory',
      entityId: id,
      metadata: { minutes },
      req,
    });
    return toPublicDose(updated);
  },
};
