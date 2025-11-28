'use strict';

/**
 * Wraps async route handlers to automatically catch errors and pass them to error handling middleware.
 * Eliminates the need for try-catch blocks in every route handler.
 *
 * @param {Function} fn - Async route handler function
 * @returns {Function} Wrapped route handler that catches errors
 *
 * @example
 * // Instead of:
 * app.get('/users', async (req, res, next) => {
 *   try {
 *     const users = await userModel.getAllUsers();
 *     res.json(users);
 *   } catch (error) {
 *     next(error);
 *   }
 * });
 *
 * // You can write:
 * app.get('/users', asyncHandler(async (req, res) => {
 *   const users = await userModel.getAllUsers();
 *   res.json(users);
 * }));
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
