import { AppError } from '../utils/AppError.js';
import { reminderRepository } from '../repositories/reminder.repository.js';
import { medicineRepository } from '../repositories/medicine.repository.js';
import { toPublicReminder } from '../utils/sanitize.js';
import { recordAudit } from '../utils/audit.js';
import { computeNextRunAt } from '../utils/schedule.js';

/** Fields that affect the firing schedule — changing any forces a recompute. */
const TIMING_FIELDS = ['timeOfDay', 'frequency', 'daysOfWeek', 'dayOfMonth'];

/**
 * Reminder business logic. Every reminder belongs to a medicine the user owns;
 * `nextRunAt` is (re)computed here so the scheduler only ever reads it.
 */
export const reminderService = {
  async create(userId, input, req) {
    // Ownership: the medicine must exist and belong to the caller.
    const medicine = await medicineRepository.findByIdForUser(input.medicineId, userId);
    if (!medicine) throw AppError.badRequest('Medicine not found for this user');

    const nextRunAt = input.isActive
      ? computeNextRunAt({
          timeOfDay: input.timeOfDay,
          frequency: input.frequency,
          daysOfWeek: input.daysOfWeek,
          dayOfMonth: input.dayOfMonth,
        })
      : null;

    const reminder = await reminderRepository.create({
      userId,
      medicineId: input.medicineId,
      timeOfDay: input.timeOfDay,
      frequency: input.frequency,
      daysOfWeek: input.daysOfWeek ?? [],
      dayOfMonth: input.dayOfMonth ?? null,
      isActive: input.isActive,
      nextRunAt,
    });

    await recordAudit({
      actorId: userId,
      action: 'REMINDER_CREATED',
      entity: 'Reminder',
      entityId: reminder.id,
      metadata: { medicineId: input.medicineId, timeOfDay: input.timeOfDay },
      req,
    });
    return toPublicReminder(reminder);
  },

  async list(userId, query) {
    const reminders = await reminderRepository.findManyByUser({
      userId,
      medicineId: query.medicineId,
      isActive: query.isActive,
    });
    return reminders.map(toPublicReminder);
  },

  async getById(userId, id) {
    const reminder = await reminderRepository.findByIdForUser(id, userId);
    if (!reminder) throw AppError.notFound('Reminder not found');
    return toPublicReminder(reminder);
  },

  async update(userId, id, input, req) {
    const existing = await reminderRepository.findByIdForUser(id, userId);
    if (!existing) throw AppError.notFound('Reminder not found');

    const data = {};
    for (const key of ['timeOfDay', 'frequency', 'daysOfWeek', 'dayOfMonth', 'isActive']) {
      if (input[key] !== undefined) data[key] = input[key];
    }

    // Recompute nextRunAt if any timing field changed or the reminder was
    // (re)activated; clear it when deactivated.
    const timingChanged = TIMING_FIELDS.some((f) => input[f] !== undefined);
    const willBeActive = data.isActive ?? existing.isActive;

    if (!willBeActive) {
      data.nextRunAt = null;
    } else if (timingChanged || input.isActive === true) {
      data.nextRunAt = computeNextRunAt({
        timeOfDay: data.timeOfDay ?? existing.timeOfDay,
        frequency: data.frequency ?? existing.frequency,
        daysOfWeek: data.daysOfWeek ?? existing.daysOfWeek,
        dayOfMonth: data.dayOfMonth ?? existing.dayOfMonth,
      });
    }

    const updated = await reminderRepository.updateById(id, data);
    await recordAudit({
      actorId: userId,
      action: 'REMINDER_UPDATED',
      entity: 'Reminder',
      entityId: id,
      metadata: { fields: Object.keys(data) },
      req,
    });
    return toPublicReminder(updated);
  },

  async remove(userId, id, req) {
    const existing = await reminderRepository.findByIdForUser(id, userId);
    if (!existing) throw AppError.notFound('Reminder not found');

    await reminderRepository.deleteById(id);
    await recordAudit({
      actorId: userId,
      action: 'REMINDER_DELETED',
      entity: 'Reminder',
      entityId: id,
      req,
    });
    return { message: 'Reminder deleted' };
  },
};
