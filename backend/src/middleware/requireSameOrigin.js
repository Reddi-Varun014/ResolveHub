import { getClientOrigin } from '../config/runtimeConfig.js';

export function requireSameOrigin(req, res, next) {
  try {
    const expectedOrigin = req.app.locals.clientOrigin || getClientOrigin();
    if (req.get('origin') !== expectedOrigin) {
      const error = new Error('Request origin is not allowed.');
      error.statusCode = 403;
      return next(error);
    }
  } catch {
    const error = new Error('The configured CLIENT_URL is invalid.');
    error.statusCode = 500;
    return next(error);
  }

  return next();
}
