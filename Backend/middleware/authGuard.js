import jwt from 'jsonwebtoken';
import { AppError } from '../utils/AppError.js';

export function authGuard(req, _res, next) {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    return next(new AppError('Authentication required. Missing Bearer token.', 401));
  }

  const token = match[1];
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return next(new AppError('Server authentication configuration error.', 500));
  }

  try {
    const decoded = jwt.verify(token, secret);
    if (!decoded?.id || !decoded?.role) {
      return next(new AppError('Invalid token payload.', 401));
    }

    req.user = {
      id: String(decoded.id),
      role: String(decoded.role),
    };
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError('Token has expired. Please log in again.', 401));
    }
    return next(new AppError('Invalid authentication token.', 401));
  }
}
