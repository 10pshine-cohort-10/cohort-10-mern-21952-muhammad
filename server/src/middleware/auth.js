import jwt from 'jsonwebtoken';
import config from '../config.js';
import { unauthorized } from '../errors.js';

export function requireAuth(req, _res, next) {
  const token = req.cookies?.token;
  if (!token) return next(unauthorized());
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    req.user = { id: payload.sub };
    next();
  } catch {
    next(unauthorized('Session expired, please log in again'));
  }
}
