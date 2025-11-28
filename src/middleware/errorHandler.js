'use strict';

/**
 * Production-safe error handling middleware.
 * Prevents information leakage by hiding stack traces in production.
 *
 * @param {Error} err - Error object
 * @param {import('express').Request} req - Express request object
 * @param {import('express').Response} res - Express response object
 * @param {import('express').NextFunction} next - Express next function
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const isDevelopment = process.env.NODE_ENV !== 'production';

  console.error('Error occurred:', {
    message: err.message,
    stack: isDevelopment ? err.stack : undefined,
    path: req.path,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  // Don't leak error details in production
  if (!isDevelopment) {
    return res.status(500).json({
      error: 'Internal server error'
    });
  }

  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    ...(isDevelopment && { stack: err.stack })
  });
}

module.exports = errorHandler;
