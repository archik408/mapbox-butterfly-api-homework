'use strict';

const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Butterfly API',
      version: '1.0.0',
      description: 'API for butterfly enthusiasts to manage butterflies and users'
    },
    servers: [
      {
        url: 'http://localhost:8000',
        description: 'Development server'
      }
    ],
    components: {
      schemas: {
        Butterfly: {
          type: 'object',
          required: ['id', 'commonName', 'species', 'article'],
          properties: {
            id: {
              type: 'string',
              description: 'Unique butterfly identifier'
            },
            commonName: {
              type: 'string',
              description: 'Common name of the butterfly'
            },
            species: {
              type: 'string',
              description: 'Scientific species name'
            },
            article: {
              type: 'string',
              format: 'uri',
              description: 'URL to Wikipedia article about the butterfly'
            }
          }
        },
        ButterflyInput: {
          type: 'object',
          required: ['commonName', 'species', 'article'],
          properties: {
            commonName: {
              type: 'string',
              description: 'Common name of the butterfly'
            },
            species: {
              type: 'string',
              description: 'Scientific species name'
            },
            article: {
              type: 'string',
              format: 'uri',
              description: 'URL to Wikipedia article about the butterfly'
            }
          }
        },
        User: {
          type: 'object',
          required: ['id', 'username'],
          properties: {
            id: {
              type: 'string',
              description: 'Unique user identifier'
            },
            username: {
              type: 'string',
              description: 'User username'
            }
          }
        },
        UserInput: {
          type: 'object',
          required: ['username'],
          properties: {
            username: {
              type: 'string',
              description: 'User username'
            }
          }
        },
        Rating: {
          type: 'object',
          required: ['id', 'userId', 'butterflyId', 'rating'],
          properties: {
            id: {
              type: 'string',
              description: 'Unique rating identifier'
            },
            userId: {
              type: 'string',
              description: 'User identifier'
            },
            butterflyId: {
              type: 'string',
              description: 'Butterfly identifier'
            },
            rating: {
              type: 'integer',
              minimum: 0,
              maximum: 5,
              description: 'Rating value from 0 to 5'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Rating creation timestamp'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Rating last update timestamp'
            }
          }
        },
        RatingInput: {
          type: 'object',
          required: ['userId', 'butterflyId', 'rating'],
          properties: {
            userId: {
              type: 'string',
              description: 'User identifier'
            },
            butterflyId: {
              type: 'string',
              description: 'Butterfly identifier'
            },
            rating: {
              type: 'integer',
              minimum: 0,
              maximum: 5,
              description: 'Rating value from 0 to 5'
            }
          }
        },
        RatedButterfly: {
          type: 'object',
          required: ['butterfly', 'rating'],
          properties: {
            butterfly: {
              $ref: '#/components/schemas/Butterfly'
            },
            rating: {
              type: 'integer',
              minimum: 0,
              maximum: 5,
              description: 'Rating value from 0 to 5'
            }
          }
        },
        Error: {
          type: 'object',
          properties: {
            error: {
              type: 'string',
              description: 'Error message'
            }
          }
        }
      }
    },
    tags: [
      {
        name: 'Butterflies',
        description: 'Butterfly management endpoints'
      },
      {
        name: 'Users',
        description: 'User management endpoints'
      },
      {
        name: 'Ratings',
        description: 'Butterfly rating endpoints'
      }
    ]
  },
  apis: ['./src/resources/**/*.js']
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
