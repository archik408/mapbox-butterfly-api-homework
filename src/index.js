'use strict';

const express = require('express');
const swaggerUi = require('swagger-ui-express');

const constants = require('./constants');
const { initDb } = require('./services/db');
const swaggerSpec = require('./config/swagger');
const configureSecurity = require('./middleware/security');
const errorHandler = require('./middleware/errorHandler');
const registerButterflyRoutes = require('./resources/butterflies');
const registerUserRoutes = require('./resources/users');
const registerRatingRoutes = require('./resources/ratings');

async function createApp(dbPath) {
  try {
    await initDb(dbPath);
  } catch (error) {
    throw new Error(`Failed to initialize database: ${error.message}`);
  }

  const app = express();
  configureSecurity(app);

  // Body parsing with size limits to prevent DoS attacks
  app.use(
    express.json({
      limit: '10kb',
      strict: true
    })
  );

  app.get('/', (req, res) => {
    res.json({ message: 'Server is running!' });
  });

  // Swagger documentation (only in development or with authentication in production)
  if (process.env.NODE_ENV !== 'production' || process.env.ENABLE_SWAGGER === 'true') {
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  }

  // Register API routes
  registerButterflyRoutes(app);
  registerUserRoutes(app);
  registerRatingRoutes(app);

  app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  app.use(errorHandler);

  return app;
}

/* istanbul ignore if */
if (require.main === module) {
  (async () => {
    try {
      const app = await createApp(constants.DB_PATH);
      const port = process.env.PORT || 8000;

      app.listen(port, () => {
        console.log(`Butterfly API started at http://localhost:${port}`);
      });
    } catch (error) {
      console.error('Failed to start server:', error);
      process.exit(1);
    }
  })();
}

module.exports = createApp;
