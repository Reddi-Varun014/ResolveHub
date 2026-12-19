export function errorHandler(error, req, res, next) {
  const statusCode = error.statusCode || error.status || 500;

  if (res.headersSent) {
    return next(error);
  }

  if (statusCode >= 500) {
    console.error(error);
  }

  const response = {
    status: 'error',
    message: statusCode >= 500 ? 'Internal server error' : error.message,
  };

  if (error.details) {
    response.details = error.details;
  }

  return res.status(statusCode).json(response);
}
