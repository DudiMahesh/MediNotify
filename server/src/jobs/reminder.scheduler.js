import cron from 'node-cron';
import { config } from '../config/env.js';
import { logger } from '../config/logger.js';
import { reminderRepository } from '../repositories/reminder.repository.js';
import { reminderHistoryRepository } from '../repositories/reminderHistory.repository.js';
import { notificationService } from '../services/notification.service.js';
import { computeNextRunAt } from '../utils/schedule.js';

/**
 * Reminder scheduler.
 *
 * A node-cron task runs every minute, finds active reminders whose `nextRunAt`
 * has arrived, and for each one:
 *   1. creates a PENDING dose (ReminderHistory) for the scheduled instant,
 *   2. advances `nextRunAt` to the next FUTURE occurrence (missed slots are
 *      skipped, not back-filled, so downtime never floods the user), and
 *   3. deactivates the reminder once its medicine's end date has passed.
 *
 * Notification delivery (email / browser push) is layered on top of these dose
 * rows in a later step; this job only owns dose generation + schedule advance.
 */

let task = null;
let running = false; // guards against overlapping ticks on a slow DB

/** Process all due reminders once. Exported for manual triggering / tests. */
export async function runDueReminders(now = new Date()) {
  const due = await reminderRepository.findDue(now);
  if (due.length === 0) return { processed: 0 };

  let processed = 0;
  for (const reminder of due) {
    try {
      // 1) Record the dose for the instant this reminder was scheduled to fire.
      const dose = await reminderHistoryRepository.create({
        reminderId: reminder.id,
        userId: reminder.userId,
        medicineId: reminder.medicineId,
        scheduledFor: reminder.nextRunAt,
        status: 'PENDING',
      });

      // 1b) Fire an in-app / email notification for the dose. Non-throwing —
      //     a delivery failure must not stop the schedule from advancing.
      if (reminder.user) {
        await notificationService.notifyDose({
          user: reminder.user,
          medicine: reminder.medicine,
          dose,
        });
      }

      // 2) Compute the next future occurrence from "now".
      let nextRunAt = computeNextRunAt(reminder, now);

      // 3) Stop scheduling past the medicine's end date.
      const endDate = reminder.medicine?.endDate;
      if (nextRunAt && endDate && nextRunAt.getTime() > new Date(endDate).getTime()) {
        nextRunAt = null;
      }

      await reminderRepository.updateById(reminder.id, {
        lastRunAt: now,
        nextRunAt,
        isActive: nextRunAt !== null,
      });

      processed++;
    } catch (err) {
      // One bad reminder must not abort the whole scan.
      logger.error({ err, reminderId: reminder.id }, 'Failed to process due reminder');
    }
  }

  if (processed > 0) logger.info({ processed }, '⏰ Scheduler generated doses');
  return { processed };
}

/** Start the every-minute cron scan (no-op if disabled via env). */
export function startScheduler() {
  if (!config.scheduler.enabled) {
    logger.warn('Reminder scheduler is DISABLED (SCHEDULER_ENABLED=false)');
    return null;
  }

  const options = config.scheduler.timezone ? { timezone: config.scheduler.timezone } : {};

  task = cron.schedule(
    '* * * * *',
    async () => {
      if (running) {
        logger.warn('Previous scheduler tick still running — skipping this minute');
        return;
      }
      running = true;
      try {
        await runDueReminders(new Date());
      } catch (err) {
        logger.error({ err }, 'Scheduler tick failed');
      } finally {
        running = false;
      }
    },
    options
  );

  logger.info(
    `⏰ Reminder scheduler started (every minute${
      config.scheduler.timezone ? `, tz=${config.scheduler.timezone}` : ''
    })`
  );
  return task;
}

/** Stop the cron scan (used on graceful shutdown). */
export function stopScheduler() {
  if (task) {
    task.stop();
    task = null;
    logger.info('Reminder scheduler stopped');
  }
}
