import { AppError } from '../utils/AppError.js';
import { categoryRepository } from '../repositories/category.repository.js';
import { toPublicCategory } from '../utils/sanitize.js';
import { recordAudit } from '../utils/audit.js';

/**
 * Medicine-category business logic. Reads are open to any authenticated user;
 * mutations are admin-only (enforced by route-level RBAC) and audited.
 */
export const categoryService = {
  async list() {
    const categories = await categoryRepository.findAll();
    return categories.map(toPublicCategory);
  },

  async getById(id) {
    const category = await categoryRepository.findById(id);
    if (!category) throw AppError.notFound('Category not found');
    return toPublicCategory(category);
  },

  async create(input, req) {
    const name = input.name;
    const existing = await categoryRepository.findByName(name);
    if (existing) throw AppError.conflict('A category with this name already exists');

    const category = await categoryRepository.create({
      name,
      description: input.description || null,
    });

    await recordAudit({
      actorId: req.user.id,
      action: 'CATEGORY_CREATED',
      entity: 'MedicineCategory',
      entityId: category.id,
      metadata: { name },
      req,
    });
    return toPublicCategory(category);
  },

  async update(id, input, req) {
    const category = await categoryRepository.findById(id);
    if (!category) throw AppError.notFound('Category not found');

    // Guard against renaming onto another category's name.
    if (input.name && input.name !== category.name) {
      const clash = await categoryRepository.findByName(input.name);
      if (clash) throw AppError.conflict('A category with this name already exists');
    }

    const data = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.description !== undefined) data.description = input.description || null;

    const updated = await categoryRepository.updateById(id, data);
    await recordAudit({
      actorId: req.user.id,
      action: 'CATEGORY_UPDATED',
      entity: 'MedicineCategory',
      entityId: id,
      metadata: { fields: Object.keys(data) },
      req,
    });
    return toPublicCategory(updated);
  },

  async remove(id, req) {
    const category = await categoryRepository.findById(id);
    if (!category) throw AppError.notFound('Category not found');

    await categoryRepository.deleteById(id);
    await recordAudit({
      actorId: req.user.id,
      action: 'CATEGORY_DELETED',
      entity: 'MedicineCategory',
      entityId: id,
      metadata: { name: category.name },
      req,
    });
    return { message: 'Category deleted' };
  },
};
