/**
 * Reminder scheduling math.
 *
 * Given a reminder's recurrence rule, compute the next instant (strictly in the
 * future relative to `from`) at which a dose should fire. All arithmetic uses
 * the server's LOCAL timezone — `timeOfDay` is stored as "HH:mm" in the user's
 * local time, and for this project the server is assumed to run in that zone.
 * (A per-user timezone column can be added later without touching call sites.)
 */

/** Parse "HH:mm" → { hours, minutes }. */
export function parseTimeOfDay(timeOfDay) {
  const [h, m] = String(timeOfDay).split(':').map(Number);
  return { hours: h, minutes: m };
}

/** A new Date on the same calendar day as `base` but at h:m:00.000 local. */
function atTime(base, hours, minutes) {
  const d = new Date(base);
  d.setHours(hours, minutes, 0, 0);
  return d;
}

const DAY_MS = 86_400_000;

/**
 * Compute the next run instant for a reminder.
 *
 * @param {object} reminder
 * @param {string} reminder.timeOfDay   "HH:mm"
 * @param {'DAILY'|'WEEKLY'|'MONTHLY'|'CUSTOM'} reminder.frequency
 * @param {number[]} [reminder.daysOfWeek] 0=Sun..6=Sat (WEEKLY)
 * @param {number} [reminder.dayOfMonth]   1..31 (MONTHLY)
 * @param {Date} [from] reference instant (default: now)
 * @returns {Date|null} next fire time strictly after `from`, or null if unschedulable
 */
export function computeNextRunAt(reminder, from = new Date()) {
  const { hours, minutes } = parseTimeOfDay(reminder.timeOfDay);
  const fromTs = from.getTime();

  switch (reminder.frequency) {
    case 'WEEKLY': {
      const days = (reminder.daysOfWeek ?? []).filter((d) => d >= 0 && d <= 6);
      if (days.length === 0) return null;
      // Scan the next 7 days (inclusive of today) for the first matching weekday.
      for (let offset = 0; offset <= 7; offset++) {
        const candidate = atTime(new Date(fromTs + offset * DAY_MS), hours, minutes);
        if (days.includes(candidate.getDay()) && candidate.getTime() > fromTs) {
          return candidate;
        }
      }
      return null;
    }

    case 'MONTHLY': {
      const dom = reminder.dayOfMonth;
      if (!dom) return null;
      // Try this month, then roll forward; clamp to the month's last day.
      for (let offset = 0; offset <= 12; offset++) {
        const ref = new Date(from.getFullYear(), from.getMonth() + offset, 1);
        const daysInMonth = new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate();
        const day = Math.min(dom, daysInMonth);
        const candidate = new Date(ref.getFullYear(), ref.getMonth(), day, hours, minutes, 0, 0);
        if (candidate.getTime() > fromTs) return candidate;
      }
      return null;
    }

    // DAILY and CUSTOM both fire every day at the given time.
    case 'DAILY':
    case 'CUSTOM':
    default: {
      let candidate = atTime(from, hours, minutes);
      if (candidate.getTime() <= fromTs) {
        candidate = atTime(new Date(fromTs + DAY_MS), hours, minutes);
      }
      return candidate;
    }
  }
}
