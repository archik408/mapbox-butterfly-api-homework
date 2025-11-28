'use strict';

const { nanoid } = require('nanoid');
const { getDb } = require('../../services/db');
const { validateUser } = require('../../services/validators');

/**
 * Retrieves a user by ID.
 *
 * @param {string} id - User identifier
 * @returns {Promise<Object|null>} User object or null if not found
 */
async function getUserById(id) {
  const db = getDb();
  return db.get('users').find({ id }).value();
}

/**
 * Retrieves all users.
 *
 * @returns {Promise<Array>} Array of all users
 */
async function getAllUsers() {
  const db = getDb();
  return db.get('users').value();
}

/**
 * Creates a new user.
 * Validates input data before creating to ensure data integrity.
 *
 * @param {Object} userData - User data (username required)
 * @returns {Promise<Object>} Created user object with generated ID
 * @throws {Error} If validation fails
 */
async function createUser(userData) {
  validateUser(userData);

  const db = getDb();
  const newUser = {
    id: nanoid(),
    ...userData
  };

  await db.get('users').push(newUser).write();

  return newUser;
}

module.exports = {
  getUserById,
  getAllUsers,
  createUser
};
