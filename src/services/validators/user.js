'use strict';

const v = require('@mapbox/fusspot');

const validateUser = v.assert(
  v.strictShape({
    username: v.required(v.string)
  })
);

module.exports = validateUser;
