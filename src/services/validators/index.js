'use strict';

const validateUser = require('./user');
const validateButterfly = require('./butterfly');
const validateRating = require('./rating');

module.exports = {
  validateUser,
  validateButterfly,
  validateRating
};
