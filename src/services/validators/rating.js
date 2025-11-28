'use strict';

const v = require('@mapbox/fusspot');

const validateRating = v.assert(
  v.strictShape({
    userId: v.required(v.string),
    butterflyId: v.required(v.string),
    rating: v.required(v.range([0, 5]))
  })
);

module.exports = validateRating;
