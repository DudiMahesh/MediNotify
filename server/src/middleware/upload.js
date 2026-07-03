import multer from 'multer';
import { AppError } from '../utils/AppError.js';
import { HTTP_STATUS } from '../constants/httpStatus.js';

/**
 * Multer configured for IN-MEMORY storage: files arrive as Buffers we stream
 * straight to Cloudinary, so nothing is ever written to local disk.
 *
 * Guards: image MIME types only, 5 MB max.
 */
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  if (ALLOWED_MIME.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(AppError.badRequest('Only JPEG, PNG, WEBP or GIF images are allowed'));
  }
};

const multerInstance = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_BYTES, files: 1 },
});

/**
 * Single-file upload middleware factory with friendly error mapping.
 * Usage: router.post('/avatar', uploadSingle('image'), controller.uploadAvatar)
 */
export const uploadSingle = (field) => (req, res, next) => {
  multerInstance.single(field)(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(AppError.badRequest('Image must be 5 MB or smaller'));
      }
      return next(err instanceof AppError ? err : AppError.badRequest(err.message));
    }
    if (!req.file) {
      return next(new AppError('No image file provided', HTTP_STATUS.BAD_REQUEST));
    }
    next();
  });
};

/**
 * Like `uploadSingle` but the file is OPTIONAL — `req.file` may be undefined.
 * Used for updates where the image is only replaced when a new one is sent.
 */
export const uploadSingleOptional = (field) => (req, res, next) => {
  multerInstance.single(field)(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(AppError.badRequest('Image must be 5 MB or smaller'));
      }
      return next(err instanceof AppError ? err : AppError.badRequest(err.message));
    }
    next();
  });
};
