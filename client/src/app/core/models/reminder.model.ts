import { MedicineFrequency } from './medicine.model';

/** Lifecycle of a single scheduled dose. */
export type DoseStatus = 'PENDING' | 'TAKEN' | 'SKIPPED' | 'SNOOZED';

interface MedicineRef {
  id: string;
  name: string;
  dosage: string;
}

export interface Reminder {
  id: string;
  medicineId: string;
  medicine: MedicineRef | null;
  timeOfDay: string; // "HH:mm"
  frequency: MedicineFrequency;
  daysOfWeek: number[]; // 0=Sun..6=Sat
  dayOfMonth: number | null;
  isActive: boolean;
  nextRunAt: string | null;
  lastRunAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReminderPayload {
  medicineId: string;
  timeOfDay: string;
  frequency: MedicineFrequency;
  daysOfWeek?: number[];
  dayOfMonth?: number | null;
  isActive?: boolean;
}

export interface Dose {
  id: string;
  reminderId: string;
  medicineId: string;
  medicine: MedicineRef | null;
  scheduledFor: string;
  status: DoseStatus;
  respondedAt: string | null;
  snoozeUntil: string | null;
  createdAt: string;
}

/** Sun-first weekday list for the WEEKLY picker (value = JS getDay()). */
export const WEEKDAYS: { value: number; label: string }[] = [
  { value: 0, label: 'Sun' },
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
];

export const SNOOZE_OPTIONS = [10, 15, 30, 60];
