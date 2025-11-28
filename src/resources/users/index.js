'use strict';

const { validateUser } = require('../../services/validators');
const userModel = require('../../models/users');
const ratingModel = require('../../models/ratings');
const asyncHandler = require('../../middleware/asyncHandler');

const RESOURCE_NAME = 'users';

/**
 * Registers user-related routes with the Express application.
 *
 * @param {import('express').Express} app - Express application instance
 */
function registerUserRoutes(app) {
  /**
   * @swagger
   * /api/v1/users:
   *   get:
   *     summary: Get all users
   *     tags: [Users]
   *     responses:
   *       200:
   *         description: List of all users
   *         content:
   *           application/json:
   *             schema:
   *               type: array
   *               items:
   *                 $ref: '#/components/schemas/User'
   */
  app.get(
    `/api/v1/${RESOURCE_NAME}`,
    asyncHandler(async (req, res) => {
      const users = await userModel.getAllUsers();
      res.json(users);
    })
  );

  /**
   * @swagger
   * /api/v1/users/{userId}/ratings:
   *   get:
   *     summary: Get all ratings for a user, sorted by rating
   *     tags: [Users]
   *     parameters:
   *       - in: path
   *         name: userId
   *         required: true
   *         schema:
   *           type: string
   *         description: User identifier
   *       - in: query
   *         name: sort
   *         schema:
   *           type: string
   *           enum: [asc, desc]
   *           default: desc
   *         description: Sort order by rating (ascending or descending)
   *     responses:
   *       200:
   *         description: List of user ratings sorted by rating
   *         content:
   *           application/json:
   *             schema:
   *               type: array
   *               items:
   *                 $ref: '#/components/schemas/Rating'
   *       404:
   *         description: User not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  app.get(
    `/api/v1/${RESOURCE_NAME}/:userId/ratings`,
    asyncHandler(async (req, res) => {
      const { userId } = req.params;
      const sortOrder = req.query.sort === 'asc' ? 'asc' : 'desc';

      const user = await userModel.getUserById(userId);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      const ratings = await ratingModel.getUserRatings(userId, sortOrder);
      res.json(ratings);
    })
  );

  /**
   * @swagger
   * /api/v1/users/{userId}/butterflies:
   *   get:
   *     summary: Get all rated butterflies for a user, sorted by rating
   *     tags: [Users]
   *     parameters:
   *       - in: path
   *         name: userId
   *         required: true
   *         schema:
   *           type: string
   *         description: User identifier
   *       - in: query
   *         name: sort
   *         schema:
   *           type: string
   *           enum: [asc, desc]
   *           default: desc
   *         description: Sort order by rating (ascending or descending)
   *     responses:
   *       200:
   *         description: List of user's rated butterflies sorted by rating
   *         content:
   *           application/json:
   *             schema:
   *               type: array
   *               items:
   *                 $ref: '#/components/schemas/RatedButterfly'
   *       404:
   *         description: User not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  app.get(
    `/api/v1/${RESOURCE_NAME}/:userId/butterflies`,
    asyncHandler(async (req, res) => {
      const { userId } = req.params;
      const sortOrder = req.query.sort === 'asc' ? 'asc' : 'desc';

      const user = await userModel.getUserById(userId);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      const ratedButterflies = await ratingModel.getRatedButterfliesByUserId(userId, sortOrder);
      res.json(ratedButterflies);
    })
  );

  /**
   * @swagger
   * /api/v1/users/{id}:
   *   get:
   *     summary: Get a user by ID
   *     tags: [Users]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: User identifier
   *     responses:
   *       200:
   *         description: User found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/User'
   *       404:
   *         description: User not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  app.get(
    `/api/v1/${RESOURCE_NAME}/:id`,
    asyncHandler(async (req, res) => {
      const user = await userModel.getUserById(req.params.id);

      if (!user) {
        return res.status(404).json({ error: 'Not found' });
      }

      res.json(user);
    })
  );

  /**
   * @swagger
   * /api/v1/users:
   *   post:
   *     summary: Create a new user
   *     tags: [Users]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/UserInput'
   *     responses:
   *       200:
   *         description: User created successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/User'
   *       400:
   *         description: Invalid request body
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  app.post(
    `/api/v1/${RESOURCE_NAME}`,
    asyncHandler(async (req, res) => {
      try {
        validateUser(req.body);
      } catch (error) {
        return res.status(400).json({ error: 'Invalid request body' });
      }

      const newUser = await userModel.createUser(req.body);
      res.json(newUser);
    })
  );
}

module.exports = registerUserRoutes;
module.exports.RESOURCE_NAME = RESOURCE_NAME;
