'use strict';

const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const butterflyResource = require('../resources/butterflies');
const userResource = require('../resources/users');
const ratingResource = require('../resources/ratings');

/**
 * Configures security middleware for the Express application.
 * Implements security best practices according to Express security guidelines
 * and OWASP recommendations.
 *
 * @param {import('express').Express} app - Express application instance
 */
function configureSecurity(app) {
  // Disable X-Powered-By header to reduce fingerprinting
  app.disable('x-powered-by');

  // Configure Helmet for HTTP security headers
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'https:']
        }
      },
      crossOriginEmbedderPolicy: false
    })
  );

  // Disable in test environment to avoid test failures
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: process.env.NODE_ENV === 'test' ? 10000 : 100, // Limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again later.',
    standardHeaders: true,
    legacyHeaders: false
  });

  // Stricter rate limiter for POST endpoints (prevent brute-force)
  // Disable in test environment to avoid test failures
  const postLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: process.env.NODE_ENV === 'test' ? 10000 : 20, // Limit each IP to 20 POST requests per windowMs
    message: 'Too many requests from this IP, please try again later.',
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: false
  });

  // Apply general rate limiting to all API routes
  app.use('/api/', apiLimiter);

  // Apply stricter rate limiting to POST endpoints
  app.use(`/api/v1/${ratingResource.RESOURCE_NAME}`, postLimiter);
  app.use(`/api/v1/${userResource.RESOURCE_NAME}`, postLimiter);
  app.use(`/api/v1/${butterflyResource.RESOURCE_NAME}`, postLimiter);
}

module.exports = configureSecurity;
