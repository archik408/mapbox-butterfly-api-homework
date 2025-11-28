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

describe('GET all butterflies', () => {
  it('success', async () => {
    const response = await request(app).get('/api/v1/butterflies');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.length).toBeGreaterThan(0);
  });
});

describe('GET butterfly', () => {
  it('success', async () => {
    const response = await request(app).get(`/api/v1/butterflies/${testButterflyId}`);
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('id', testButterflyId);
    expect(response.body).toHaveProperty('commonName');
    expect(response.body).toHaveProperty('species');
    expect(response.body).toHaveProperty('article');
  });

  it('error - not found', async () => {
    const nonExistentId = faker.random.alphaNumeric(21);
    const response = await request(app).get(`/api/v1/butterflies/${nonExistentId}`);
    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: 'Not found'
    });
  });
});

describe('GET butterfly ratings', () => {
  it('success', async () => {
    const ratingValue = faker.datatype.number({ min: 0, max: 5 });
    nanoid.mockReturnValue(faker.random.alphaNumeric(21));

    await request(app).post('/api/v1/ratings').send({
      userId: testUserId,
      butterflyId: testButterflyId,
      rating: ratingValue
    });

    const response = await request(app).get(`/api/v1/butterflies/${testButterflyId}/ratings`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.length).toBeGreaterThan(0);
    const rating = response.body.find((r) => r.rating === ratingValue);
    expect(rating).toBeDefined();
    expect(rating).toMatchObject({
      userId: testUserId,
      butterflyId: testButterflyId,
      rating: ratingValue
    });
  });

  it('error - butterfly not found', async () => {
    const nonExistentId = faker.random.alphaNumeric(21);
    const response = await request(app).get(`/api/v1/butterflies/${nonExistentId}/ratings`);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: 'Butterfly not found'
    });
  });
});

describe('POST butterfly', () => {
  it('success', async () => {
    const newButterflyId = faker.random.alphaNumeric(21);
    nanoid.mockReturnValue(newButterflyId);

    const butterflyData = {
      commonName: faker.lorem.word(),
      species: faker.lorem.words(2),
      article: faker.internet.url()
    };

    const postResponse = await request(app).post('/api/v1/butterflies').send(butterflyData);

    expect(postResponse.status).toBe(200);
    expect(postResponse.body).toMatchObject({
      id: newButterflyId,
      ...butterflyData
    });

    const getResponse = await request(app).get(`/api/v1/butterflies/${newButterflyId}`);

    expect(getResponse.status).toBe(200);
    expect(getResponse.body).toMatchObject({
      id: newButterflyId,
      ...butterflyData
    });
  });

  it('error - empty body', async () => {
    const response = await request(app).post('/api/v1/butterflies').send();

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'Invalid request body'
    });
  });

  it('error - missing all attributes', async () => {
    const response = await request(app).post('/api/v1/butterflies').send({});

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'Invalid request body'
    });
  });

  it('error - missing some attributes', async () => {
    const response = await request(app).post('/api/v1/butterflies').send({
      commonName: faker.lorem.word()
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'Invalid request body'
    });
  });
});
