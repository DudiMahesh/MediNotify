import { v2 as cloudinary } from 'cloudinary';
import { config } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';

/**
 * Cloudinary integration (isolated behind this module so the rest of the app
 * never imports the SDK directly — easy to mock/replace).
 *
 * Uploads are optional: if credentials aren't configured, callers get a clear
 * 503-style error instead of a cryptic SDK failure.
 */
const isConfigured = Boolean(
  config.cloudinary.cloudName && config.cloudinary.apiKey && config.cloudinary.apiSecret
);

if (isConfigured) {
  cloudinary.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret,
    secure: true,
  });
}

export const isCloudinaryConfigured = () => isConfigured;

/**
 * Upload an in-memory file buffer to Cloudinary.
 * @param {Buffer} buffer
 * @param {object} [opts]
 * @param {string} [opts.folder]   Target folder (e.g. "medinotify/avatars").
 * @param {string} [opts.publicId] Optional fixed public_id.
 * @param {object[]} [opts.transformation]  Cloudinary transformation pipeline.
 *   Defaults to a 512px square limit (good for avatars); pass a larger limit for
 *   documents like prescription scans.
 * @returns {Promise<{ url: string, publicId: string }>}
 */
export async function uploadBuffer(
  buffer,
  { folder = 'medinotify', publicId, transformation = [{ width: 512, height: 512, crop: 'limit' }] } = {}
) {
  if (!isConfigured) {
    throw new AppError('File uploads are not configured on the server', 503);
  }

  // Convert the buffer to a data URI and let the SDK handle the upload.
  const dataUri = `data:application/octet-stream;base64,${buffer.toString('base64')}`;
  const result = await cloudinary.uploader.upload(dataUri, {
    folder,
    public_id: publicId,
    resource_type: 'image',
    overwrite: true,
    transformation,
  });

  return { url: result.secure_url, publicId: result.public_id };
}

/** Delete an asset by its public_id. Never throws (best-effort cleanup). */
export async function deleteByPublicId(publicId) {
  if (!isConfigured || !publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  } catch {
    /* best-effort: a failed delete must not break the request */
  }
}
