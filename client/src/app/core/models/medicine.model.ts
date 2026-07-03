/**
 * Medicine & category contracts — mirror the backend's public shapes
 * (see server/src/utils/sanitize.js).
 */

export type MedicineFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'CUSTOM';
export type FoodTiming = 'BEFORE_FOOD' | 'AFTER_FOOD' | 'ANYTIME';

export interface MedicineCategory {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Medicine {
  id: string;
  name: string;
  dosage: string;
  quantity: number | null;
  frequency: MedicineFrequency;
  foodTiming: FoodTiming;
  startDate: string;
  endDate: string | null;
  notes: string | null;
  categoryId: string | null;
  category: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
}

/** Payload for creating/updating a medicine (dates as ISO strings). */
export interface MedicinePayload {
  name: string;
  dosage: string;
  quantity?: number | null;
  frequency: MedicineFrequency;
  foodTiming: FoodTiming;
  startDate: string;
  endDate?: string | null;
  notes?: string;
  categoryId?: string;
}

/** Query options for the paginated list endpoint. */
export interface MedicineListQuery {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  frequency?: MedicineFrequency;
  sort?: 'createdAt' | 'name' | 'startDate';
  order?: 'asc' | 'desc';
}

export const FREQUENCY_OPTIONS: { value: MedicineFrequency; label: string }[] = [
  { value: 'DAILY', label: 'Daily' },
  { value: 'WEEKLY', label: 'Weekly' },
  { value: 'MONTHLY', label: 'Monthly' },
  { value: 'CUSTOM', label: 'Custom' },
];

export const FOOD_TIMING_OPTIONS: { value: FoodTiming; label: string }[] = [
  { value: 'BEFORE_FOOD', label: 'Before food' },
  { value: 'AFTER_FOOD', label: 'After food' },
  { value: 'ANYTIME', label: 'Anytime' },
];
