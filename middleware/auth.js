import jwt from 'jsonwebtoken';

import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

export function requireAdmin(req, _res, next) {
  try {
    const token = req.cookies?.[env.jwtCookieName];
    if (!token) throw new HttpError(401, 'Authentication required');

    const payload = jwt.verify(token, env.jwtSecret);
    if (typeof payload === 'string' || payload.role !== 'admin' || !payload.sub) {
      throw new HttpError(401, 'Invalid authentication token');
    }
    req.admin = { id: String(payload.sub), email: payload.email };
    next();
  } catch (error) {
    if (error instanceof HttpError) return next(error);
    return next(new HttpError(401, 'Invalid or expired authentication token'));
  }
}

export function authCookieOptions() {
  const isProduction = env.nodeEnv === 'production';

  return {
    httpOnly: true,
    secure: isProduction ? true : env.cookieSecure,
    sameSite: isProduction ? 'none' : 'strict',
    path: '/',
  };
}
