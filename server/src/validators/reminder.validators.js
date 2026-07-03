import { z } from 'zod';

const FREQUENCIES = ['DAILY', 'WEEKLY', 'MONTHLY', 'CUSTOM'];
const DOSE_STATUSES = ['PENDING', 'TAKEN', 'SKIPPED', 'SNOOZED'];

// "HH:mm" 24-hour clock.
const timeOfDay = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be in HH:mm (24h) format');

const daysOfWeek = z.array(z.number().int().min(0).max(6)).max(7);
const dayOfMonth = z.number().int().min(1).max(31);

/**
 * Cross-field rules: WEEKLY needs at least one weekday; MONTHLY needs a day.
 * Applied to both create and update (update only checks when frequency is present).
 */
const recurrenceRules = (data, ctx) => {
  if (data.frequency === 'WEEKLY' && (!data.daysOfWeek || data.daysOfWeek.length === 0)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['daysOfWeek'],
      message: 'Select at least one weekday for a weekly reminder',
    });
  }
  if (data.frequency === 'MONTHLY' && data.dayOfMonth == null) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['dayOfMonth'],
      message: 'Provide a day of month for a monthly reminder',
    });
  }
};

export const createReminderSchema = z
  .object({
    medicineId: z.string().min(1, 'medicineId is required'),
    timeOfDay,
    frequency: z.enum(FREQUENCIES).default('DAILY'),
    daysOfWeek: daysOfWeek.optional().default([]),
    dayOfMonth: dayOfMonth.optional(),
    isActive: z.boolean().optional().default(true),
  })
  .superRefine(recurrenceRules);

export const updateReminderSchema = z
  .object({
    timeOfDay: timeOfDay.optional(),
    frequency: z.enum(FREQUENCIES).optional(),
    daysOfWeek: daysOfWeek.optional(),
    dayOfMonth: dayOfMonth.nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'At least one field must be provided' })
  .superRefine(recurrenceRules);

export const reminderIdParamSchema = z.object({
  id: z.string().min(1, 'Invalid reminder id'),
});

export const listReminderQuerySchema = z.object({
  medicineId: z.string().min(1).optional(),
  isActive: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
});

// ─── Doses (ReminderHistory) ────────────────────────────────────

export const doseIdParamSchema = z.object({
  id: z.string().min(1, 'Invalid dose id'),
});

/** Mark a dose as taken or skipped (PENDING/SNOOZED are system-managed). */
export const markDoseSchema = z.object({
  status: z.enum(['TAKEN', 'SKIPPED']),
});

export const snoozeDoseSchema = z.object({
  minutes: z.coerce.number().int().min(1).max(1440).default(10),
});

export const listDoseQuerySchema = z.object({
  status: z.enum(DOSE_STATUSES).optional(),
  // Single calendar day (YYYY-MM-DD); takes precedence over from/to.
  date: z.coerce.date().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});
