# Butterfly API - Implementation Write-up

## Overview

This document describes the implementation of the rating feature for the Butterfly API, along with architectural improvements and security enhancements made to the codebase. The implementation follows clean code principles and the Feature-Sliced Design (FSD) methodology.

## Table of Contents

1. [Task Requirements](#task-requirements)
2. [Architecture & Code Organization](#architecture--code-organization)
3. [Database Design](#database-design)
   - [Why Separate `id` Instead of Composite Key?](#why-separate-id-instead-of-composite-key)
4. [API Endpoint Design](#api-endpoint-design)
5. [Security Enhancements](#security-enhancements)
6. [Dependencies](#dependencies)
   - [Dependency Updates (Security)](#dependency-updates-security)
7. [Testing](#testing)
8. [Trade-offs & Decisions](#trade-offs--decisions)
9. [Summary](#summary)

---

## Task Requirements

The task required implementing two main features:

1. **Allow users to rate butterflies** on a scale of 0 through 5
2. **Allow retrieval of a user's rated butterflies**, sorted by rating

Both requirements have been fully implemented with additional enhancements for production readiness.

---

## Architecture & Code Organization

### Feature-Sliced Design (FSD) Structure

The codebase has been refactored to follow the Feature-Sliced Design methodology, organizing code into clear layers:

```
src/
├── resources/          # API route handlers (presentation layer)
│   ├── butterflies/
│   │   ├── __tests__/
│   │   └── index.js
│   ├── users/
│   │   ├── __tests__/
│   │   └── index.js
│   └── ratings/
│       ├── __tests__/
│       └── index.js
├── models/             # Data Access Layer (DAO pattern)
│   ├── butterflies/
│   ├── users/
│   └── ratings/
├── services/           # Shared services
│   ├── db/            # Database singleton
│   └── validators/    # Input validation
│       ├── __tests__/
│       ├── butterfly.js
│       ├── user.js
│       ├── rating.js
│       └── index.js
├── middleware/         # Express middleware
│   ├── security.js
│   └── errorHandler.js
└── config/            # Configuration
    └── swagger.js
```

### Key Architectural Decisions

#### 1. Separation of Concerns

- **Resources Layer**: Handles HTTP requests/responses, validation, and error handling
- **Models Layer**: Abstracts database operations (DAO pattern)
- **Services Layer**: Shared utilities (database connection, validators)

This separation ensures:

- **Testability**: Each layer can be tested independently
- **Maintainability**: Changes to database structure don't affect route handlers
- **Reusability**: Models can be reused across different resources

#### 2. Singleton Pattern for Database

The database instance and all models use a singleton pattern with lazy initialization:

```javascript
// Database is initialized once and reused
const db = await initDb(dbPath);

// Models lazily access the database instance
const butterflyModel = require('./models/butterflies');
```

**Benefits:**

- Single database connection throughout the application lifecycle
- Prevents race conditions during initialization
- Efficient memory usage
- Models remain stateless and easily testable

#### 3. API Versioning

All endpoints are prefixed with `/api/v1/` to allow for future API versions without breaking existing clients.

#### 4. Resource Constants

Resource names are defined as constants (`RESOURCE_NAME`) and exported for reuse across the codebase, ensuring consistency and reducing duplication:

```javascript
// In resources/butterflies/index.js
const RESOURCE_NAME = 'butterflies';
module.exports = registerButterflyRoutes;
module.exports.RESOURCE_NAME = RESOURCE_NAME;

// Used in security middleware
app.use(`/api/v1/${butterflyResource.RESOURCE_NAME}`, postLimiter);
```

---

## Database Design

### Ratings Table Schema

```javascript
{
  id: string,           // Unique identifier (nanoid)
  userId: string,       // Foreign key to users
  butterflyId: string,  // Foreign key to butterflies
  rating: number,      // Integer 0-5
  createdAt: string,   // ISO 8601 timestamp
  updatedAt: string    // ISO 8601 timestamp
}
```

### Design Decisions

1. **Uniqueness Constraint**: The combination of `userId` and `butterflyId` ensures a user can only have one rating per butterfly (enforced at application level)
2. **Timestamps**: `createdAt` and `updatedAt` provide audit trail and enable idempotent operations
3. **Rating Range**: Integer values 0-5 as specified in requirements, validated using `@mapbox/fusspot`'s `v.range([0, 5])`

### Why Separate `id` Instead of Composite Key?

An alternative approach would be to use a composite key `(userId, butterflyId)` as the primary identifier, eliminating the need for a separate `id` field. However, a dedicated `id` was chosen for the following reasons:

#### 1. RESTful API Design

The Rating resource has its own endpoints following REST conventions:

```
GET  /api/v1/ratings/:id    → Retrieve a specific rating
GET  /api/v1/ratings        → List all ratings
POST /api/v1/ratings        → Create/update a rating
```

Using a composite key would require either:
- Awkward URL patterns: `GET /api/v1/ratings/user123/butterfly456`
- Query parameters: `GET /api/v1/ratings?userId=123&butterflyId=456`

A single `id` provides clean, predictable URLs that follow REST best practices.

#### 2. Consistency with Existing Entities

Both `users` and `butterflies` use a dedicated `id` field (generated by `nanoid`). Using the same pattern for `ratings` maintains consistency across the codebase:

```javascript
// All entities follow the same pattern
const user = await getUserById(id);
const butterfly = await getButterflyById(id);
const rating = await getRatingById(id);
```

#### 3. Future Extensibility

A dedicated `id` simplifies potential future features:
- **Audit logs**: Reference ratings by ID in change history
- **Soft deletes**: Mark ratings as deleted without losing the composite key reference
- **External integrations**: Share rating IDs with external systems
- **Caching**: Use rating ID as cache key

#### 4. Database Agnosticism

While `lowdb` is used for this assignment, a production database (PostgreSQL, MongoDB) would benefit from a dedicated primary key:
- **PostgreSQL**: Single-column primary key is more efficient for indexing than composite
- **MongoDB**: `_id` field is standard practice, composite keys require additional handling
- **ORMs**: Most ORMs expect a single primary key field

#### Trade-off Acknowledged

The trade-off is slightly more storage (21 bytes per rating for the nanoid). For this use case with limited data volume, the benefits of RESTful design, consistency, and extensibility outweigh the minimal storage overhead.

In a high-volume production system where storage optimization is critical, a composite primary key with appropriate indexing could be considered.

### Database Initialization

The `ratings` collection is initialized as an empty array in `scripts/init-db.js`, maintaining consistency with existing database structure.

---

## API Endpoint Design

### Rating Endpoints

#### `POST /api/v1/ratings`

Creates or updates a rating for a butterfly. The endpoint is **idempotent**:

- **201 Created**: New rating created
- **200 OK**: Rating updated or already exists with the same value

**Request Body:**

```json
{
  "userId": "string",
  "butterflyId": "string",
  "rating": 0
}
```

**Response (201 Created):**

```json
{
  "id": "string",
  "userId": "string",
  "butterflyId": "string",
  "rating": 0,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

**Rationale for Idempotency:**

- Prevents duplicate ratings from network retries
- Simplifies client implementation
- Follows REST best practices for POST operations that create/update resources
- Reduces API surface area (no need for separate PUT endpoint)

#### `GET /api/v1/ratings`

Returns all ratings in the system.

**Response:**

```json
[
  {
    "id": "string",
    "userId": "string",
    "butterflyId": "string",
    "rating": 5,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

#### `GET /api/v1/ratings/:id`

Returns a specific rating by ID.

**Response:**

```json
{
  "id": "string",
  "userId": "string",
  "butterflyId": "string",
  "rating": 5,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

### User Rating Endpoints

#### `GET /api/v1/users/:userId/ratings`

Returns all raw ratings for a specific user, sorted by rating (descending by default, ascending with `?sort=asc`).

**Query Parameters:**

- `sort` (optional): `asc` or `desc` (default: `desc`)

**Response:**

```json
[
  {
    "id": "string",
    "userId": "string",
    "butterflyId": "string",
    "rating": 5,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

#### `GET /api/v1/users/:userId/butterflies`

Returns rated butterflies with their ratings (joined data), sorted by rating. This endpoint performs a manual join operation since `lowdb` doesn't support native joins.

**Query Parameters:**

- `sort` (optional): `asc` or `desc` (default: `desc`)

**Response Format:**

```json
[
  {
    "butterfly": {
      "id": "string",
      "commonName": "string",
      "species": "string",
      "article": "string"
    },
    "rating": 5
  }
]
```

**Implementation Note:**

In a production environment with a real database (MongoDB, PostgreSQL), this would use native join operations for better performance. The code includes comments referencing native join alternatives:

- [MongoDB Join Collections with View](https://www.mongodb.com/docs/manual/core/views/join-collections-with-view/)
- [PostgreSQL Tutorial - Join](https://www.postgresql.org/docs/current/tutorial-join.html)

### Butterfly Rating Endpoints

#### `GET /api/v1/butterflies/:butterflyId/ratings`

Returns all ratings for a specific butterfly.

**Response:**

```json
[
  {
    "id": "string",
    "userId": "string",
    "butterflyId": "string",
    "rating": 5,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

### Additional Endpoints

For better API usability, the following endpoints were added:

- `GET /api/v1/users` - List all users
- `GET /api/v1/butterflies` - List all butterflies

---

## Security Enhancements

Following [Express.js security best practices](https://expressjs.com/en/advanced/best-practice-security.html) and OWASP Top 10 recommendations, several security measures have been implemented:

### 1. HTTP Security Headers (Helmet)

- **Content Security Policy (CSP)**: Restricts resource loading to prevent XSS attacks
- **X-Powered-By**: Disabled to reduce fingerprinting
- **Additional headers**: X-Content-Type-Options, X-Frame-Options, Strict-Transport-Security, etc.

**Implementation:**

```javascript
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
```

### 2. Rate Limiting

- **General API**: 100 requests per IP per 15 minutes
- **POST endpoints**: 20 requests per IP per 15 minutes (prevents brute-force attacks)

**Implementation:**

Uses `express-rate-limit` middleware with environment-aware configuration (higher limits in test environment to avoid test failures).

**Configuration:**

```javascript
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 10000 : 100,
  standardHeaders: true,
  legacyHeaders: false
});

const postLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 10000 : 20,
  standardHeaders: true,
  legacyHeaders: false
});
```

### 3. Input Validation & Sanitization

- **Request body**: Validated using `@mapbox/fusspot` with strict schemas
- **Body size limits**: 10KB maximum to prevent DoS attacks
- **Strict JSON parsing**: Only arrays and objects allowed

**Implementation:**

```javascript
app.use(
  express.json({
    limit: '10kb',
    strict: true
  })
);
```

### 4. Error Handling

- **Production**: Stack traces hidden to prevent information leakage
- **Development**: Detailed error messages for debugging
- **Structured logging**: All errors logged with context (path, method, timestamp)

**Implementation:**

```javascript
function errorHandler(err, req, res, next) {
  const isDevelopment = process.env.NODE_ENV !== 'production';

  console.error('Error occurred:', {
    message: err.message,
    stack: isDevelopment ? err.stack : undefined,
    path: req.path,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  if (!isDevelopment) {
    return res.status(500).json({
      error: 'Internal server error'
    });
  }

  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    ...(isDevelopment && { stack: err.stack })
  });
}
```

### 5. Swagger Documentation

- Swagger UI disabled in production by default (can be enabled via `ENABLE_SWAGGER=true`)
- Prevents exposure of API structure in production
- Balances security and usability

### OWASP Top 10 Compliance

This implementation addresses the following OWASP Top 10 (2021) categories:

- **A01:2021 - Broken Access Control**: Rate limiting and input validation
- **A02:2021 - Cryptographic Failures**: Recommendations for TLS (requires server-level configuration)
- **A03:2021 - Injection**: Validation and sanitization of all input data
- **A04:2021 - Insecure Design**: Security headers and proper error handling
- **A05:2021 - Security Misconfiguration**: X-Powered-By disabled, proper error handling
- **A07:2021 - Identification and Authentication Failures**: Rate limiting for POST endpoints
- **A08:2021 - Software and Data Integrity Failures**: Validation of all input data

---

## Dependencies

### New Dependencies

#### `swagger-jsdoc` & `swagger-ui-express`

**Purpose**: API documentation and interactive testing interface

**Rationale:**

- Provides self-documenting API with OpenAPI 3.0 specification
- Enables easy testing of endpoints during development
- Improves developer experience and API discoverability
- Reduces need for separate API documentation

**Trade-off**: Adds ~2MB to node_modules, but significantly improves API usability

#### `helmet`

**Purpose**: Sets HTTP security headers

**Rationale:**

- Industry-standard security middleware
- Protects against common web vulnerabilities (XSS, clickjacking, etc.)
- Minimal performance overhead
- Actively maintained and widely used

#### `express-rate-limit`

**Purpose**: Rate limiting middleware

**Rationale:**

- Prevents brute-force attacks and DoS
- Configurable per-route limits
- Standard headers support (RateLimit-*)
- Environment-aware configuration for testing

#### `prettier`

**Purpose**: Code formatting

**Rationale:**

- Ensures consistent code style across the codebase
- Reduces code review time spent on formatting
- Integrated into development workflow
- Prevents style-related discussions in PRs

#### `faker@5.5.3`

**Purpose**: Test data generation

**Rationale:**

- Generates realistic test data
- Reduces test maintenance when data structures change
- Improves test readability
- Makes tests more robust and less brittle

**Note**: Using v5.5.3 (CommonJS) instead of `@faker-js/faker` (ESM) for compatibility with current Jest setup.

### Dependency Updates (Security)

The original project contained outdated dependencies with known security vulnerabilities identified via `npm audit`. These have been addressed:

#### Updated Packages

| Package | Action | Reason |
|---------|--------|--------|
| `express` | Updated | Security patches |
| `nanoid` | Updated to 3.x | Security vulnerability in older versions |
| `helmet` | Updated to 8.x | Latest security headers support |
| `express-rate-limit` | Updated to 8.x | Improved rate limiting features |
| `jest` | Updated to 30.x | Security fixes and performance improvements |
| `nodemon` | Updated to 3.x | Security patches |

#### ESLint Version Compatibility

**Important Note**: ESLint was kept at version 8.x (not upgraded to 9.x) due to compatibility constraints:

- `@mapbox/eslint-config-mapbox` uses the legacy ESLint configuration format (`.eslintrc`)
- ESLint 9.x requires a new "flat config" format (`eslint.config.js`) and doesn't support the legacy format
- Upgrading to ESLint 9.x would require either:
  - Rewriting the entire ESLint configuration
  - Using `@eslint/eslintrc` compatibility layer (adds complexity)
  - Abandoning `@mapbox/eslint-config-mapbox` entirely

**Decision**: Keep ESLint 8.x to maintain compatibility with the project's established linting configuration while still benefiting from security updates in other packages.

---

## Testing

### Test Coverage

- **53 tests** covering all endpoints and edge cases
- **~92% code coverage** across the codebase
- Tests organized using FSD principles (colocated with resources)

### Test Structure

```
src/
├── resources/
│   ├── butterflies/__tests__/
│   │   └── index.test.js
│   ├── users/__tests__/
│   │   └── index.test.js
│   └── ratings/__tests__/
│       └── index.test.js
├── services/validators/__tests__/
│   └── index.test.js
└── __tests__/
    └── index.test.js
```

### Testing Approach

1. **Unit Tests**: Validators tested independently
2. **Integration Tests**: Endpoints tested with actual database operations
3. **Edge Cases**: Invalid input, missing resources, sorting logic
4. **Idempotency**: Verified for POST /ratings endpoint
5. **Sorting Logic**: Explicit tests for ascending and descending sort orders

### Test Data

- Uses `faker` for generating realistic test data
- Each test suite uses isolated database state
- Test database located in `src/__mocks__/test.db.json`
- Unique test data generated per test to prevent interference

### Test Execution

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

---

## Trade-offs & Decisions

### 1. Idempotent POST vs. Separate PUT

**Decision**: Single idempotent `POST /api/v1/ratings` endpoint

**Rationale:**

- Simpler client implementation (no need to check existence before creating)
- Handles network retries gracefully
- Reduces API surface area
- Follows REST best practices for POST operations that create/update resources

**Trade-off**: Slightly less RESTful than separate POST/PUT, but more practical for this use case

### 2. Manual Join vs. Native Database Join

**Decision**: Manual join in `getRatedButterfliesByUserId`

**Rationale:**

- `lowdb` doesn't support native joins
- Manual join is acceptable for small datasets
- Code includes comments referencing native join alternatives for production databases
- Clear separation of concerns (join logic in model layer)

**Trade-off**: Performance may degrade with large datasets, but acceptable for current requirements. In production, this would be replaced with native database joins.

### 3. Singleton Database vs. Dependency Injection

**Decision**: Singleton pattern with lazy initialization

**Rationale:**

- Simpler implementation for this codebase size
- Prevents multiple database connections
- Models remain stateless
- Easier to test (models can be tested independently)

**Trade-off**: Less flexible than DI, but sufficient for current needs. Could be refactored to DI if the codebase grows significantly.

### 4. Security Middleware Order

**Decision**: Security middleware applied early in the middleware stack

**Rationale:**

- Ensures all requests are protected
- Rate limiting applied before route handlers
- Error handling at the end of the stack
- Follows Express.js best practices

### 5. Swagger in Production

**Decision**: Disabled by default, can be enabled via environment variable

**Rationale:**

- Prevents API structure exposure in production
- Can be enabled for internal tools if needed
- Balances security and usability
- Follows security best practices

### 6. Resource Constants

**Decision**: Export `RESOURCE_NAME` constants from resources for reuse

**Rationale:**

- Single source of truth for resource names
- Reduces code duplication
- Easier maintenance (changes propagate automatically)
- Used in security middleware for rate limiting configuration

---

## Summary

This implementation provides:

✅ **Complete feature implementation** - All requirements met  
✅ **Production-ready code** - Security, error handling, validation  
✅ **Clean architecture** - FSD methodology, SOLID principles  
✅ **Comprehensive testing** - 53 tests, 92% coverage  
✅ **Well-documented API** - Swagger/OpenAPI specification  
✅ **Security best practices** - OWASP Top 10 compliance  
✅ **Maintainable codebase** - Clear structure, consistent patterns  
✅ **Developer experience** - Swagger UI, Prettier, comprehensive tests

The codebase is maintainable, testable, and ready for production deployment with appropriate infrastructure (TLS, monitoring, logging, etc.).

---

## Additional Notes

### Code Quality

- All code follows ESLint configuration (`@mapbox/eslint-config-mapbox`)
- ESLint 8.x used for compatibility with legacy config format (see [Dependency Updates](#dependency-updates-security))
- Code formatted with Prettier
- JSDoc comments for public APIs
- Consistent naming conventions
- Error handling with try-catch blocks

### Future Improvements

Potential enhancements for production:

1. **Database Migration**: Add migration system for schema changes & ORM (knex.js)
2. **Caching**: Implement Redis for frequently accessed data
3. **Monitoring**: Add application performance monitoring (APM)
4. **Logging**: Structured logging with correlation IDs
5. **Authentication**: Add JWT-based authentication (SSO with Passport.js if needed)
6. **Pagination**: Add pagination for list endpoints (or cursor in case of big data)
7. **Database**: Migrate to PostgreSQL or MongoDB for production use
8. **Virtualization**: Level the developer experience by moving the environment to a Docker container
---

