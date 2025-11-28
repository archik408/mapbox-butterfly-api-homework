'use strict';

const { nanoid } = require('nanoid');
const { getDb } = require('../../services/db');
const { validateRating } = require('../../services/validators');
const butterflyModel = require('../butterflies');

/**
 * Creates or updates a rating for a user and butterfly.
 * Idempotent: if rating already exists with the same value, returns existing without modification.
 * Validates input data before creating/updating to ensure data integrity.
 *
 * @param {string} userId - User identifier
 * @param {string} butterflyId - Butterfly identifier
 * @param {number} rating - Rating value (0-5)
 * @returns {Promise<{rating: Object, wasCreated: boolean}>} Rating object and creation flag
 * @throws {Error} If validation fails
 */
async function createOrUpdateRating(userId, butterflyId, rating) {
  validateRating({ userId, butterflyId, rating });

  const db = getDb();
  const existingRating = await db.get('ratings').find({ userId, butterflyId }).value();

  if (existingRating) {
    if (existingRating.rating === rating) {
      return { rating: existingRating, wasCreated: false };
    }

    const ratingData = {
      userId,
      butterflyId,
      rating,
      updatedAt: new Date().toISOString()
    };

    await db.get('ratings').find({ id: existingRating.id }).assign(ratingData).write();

    return { rating: { ...existingRating, ...ratingData }, wasCreated: false };
  }

  const newRating = {
    id: nanoid(),
    userId,
    butterflyId,
    rating,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  await db.get('ratings').push(newRating).write();

  return { rating: newRating, wasCreated: true };
}

/**
 * Retrieves all ratings for a specific user, sorted by rating.
 *
 * @param {string} userId - User identifier
 * @param {string} sortOrder - Sort order: 'desc' (default) or 'asc'
 * @returns {Promise<Array>} Array of user ratings sorted by rating value
 */
async function getUserRatings(userId, sortOrder = 'desc') {
  const db = getDb();
  const ratings = await db.get('ratings').filter({ userId }).value();

  const sortedRatings = ratings.sort((a, b) => {
    return sortOrder === 'asc' ? a.rating - b.rating : b.rating - a.rating;
  });

  return sortedRatings;
}

/**
 * Retrieves all ratings.
 *
 * @returns {Promise<Array>} Array of all ratings
 */
async function getAllRatings() {
  const db = getDb();
  return db.get('ratings').value();
}

/**
 * Retrieves a rating by ID.
 *
 * @param {string} id - Rating identifier
 * @returns {Promise<Object|null>} Rating object or null if not found
 */
async function getRatingById(id) {
  const db = getDb();
  return db.get('ratings').find({ id }).value();
}

/**
 * Retrieves all ratings for a specific butterfly.
 *
 * @param {string} butterflyId - Butterfly identifier
 * @returns {Promise<Array>} Array of butterfly ratings
 */
async function getButterflyRatings(butterflyId) {
  const db = getDb();
  return db.get('ratings').filter({ butterflyId }).value();
}

/**
 * Retrieves all rated butterflies for a specific user, sorted by rating.
 * Returns butterflies with their ratings, excluding deleted butterflies.
 *
 * @param {string} userId - User identifier
 * @param {string} sortOrder - Sort order: 'desc' (default) or 'asc'
 * @returns {Promise<Array>} Array of rated butterflies with rating values, sorted by rating
 */
async function getRatedButterfliesByUserId(userId, sortOrder = 'desc') {
  const db = getDb();
  const ratings = await db.get('ratings').filter({ userId }).value();

  const sortedRatings = ratings.sort((a, b) => {
    return sortOrder === 'asc' ? a.rating - b.rating : b.rating - a.rating;
  });

  /**
   * JOIN operation: Users -> Ratings -> Butterflies
   *
   * This manual join is required because lowdb (JSON-based mock DB) doesn't support
   * native JOIN operations. In a production environment with a real database,
   * this would be handled more efficiently:
   *
   * - NoSQL/MongoDB: Using aggregation pipeline with $lookup
   *   @see {@link https://www.mongodb.com/docs/manual/core/views/join-collections-with-view/}
   *
   * - SQL/PostgreSQL: Using JOIN clause
   *   @see {@link https://www.postgresql.org/docs/current/tutorial-join.html}
   */
  const butterflyIds = sortedRatings.map((rating) => rating.butterflyId);
  const butterflies = await butterflyModel.getButterfliesByIds(butterflyIds);
  const butterflyMap = new Map(butterflies.map((butterfly) => [butterfly.id, butterfly]));

  // Join ratings with butterflies
  const ratedButterflies = sortedRatings
    .map((rating) => {
      const butterfly = butterflyMap.get(rating.butterflyId);

      if (!butterfly) {
        return null;
      }

      return {
        butterfly,
        rating: rating.rating
      };
    })
    .filter((item) => item !== null);

  return ratedButterflies;
}

module.exports = {
  createOrUpdateRating,
  getUserRatings,
  getAllRatings,
  getRatingById,
  getButterflyRatings,
  getRatedButterfliesByUserId
};
