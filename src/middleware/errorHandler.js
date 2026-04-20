/**
 * Centralized error handler middleware.
 */
function errorHandler(err, req, res, _next) {
  const status = err.status || 500;
  const message = err.message || 'Internal Server Error';

  console.error(`[ERROR] ${status}: ${message}`);

  res.status(status).json({
    error: true,
    code: err.code || 'INTERNAL_ERROR',
    message: status === 500 ? 'Something went wrong. Please try again.' : message,
  });
}

export default errorHandler;
