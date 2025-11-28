'use strict';

const path = require('path');
const lowdb = require('lowdb');
const FileAsync = require('lowdb/adapters/FileAsync');
const request = require('supertest');
const { nanoid } = require('nanoid');
const faker = require('faker');

jest.mock('nanoid');

const createApp = require('../../../index');

let app;
let testButterflyId;
let testUserId;

beforeAll(async () => {
  const testDbPath = path.join(__dirname, '/test.db.json');
  const db = await lowdb(new FileAsync(testDbPath));

  testButterflyId = faker.random.alphaNumeric(21);
  testUserId = faker.random.alphaNumeric(21);

  await db
    .setState({
      butterflies: [
        {
          id: testButterflyId,
          commonName: faker.lorem.word(),
          species: faker.lorem.words(2),
          article: faker.internet.url()
        }
      ],
      users: [
        {
          id: testUserId,
          username: faker.internet.userName()
        }
      ],
      ratings: []
    })
    .write();

  app = await createApp(testDbPath);
});

describe('POST rating', () => {
  it('success - creates new rating', async () => {
    const newRatingId = faker.random.alphaNumeric(21);
    const ratingValue = faker.datatype.number({ min: 0, max: 5 });
    nanoid.mockReturnValue(newRatingId);

    const response = await request(app).post('/api/v1/ratings').send({
      userId: testUserId,
      butterflyId: testButterflyId,
      rating: ratingValue
    });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      id: newRatingId,
      userId: testUserId,
      butterflyId: testButterflyId,
      rating: ratingValue
    });
    expect(response.body).toHaveProperty('createdAt');
    expect(response.body).toHaveProperty('updatedAt');
  });

  it('success - updates existing rating', async () => {
    const ratingId = faker.random.alphaNumeric(21);
    nanoid.mockReturnValue(ratingId);

    const initialRating = faker.datatype.number({ min: 1, max: 3 });
    const updatedRating = faker.datatype.number({ min: 4, max: 5 });

    const createResponse = await request(app).post('/api/v1/ratings').send({
      userId: testUserId,
      butterflyId: testButterflyId,
      rating: initialRating
    });

    const createdRatingId = createResponse.body.id;

    const updateResponse = await request(app).post('/api/v1/ratings').send({
      userId: testUserId,
      butterflyId: testButterflyId,
      rating: updatedRating
    });

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body).toMatchObject({
      id: createdRatingId,
      userId: testUserId,
      butterflyId: testButterflyId,
      rating: updatedRating
    });
    expect(updateResponse.body.rating).not.toBe(createResponse.body.rating);
  });

  it('success - idempotent - same rating returns existing', async () => {
    const ratingId = faker.random.alphaNumeric(21);
    const ratingValue = faker.datatype.number({ min: 0, max: 5 });
    nanoid.mockReturnValue(ratingId);

    const firstResponse = await request(app).post('/api/v1/ratings').send({
      userId: testUserId,
      butterflyId: testButterflyId,
      rating: ratingValue
    });

    const createdRatingId = firstResponse.body.id;
    const createdAt = firstResponse.body.createdAt;
    const firstUpdatedAt = firstResponse.body.updatedAt;

    const secondResponse = await request(app).post('/api/v1/ratings').send({
      userId: testUserId,
      butterflyId: testButterflyId,
      rating: ratingValue
    });

    expect(secondResponse.status).toBe(200);
    expect(secondResponse.body.id).toBe(createdRatingId);
    expect(secondResponse.body.createdAt).toBe(createdAt);
    expect(secondResponse.body.updatedAt).toBe(firstUpdatedAt);
  });

  it('error - empty body', async () => {
    const response = await request(app).post('/api/v1/ratings').send();

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'Invalid request body'
    });
  });

  it('error - missing all attributes', async () => {
    const response = await request(app).post('/api/v1/ratings').send({});

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'Invalid request body'
    });
  });

  it('error - missing some attributes', async () => {
    const response = await request(app).post('/api/v1/ratings').send({
      userId: testUserId
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'Invalid request body'
    });
  });

  it('error - invalid rating value (out of range)', async () => {
    const response = await request(app).post('/api/v1/ratings').send({
      userId: testUserId,
      butterflyId: testButterflyId,
      rating: 6
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'Invalid request body'
    });
  });

  it('error - invalid rating value (negative)', async () => {
    const response = await request(app).post('/api/v1/ratings').send({
      userId: testUserId,
      butterflyId: testButterflyId,
      rating: -1
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'Invalid request body'
    });
  });

  it('error - user not found', async () => {
    const nonExistentUserId = faker.random.alphaNumeric(21);
    const ratingValue = faker.datatype.number({ min: 0, max: 5 });

    const response = await request(app).post('/api/v1/ratings').send({
      userId: nonExistentUserId,
      butterflyId: testButterflyId,
      rating: ratingValue
    });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: 'User not found'
    });
  });

  it('error - butterfly not found', async () => {
    const nonExistentButterflyId = faker.random.alphaNumeric(21);
    const ratingValue = faker.datatype.number({ min: 0, max: 5 });

    const response = await request(app).post('/api/v1/ratings').send({
      userId: testUserId,
      butterflyId: nonExistentButterflyId,
      rating: ratingValue
    });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: 'Butterfly not found'
    });
  });
});

describe('GET all ratings', () => {
  it('success', async () => {
    const response = await request(app).get('/api/v1/ratings');

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
  });
});

describe('GET rating by ID', () => {
  it('success', async () => {
    const ratingId = faker.random.alphaNumeric(21);
    const ratingValue = faker.datatype.number({ min: 0, max: 5 });
    nanoid.mockReturnValue(ratingId);

    const createResponse = await request(app).post('/api/v1/ratings').send({
      userId: testUserId,
      butterflyId: testButterflyId,
      rating: ratingValue
    });

    const createdRatingId = createResponse.body.id;

    const getResponse = await request(app).get(`/api/v1/ratings/${createdRatingId}`);

    expect(getResponse.status).toBe(200);
    expect(getResponse.body).toMatchObject({
      id: createdRatingId,
      userId: testUserId,
      butterflyId: testButterflyId,
      rating: ratingValue
    });
  });

  it('error - not found', async () => {
    const nonExistentId = faker.random.alphaNumeric(21);
    const response = await request(app).get(`/api/v1/ratings/${nonExistentId}`);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: 'Not found'
    });
  });
});
