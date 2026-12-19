export function errorHandler(error, req, res, next) {
  const statusCode = error.statusCode || error.status || 500;

  if (res.headersSent) {
    return next(error);
  }

  if (statusCode >= 500) {
    console.error(error);
  }

  return res.status(statusCode).json({
    status: 'error',
    message: statusCode >= 500 ? 'Internal server error' : error.message,
  });
}
