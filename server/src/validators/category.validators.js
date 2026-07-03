import { z } from 'zod';

/** Admin-managed medicine categories. */
export const createCategorySchema = z.object({
  name: z.string().trim().min(2, 'Name is too short').max(50),
  description: z.string().trim().max(255).optional().or(z.literal('')),
});

export const updateCategorySchema = createCategorySchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

/** Route param: /:id */
export const categoryIdParamSchema = z.object({
  id: z.string().min(1, 'Invalid category id'),
});
