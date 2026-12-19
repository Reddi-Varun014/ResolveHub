export function requireSameOrigin(req, res, next) {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  let expectedOrigin;

  try {
    expectedOrigin = new URL(clientUrl).origin;
  } catch {
    const error = new Error('The configured CLIENT_URL is invalid.');
    error.statusCode = 500;
    return next(error);
  }

  if (req.get('origin') !== expectedOrigin) {
    const error = new Error('Request origin is not allowed.');
    error.statusCode = 403;
    return next(error);
  }

  return next();
}
