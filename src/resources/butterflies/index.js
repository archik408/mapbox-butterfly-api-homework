'use strict';

const { validateButterfly } = require('../../services/validators');
const butterflyModel = require('../../models/butterflies');
const ratingModel = require('../../models/ratings');
const asyncHandler = require('../../middleware/asyncHandler');

const RESOURCE_NAME = 'butterflies';

/**
 * Registers butterfly-related routes with the Express application.
 *
 * @param {import('express').Express} app - Express application instance
 */
function registerButterflyRoutes(app) {
  /**
   * @swagger
   * /api/v1/butterflies:
   *   get:
   *     summary: Get all butterflies
   *     tags: [Butterflies]
   *     responses:
   *       200:
   *         description: List of all butterflies
   *         content:
   *           application/json:
   *             schema:
   *               type: array
   *               items:
   *                 $ref: '#/components/schemas/Butterfly'
   */
  app.get(
    `/api/v1/${RESOURCE_NAME}`,
    asyncHandler(async (req, res) => {
      const butterflies = await butterflyModel.getAllButterflies();
      res.json(butterflies);
    })
  );

  /**
   * @swagger
   * /api/v1/butterflies/{butterflyId}/ratings:
   *   get:
   *     summary: Get all ratings for a butterfly
   *     tags: [Butterflies]
   *     parameters:
   *       - in: path
   *         name: butterflyId
   *         required: true
   *         schema:
   *           type: string
   *         description: Butterfly identifier
   *     responses:
   *       200:
   *         description: List of all ratings for the butterfly
   *         content:
   *           application/json:
   *             schema:
   *               type: array
   *               items:
   *                 $ref: '#/components/schemas/Rating'
   *       404:
   *         description: Butterfly not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  app.get(
    `/api/v1/${RESOURCE_NAME}/:butterflyId/ratings`,
    asyncHandler(async (req, res) => {
      const { butterflyId } = req.params;

      const butterfly = await butterflyModel.getButterflyById(butterflyId);
      if (!butterfly) {
        return res.status(404).json({ error: 'Butterfly not found' });
      }

      const ratings = await ratingModel.getButterflyRatings(butterflyId);
      res.json(ratings);
    })
  );

  /**
   * @swagger
   * /api/v1/butterflies/{id}:
   *   get:
   *     summary: Get a butterfly by ID
   *     tags: [Butterflies]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: Butterfly identifier
   *     responses:
   *       200:
   *         description: Butterfly found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Butterfly'
   *       404:
   *         description: Butterfly not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  app.get(
    `/api/v1/${RESOURCE_NAME}/:id`,
    asyncHandler(async (req, res) => {
      const butterfly = await butterflyModel.getButterflyById(req.params.id);

      if (!butterfly) {
        return res.status(404).json({ error: 'Not found' });
      }

      res.json(butterfly);
    })
  );

  /**
   * @swagger
   * /api/v1/butterflies:
   *   post:
   *     summary: Create a new butterfly
   *     tags: [Butterflies]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/ButterflyInput'
   *     responses:
   *       200:
   *         description: Butterfly created successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Butterfly'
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
        validateButterfly(req.body);
      } catch (error) {
        return res.status(400).json({ error: 'Invalid request body' });
      }

      const newButterfly = await butterflyModel.createButterfly(req.body);
      res.json(newButterfly);
    })
  );
}

module.exports = registerButterflyRoutes;
module.exports.RESOURCE_NAME = RESOURCE_NAME;
