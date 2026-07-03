import { AppError } from '../utils/AppError.js';
import { userRepository } from '../repositories/user.repository.js';
import { hashPassword, comparePassword } from '../utils/password.js';
import { toPublicUser } from '../utils/sanitize.js';
import { recordAudit } from '../utils/audit.js';
import { uploadBuffer, deleteByPublicId } from '../integrations/storage/cloudinary.js';

/**
 * User profile business logic. Operates on the authenticated user's own
 * account (admin-side user management lives in a separate module, Step 14).
 */
export const userService = {
  async getProfile(userId) {
    const user = await userRepository.findById(userId);
    if (!user) throw AppError.notFound('User not found');
    return toPublicUser(user);
  },

  async updateProfile(userId, input, req) {
    // Normalize empty phone string to null (explicit clear).
    const data = {};
    if (input.fullName !== undefined) data.fullName = input.fullName;
    if (input.phone !== undefined) data.phone = input.phone === '' ? null : input.phone;

    const user = await userRepository.updateById(userId, data);
    await recordAudit({
      actorId: userId,
      action: 'PROFILE_UPDATED',
      entity: 'User',
      entityId: userId,
      metadata: { fields: Object.keys(data) },
      req,
    });
    return toPublicUser(user);
  },

  async changePassword(userId, { currentPassword, newPassword }, req) {
    const user = await userRepository.findById(userId);
    if (!user) throw AppError.notFound('User not found');

    const ok = await comparePassword(currentPassword, user.passwordHash);
    if (!ok) throw AppError.unauthorized('Current password is incorrect');

    const passwordHash = await hashPassword(newPassword);
    await userRepository.updateById(userId, { passwordHash });

    await recordAudit({
      actorId: userId,
      action: 'PASSWORD_CHANGED',
      entity: 'User',
      entityId: userId,
      req,
    });
    return { message: 'Password changed successfully' };
  },

  /** Upload/replace the profile image; deletes the previous Cloudinary asset. */
  async updateAvatar(userId, fileBuffer, req) {
    const user = await userRepository.findById(userId);
    if (!user) throw AppError.notFound('User not found');

    const { url, publicId } = await uploadBuffer(fileBuffer, {
      folder: 'medinotify/avatars',
    });

    // Best-effort cleanup of the old image after the new one is stored.
    if (user.profileImagePublicId) {
      await deleteByPublicId(user.profileImagePublicId);
    }

    const updated = await userRepository.updateById(userId, {
      profileImageUrl: url,
      profileImagePublicId: publicId,
    });

    await recordAudit({
      actorId: userId,
      action: 'AVATAR_UPDATED',
      entity: 'User',
      entityId: userId,
      req,
    });
    return toPublicUser(updated);
  },

  async removeAvatar(userId, req) {
    const user = await userRepository.findById(userId);
    if (!user) throw AppError.notFound('User not found');

    if (user.profileImagePublicId) {
      await deleteByPublicId(user.profileImagePublicId);
    }
    const updated = await userRepository.updateById(userId, {
      profileImageUrl: null,
      profileImagePublicId: null,
    });

    await recordAudit({
      actorId: userId,
      action: 'AVATAR_REMOVED',
      entity: 'User',
      entityId: userId,
      req,
    });
    return toPublicUser(updated);
  },

  /** Soft-delete the user's own account. */
  async deleteAccount(userId, req) {
    await userRepository.softDeleteById(userId);
    await recordAudit({
      actorId: userId,
      action: 'ACCOUNT_DELETED',
      entity: 'User',
      entityId: userId,
      req,
    });
    return { message: 'Your account has been deleted' };
  },
};
