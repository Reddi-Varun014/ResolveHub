import jwt from 'jsonwebtoken';
import User from '../models/user.js';
import { AUTH_COOKIE_NAME } from '../utils/authCookie.js';

export async function authenticate(req, res, next) {
  const token = req.cookies?.[AUTH_COOKIE_NAME];

  if (!token) {
    const error = new Error('Authentication is required.');
    error.statusCode = 401;
    return next(error);
  }

  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET is not configured.');
    }

    const payload = jwt.verify(token, secret);
    if (typeof payload !== 'object' || typeof payload.sub !== 'string') {
      const error = new Error('Invalid authentication token.');
      error.statusCode = 401;
      return next(error);
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      const error = new Error('Invalid authentication token.');
      error.statusCode = 401;
      return next(error);
    }

    req.user = user;
    return next();
  } catch (error) {
    if (error.statusCode === 401) {
      return next(error);
    }

    if (error.name === 'TokenExpiredError') {
      const expiredError = new Error('Authentication token has expired.');
      expiredError.statusCode = 401;
      return next(expiredError);
    }

    if (error.name === 'JsonWebTokenError' || error.name === 'NotBeforeError') {
      const invalidError = new Error('Invalid authentication token.');
      invalidError.statusCode = 401;
      return next(invalidError);
    }

    return next(error);
  }
}
