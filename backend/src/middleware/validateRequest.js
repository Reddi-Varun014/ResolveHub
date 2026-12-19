import { validationResult } from 'express-validator';

export function validateRequest(req, res, next) {
  const result = validationResult(req);

  if (result.isEmpty()) {
    return next();
  }

  const error = new Error('Request validation failed.');
  error.statusCode = 400;
  error.details = result.array().map(({ path, msg }) => ({ field: path, message: msg }));
  return next(error);
}
