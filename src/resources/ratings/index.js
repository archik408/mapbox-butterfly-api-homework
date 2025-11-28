'use strict';

const { validateRating } = require('../../services/validators');
const ratingModel = require('../../models/ratings');
const userModel = require('../../models/users');
const butterflyModel = require('../../models/butterflies');
const asyncHandler = require('../../middleware/asyncHandler');

const RESOURCE_NAME = 'ratings';

/**
 * Registers rating-related routes with the Express application.
 *
 * @param {import('express').Express} app - Express application instance
 */
function registerRatingRoutes(app) {
  /**
   * @swagger
   * /api/v1/ratings:
   *   post:
   *     summary: Create or update a rating for a butterfly (idempotent)
   *     tags: [Ratings]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/RatingInput'
   *     responses:
   *       201:
   *         description: Rating created successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Rating'
   *       200:
   *         description: Rating updated successfully or already exists with same value
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Rating'
   *       400:
   *         description: Invalid request body
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       404:
   *         description: User or butterfly not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  app.post(
    `/api/v1/${RESOURCE_NAME}`,
    asyncHandler(async (req, res) => {
      try {
        validateRating(req.body);
      } catch (error) {
        return res.status(400).json({ error: 'Invalid request body' });
      }

      const { userId, butterflyId, rating } = req.body;

      const user = await userModel.getUserById(userId);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      const butterfly = await butterflyModel.getButterflyById(butterflyId);
      if (!butterfly) {
        return res.status(404).json({ error: 'Butterfly not found' });
      }

      const { rating: resultRating, wasCreated } = await ratingModel.createOrUpdateRating(
        userId,
        butterflyId,
        rating
      );

      if (wasCreated) {
        return res.status(201).json(resultRating);
      }

      return res.status(200).json(resultRating);
    })
  );

  /**
   * @swagger
   * /api/v1/ratings:
   *   get:
   *     summary: Get all ratings
   *     tags: [Ratings]
   *     responses:
   *       200:
   *         description: List of all ratings
   *         content:
   *           application/json:
   *             schema:
   *               type: array
   *               items:
   *                 $ref: '#/components/schemas/Rating'
   */
  app.get(
    `/api/v1/${RESOURCE_NAME}`,
    asyncHandler(async (req, res) => {
      const ratings = await ratingModel.getAllRatings();
      res.json(ratings);
    })
  );

  /**
   * @swagger
   * /api/v1/ratings/{id}:
   *   get:
   *     summary: Get a rating by ID
   *     tags: [Ratings]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: Rating identifier
   *     responses:
   *       200:
   *         description: Rating found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Rating'
   *       404:
   *         description: Rating not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  app.get(
    `/api/v1/${RESOURCE_NAME}/:id`,
    asyncHandler(async (req, res) => {
      const rating = await ratingModel.getRatingById(req.params.id);

      if (!rating) {
        return res.status(404).json({ error: 'Not found' });
      }

      res.json(rating);
    })
  );
}

module.exports = registerRatingRoutes;
module.exports.RESOURCE_NAME = RESOURCE_NAME;
