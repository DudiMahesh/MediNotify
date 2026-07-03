import { AppError } from '../utils/AppError.js';
import { prescriptionRepository } from '../repositories/prescription.repository.js';
import { toPublicPrescription } from '../utils/sanitize.js';
import { recordAudit } from '../utils/audit.js';
import { uploadBuffer, deleteByPublicId } from '../integrations/storage/cloudinary.js';

// Prescriptions are scanned documents — keep them readable, not avatar-sized.
const PRESCRIPTION_TRANSFORM = [{ width: 1600, height: 1600, crop: 'limit', quality: 'auto' }];
const FOLDER = 'medinotify/prescriptions';

/**
 * Prescription business logic. A prescription is an uploaded image (Cloudinary)
 * plus optional title/notes, owned by a user and optionally linked from
 * medicines (Medicine.prescriptionId). Image required on create.
 */
export const prescriptionService = {
  async list(userId, query) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;

    const { items, total } = await prescriptionRepository.findManyByUser({
      userId,
      search: query.search,
      skip: (page - 1) * limit,
      take: limit,
    });

    return { prescriptions: items.map(toPublicPrescription), total, page, limit };
  },

  async getById(userId, id) {
    const prescription = await prescriptionRepository.findByIdForUser(id, userId);
    if (!prescription) throw AppError.notFound('Prescription not found');
    return toPublicPrescription(prescription);
  },

  /** Create a prescription from an uploaded image buffer + optional metadata. */
  async create(userId, { title, notes }, fileBuffer, req) {
    const { url, publicId } = await uploadBuffer(fileBuffer, {
      folder: FOLDER,
      transformation: PRESCRIPTION_TRANSFORM,
    });

    const prescription = await prescriptionRepository.create({
      userId,
      title: title ?? null,
      notes: notes ?? null,
      imageUrl: url,
      imagePublicId: publicId,
    });

    await recordAudit({
      actorId: userId,
      action: 'PRESCRIPTION_CREATED',
      entity: 'Prescription',
      entityId: prescription.id,
      req,
    });
    return toPublicPrescription(prescription);
  },

  /** Update title/notes, and optionally replace the image. */
  async update(userId, id, { title, notes }, fileBuffer, req) {
    const existing = await prescriptionRepository.findByIdForUser(id, userId);
    if (!existing) throw AppError.notFound('Prescription not found');

    const data = {};
    if (title !== undefined) data.title = title === '' ? null : title;
    if (notes !== undefined) data.notes = notes === '' ? null : notes;

    // Optional image replacement — upload new, then clean up the old asset.
    if (fileBuffer) {
      const { url, publicId } = await uploadBuffer(fileBuffer, {
        folder: FOLDER,
        transformation: PRESCRIPTION_TRANSFORM,
      });
      data.imageUrl = url;
      data.imagePublicId = publicId;
      if (existing.imagePublicId) await deleteByPublicId(existing.imagePublicId);
    }

    const updated = await prescriptionRepository.updateById(id, data);
    await recordAudit({
      actorId: userId,
      action: 'PRESCRIPTION_UPDATED',
      entity: 'Prescription',
      entityId: id,
      metadata: { fields: Object.keys(data) },
      req,
    });
    return toPublicPrescription(updated);
  },

  /** Soft-delete the prescription and best-effort remove its Cloudinary image. */
  async remove(userId, id, req) {
    const existing = await prescriptionRepository.findByIdForUser(id, userId);
    if (!existing) throw AppError.notFound('Prescription not found');

    await prescriptionRepository.softDeleteById(id);
    if (existing.imagePublicId) await deleteByPublicId(existing.imagePublicId);

    await recordAudit({
      actorId: userId,
      action: 'PRESCRIPTION_DELETED',
      entity: 'Prescription',
      entityId: id,
      req,
    });
    return { message: 'Prescription deleted' };
  },
};
