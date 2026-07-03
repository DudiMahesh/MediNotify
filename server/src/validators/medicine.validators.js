import { z } from 'zod';

// Mirror the Prisma enums so invalid values are rejected before hitting the DB.
const FREQUENCIES = ['DAILY', 'WEEKLY', 'MONTHLY', 'CUSTOM'];
const FOOD_TIMINGS = ['BEFORE_FOOD', 'AFTER_FOOD', 'ANYTIME'];

// Accepts an ISO date/datetime string and coerces to a Date.
const dateString = z.coerce.date({ invalid_type_error: 'Invalid date' });

const baseMedicine = {
  name: z.string().trim().min(1, 'Medicine name is required').max(120),
  dosage: z.string().trim().min(1, 'Dosage is required').max(60),
  quantity: z.coerce.number().int().min(0).max(100000).optional(),
  frequency: z.enum(FREQUENCIES).default('DAILY'),
  foodTiming: z.enum(FOOD_TIMINGS).default('ANYTIME'),
  startDate: dateString,
  endDate: dateString.optional(),
  notes: z.string().trim().max(1000).optional().or(z.literal('')),
  categoryId: z.string().min(1).optional().or(z.literal('')),
};

const endAfterStart = (data, ctx) => {
  if (data.startDate && data.endDate && data.endDate < data.startDate) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['endDate'],
      message: 'End date must be on or after the start date',
    });
  }
};

export const createMedicineSchema = z.object(baseMedicine).superRefine(endAfterStart);

export const updateMedicineSchema = z
  .object({
    name: baseMedicine.name.optional(),
    dosage: baseMedicine.dosage.optional(),
    quantity: baseMedicine.quantity,
    frequency: z.enum(FREQUENCIES).optional(),
    foodTiming: z.enum(FOOD_TIMINGS).optional(),
    startDate: dateString.optional(),
    endDate: dateString.optional(),
    notes: baseMedicine.notes,
    categoryId: baseMedicine.categoryId,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  })
  .superRefine(endAfterStart);

/** Query params for the paginated list endpoint. */
export const listMedicineQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(120).optional(),
  categoryId: z.string().min(1).optional(),
  frequency: z.enum(FREQUENCIES).optional(),
  sort: z.enum(['createdAt', 'name', 'startDate']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
});

/** Route param: /:id */
export const medicineIdParamSchema = z.object({
  id: z.string().min(1, 'Invalid medicine id'),
});
