import { z } from 'zod';

// Metadata fields arrive as multipart text, so everything is a string here.
const title = z.string().trim().max(120, 'Title must be 120 characters or fewer');
const notes = z.string().trim().max(2000, 'Notes must be 2000 characters or fewer');

/** Create: title/notes optional; the image file is validated by multer. */
export const createPrescriptionSchema = z.object({
  title: title.optional(),
  notes: notes.optional(),
});

/** Update: any subset of title/notes; image replacement is optional. */
export const updatePrescriptionSchema = z.object({
  title: title.optional(),
  notes: notes.optional(),
});

export const prescriptionIdParamSchema = z.object({
  id: z.string().min(1, 'Invalid prescription id'),
});

export const listPrescriptionQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
  search: z.string().trim().min(1).optional(),
});
