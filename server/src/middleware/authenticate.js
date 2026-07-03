import { verifyAccessToken } from '../utils/jwt.js';
import { AppError } from '../utils/AppError.js';
import { userRepository } from '../repositories/user.repository.js';

/**
 * Authentication middleware.
 *
 * Expects `Authorization: Bearer <accessToken>`. Verifies the token, confirms
 * the user still exists and is active, then attaches a minimal identity to
 * `req.user` ({ id, email, role }) for downstream handlers and RBAC.
 */
export const authenticate = async (req, _res, next) => {
  try {
    const header = req.headers.authorization ?? '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw AppError.unauthorized('Missing or malformed Authorization header');
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      throw AppError.unauthorized('Invalid or expired access token');
    }

    // Re-check the user on every request so blocked/deleted accounts lose
    // access immediately, even with an otherwise valid token.
    const user = await userRepository.findById(payload.sub);
    if (!user) throw AppError.unauthorized('User no longer exists');
    if (user.status === 'BLOCKED') throw AppError.forbidden('Your account has been blocked');

    req.user = { id: user.id, email: user.email, role: user.role.name };
    next();
  } catch (err) {
    next(err);
  }
};
