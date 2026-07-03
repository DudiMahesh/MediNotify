import { AppError } from '../utils/AppError.js';
import { medicineRepository } from '../repositories/medicine.repository.js';
import { categoryRepository } from '../repositories/category.repository.js';
import { toPublicMedicine } from '../utils/sanitize.js';
import { recordAudit } from '../utils/audit.js';

/** Ensure a provided categoryId exists; returns the normalized value (or null). */
async function resolveCategoryId(categoryId) {
  if (!categoryId) return null; // undefined or '' → no category
  const category = await categoryRepository.findById(categoryId);
  if (!category) throw AppError.badRequest('Selected category does not exist');
  return categoryId;
}

/**
 * Medicine business logic. Every operation is scoped to the authenticated user;
 * a user can only ever see or mutate their own medicines.
 */
export const medicineService = {
  async list(userId, query) {
    const { page, limit, search, categoryId, frequency, sort, order } = query;
    const { items, total } = await medicineRepository.findManyByUser({
      userId,
      search,
      categoryId,
      frequency,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { [sort]: order },
    });

    return {
      medicines: items.map(toPublicMedicine),
      total,
    };
  },

  async getById(userId, id) {
    const medicine = await medicineRepository.findByIdForUser(id, userId);
    if (!medicine) throw AppError.notFound('Medicine not found');
    return toPublicMedicine(medicine);
  },

  async create(userId, input, req) {
    const categoryId = await resolveCategoryId(input.categoryId);

    const medicine = await medicineRepository.create({
      userId,
      categoryId,
      name: input.name,
      dosage: input.dosage,
      quantity: input.quantity ?? null,
      frequency: input.frequency,
      foodTiming: input.foodTiming,
      startDate: input.startDate,
      endDate: input.endDate ?? null,
      notes: input.notes || null,
    });

    await recordAudit({
      actorId: userId,
      action: 'MEDICINE_CREATED',
      entity: 'Medicine',
      entityId: medicine.id,
      metadata: { name: medicine.name },
      req,
    });
    return toPublicMedicine(medicine);
  },

  async update(userId, id, input, req) {
    const existing = await medicineRepository.findByIdForUser(id, userId);
    if (!existing) throw AppError.notFound('Medicine not found');

    const data = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.dosage !== undefined) data.dosage = input.dosage;
    if (input.quantity !== undefined) data.quantity = input.quantity;
    if (input.frequency !== undefined) data.frequency = input.frequency;
    if (input.foodTiming !== undefined) data.foodTiming = input.foodTiming;
    if (input.startDate !== undefined) data.startDate = input.startDate;
    if (input.endDate !== undefined) data.endDate = input.endDate;
    if (input.notes !== undefined) data.notes = input.notes || null;
    if (input.categoryId !== undefined) {
      data.categoryId = await resolveCategoryId(input.categoryId);
    }

    const updated = await medicineRepository.updateById(id, data);
    await recordAudit({
      actorId: userId,
      action: 'MEDICINE_UPDATED',
      entity: 'Medicine',
      entityId: id,
      metadata: { fields: Object.keys(data) },
      req,
    });
    return toPublicMedicine(updated);
  },

  async remove(userId, id, req) {
    const existing = await medicineRepository.findByIdForUser(id, userId);
    if (!existing) throw AppError.notFound('Medicine not found');

    await medicineRepository.softDeleteById(id);
    await recordAudit({
      actorId: userId,
      action: 'MEDICINE_DELETED',
      entity: 'Medicine',
      entityId: id,
      metadata: { name: existing.name },
      req,
    });
    return { message: 'Medicine deleted' };
  },
};
