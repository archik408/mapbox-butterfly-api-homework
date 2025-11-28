'use strict';

const { nanoid } = require('nanoid');
const { getDb } = require('../../services/db');
const { validateButterfly } = require('../../services/validators');

/**
 * Retrieves a butterfly by ID.
 *
 * @param {string} id - Butterfly identifier
 * @returns {Promise<Object|null>} Butterfly object or null if not found
 */
async function getButterflyById(id) {
  const db = getDb();
  return db.get('butterflies').find({ id }).value();
}

/**
 * Retrieves all butterflies.
 *
 * @returns {Promise<Array>} Array of all butterflies
 */
async function getAllButterflies() {
  const db = getDb();
  return db.get('butterflies').value();
}

/**
 * Retrieves multiple butterflies by their IDs (batch loading).
 *
 * @param {Array<string>} ids - Array of butterfly identifiers
 * @returns {Promise<Array>} Array of butterfly objects
 */
async function getButterfliesByIds(ids) {
  const db = getDb();
  const allButterflies = await db.get('butterflies').value();
  const idSet = new Set(ids);
  return allButterflies.filter((butterfly) => idSet.has(butterfly.id));
}

/**
 * Creates a new butterfly.
 * Validates input data before creating to ensure data integrity.
 *
 * @param {Object} butterflyData - Butterfly data (commonName, species, article required)
 * @returns {Promise<Object>} Created butterfly object with generated ID
 * @throws {Error} If validation fails
 */
async function createButterfly(butterflyData) {
  validateButterfly(butterflyData);

  const db = getDb();
  const newButterfly = {
    id: nanoid(),
    ...butterflyData
  };

  await db.get('butterflies').push(newButterfly).write();

  return newButterfly;
}

module.exports = {
  getButterflyById,
  getAllButterflies,
  createButterfly,
  getButterfliesByIds
};
