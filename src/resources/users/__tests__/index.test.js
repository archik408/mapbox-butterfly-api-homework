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

describe('GET all users', () => {
  it('success', async () => {
    const response = await request(app).get('/api/v1/users');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.length).toBeGreaterThan(0);
  });
});

describe('GET user', () => {
  it('success', async () => {
    const response = await request(app).get(`/api/v1/users/${testUserId}`);
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('id', testUserId);
    expect(response.body).toHaveProperty('username');
  });

  it('error - not found', async () => {
    const nonExistentId = faker.random.alphaNumeric(21);
    const response = await request(app).get(`/api/v1/users/${nonExistentId}`);
    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: 'Not found'
    });
  });
});

describe('GET user ratings', () => {
  it('success', async () => {
    const ratingValue = faker.datatype.number({ min: 0, max: 5 });
    nanoid.mockReturnValue(faker.random.alphaNumeric(21));

    await request(app).post('/api/v1/ratings').send({
      userId: testUserId,
      butterflyId: testButterflyId,
      rating: ratingValue
    });

    const response = await request(app).get(`/api/v1/users/${testUserId}/ratings`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.length).toBeGreaterThan(0);
    const rating = response.body.find((r) => r.rating === ratingValue);
    expect(rating).toBeDefined();
    expect(rating).toMatchObject({
      userId: testUserId,
      rating: ratingValue
    });
  });

  it('success - sorted descending by default', async () => {
    const response = await request(app).get(`/api/v1/users/${testUserId}/ratings`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    if (response.body.length > 1) {
      for (let i = 0; i < response.body.length - 1; i++) {
        expect(response.body[i].rating).toBeGreaterThanOrEqual(response.body[i + 1].rating);
      }
    }
  });

  it('success - sorted ascending', async () => {
    const response = await request(app).get(`/api/v1/users/${testUserId}/ratings?sort=asc`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    if (response.body.length > 1) {
      for (let i = 0; i < response.body.length - 1; i++) {
        expect(response.body[i].rating).toBeLessThanOrEqual(response.body[i + 1].rating);
      }
    }
  });

  it('success - explicit sorting test descending', async () => {
    const butterflyId1 = faker.random.alphaNumeric(21);
    const butterflyId2 = faker.random.alphaNumeric(21);
    const butterflyId3 = faker.random.alphaNumeric(21);

    nanoid.mockReturnValueOnce(butterflyId1);
    await request(app)
      .post('/api/v1/butterflies')
      .send({
        commonName: faker.lorem.word(),
        species: faker.lorem.words(2),
        article: faker.internet.url()
      });

    nanoid.mockReturnValueOnce(butterflyId2);
    await request(app)
      .post('/api/v1/butterflies')
      .send({
        commonName: faker.lorem.word(),
        species: faker.lorem.words(2),
        article: faker.internet.url()
      });

    nanoid.mockReturnValueOnce(butterflyId3);
    await request(app)
      .post('/api/v1/butterflies')
      .send({
        commonName: faker.lorem.word(),
        species: faker.lorem.words(2),
        article: faker.internet.url()
      });

    nanoid.mockReturnValueOnce(faker.random.alphaNumeric(21));
    await request(app).post('/api/v1/ratings').send({
      userId: testUserId,
      butterflyId: butterflyId1,
      rating: 1
    });

    nanoid.mockReturnValueOnce(faker.random.alphaNumeric(21));
    await request(app).post('/api/v1/ratings').send({
      userId: testUserId,
      butterflyId: butterflyId2,
      rating: 5
    });

    nanoid.mockReturnValueOnce(faker.random.alphaNumeric(21));
    await request(app).post('/api/v1/ratings').send({
      userId: testUserId,
      butterflyId: butterflyId3,
      rating: 3
    });

    const response = await request(app).get(`/api/v1/users/${testUserId}/ratings`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);

    const ratings = response.body.filter((r) =>
      [butterflyId1, butterflyId2, butterflyId3].includes(r.butterflyId)
    );

    expect(ratings.length).toBe(3);

    const responseRatings = ratings.map((r) => r.rating);
    const sortedRatings = [...responseRatings].sort((a, b) => b - a);

    expect(responseRatings).toEqual(sortedRatings);
    expect(responseRatings[0]).toBe(5);
    expect(responseRatings[1]).toBe(3);
    expect(responseRatings[2]).toBe(1);
  });

  it('success - explicit sorting test ascending', async () => {
    const butterflyId1 = faker.random.alphaNumeric(21);
    const butterflyId2 = faker.random.alphaNumeric(21);
    const butterflyId3 = faker.random.alphaNumeric(21);

    nanoid.mockReturnValueOnce(butterflyId1);
    await request(app)
      .post('/api/v1/butterflies')
      .send({
        commonName: faker.lorem.word(),
        species: faker.lorem.words(2),
        article: faker.internet.url()
      });

    nanoid.mockReturnValueOnce(butterflyId2);
    await request(app)
      .post('/api/v1/butterflies')
      .send({
        commonName: faker.lorem.word(),
        species: faker.lorem.words(2),
        article: faker.internet.url()
      });

    nanoid.mockReturnValueOnce(butterflyId3);
    await request(app)
      .post('/api/v1/butterflies')
      .send({
        commonName: faker.lorem.word(),
        species: faker.lorem.words(2),
        article: faker.internet.url()
      });

    nanoid.mockReturnValueOnce(faker.random.alphaNumeric(21));
    await request(app).post('/api/v1/ratings').send({
      userId: testUserId,
      butterflyId: butterflyId1,
      rating: 1
    });

    nanoid.mockReturnValueOnce(faker.random.alphaNumeric(21));
    await request(app).post('/api/v1/ratings').send({
      userId: testUserId,
      butterflyId: butterflyId2,
      rating: 5
    });

    nanoid.mockReturnValueOnce(faker.random.alphaNumeric(21));
    await request(app).post('/api/v1/ratings').send({
      userId: testUserId,
      butterflyId: butterflyId3,
      rating: 3
    });

    const response = await request(app).get(`/api/v1/users/${testUserId}/ratings?sort=asc`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);

    const ratings = response.body.filter((r) =>
      [butterflyId1, butterflyId2, butterflyId3].includes(r.butterflyId)
    );

    expect(ratings.length).toBe(3);

    const responseRatings = ratings.map((r) => r.rating);
    const sortedRatings = [...responseRatings].sort((a, b) => a - b);

    expect(responseRatings).toEqual(sortedRatings);
    expect(responseRatings[0]).toBe(1);
    expect(responseRatings[1]).toBe(3);
    expect(responseRatings[2]).toBe(5);
  });

  it('error - user not found', async () => {
    const nonExistentId = faker.random.alphaNumeric(21);
    const response = await request(app).get(`/api/v1/users/${nonExistentId}/ratings`);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: 'User not found'
    });
  });
});

describe('GET user rated butterflies', () => {
  it('success', async () => {
    const response = await request(app).get(`/api/v1/users/${testUserId}/butterflies`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    if (response.body.length > 0) {
      expect(response.body[0]).toHaveProperty('butterfly');
      expect(response.body[0]).toHaveProperty('rating');
      expect(response.body[0].butterfly).toHaveProperty('id');
      expect(response.body[0].butterfly).toHaveProperty('commonName');
      expect(typeof response.body[0].rating).toBe('number');
    }
  });

  it('success - sorted descending by default', async () => {
    const response = await request(app).get(`/api/v1/users/${testUserId}/butterflies`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    if (response.body.length > 1) {
      for (let i = 0; i < response.body.length - 1; i++) {
        expect(response.body[i].rating).toBeGreaterThanOrEqual(response.body[i + 1].rating);
      }
    }
  });

  it('success - sorted ascending', async () => {
    const response = await request(app).get(`/api/v1/users/${testUserId}/butterflies?sort=asc`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    if (response.body.length > 1) {
      for (let i = 0; i < response.body.length - 1; i++) {
        expect(response.body[i].rating).toBeLessThanOrEqual(response.body[i + 1].rating);
      }
    }
  });

  it('success - explicit sorting test descending for rated butterflies', async () => {
    const butterflyId1 = faker.random.alphaNumeric(21);
    const butterflyId2 = faker.random.alphaNumeric(21);
    const butterflyId3 = faker.random.alphaNumeric(21);

    nanoid.mockReturnValueOnce(butterflyId1);
    await request(app)
      .post('/api/v1/butterflies')
      .send({
        commonName: faker.lorem.word(),
        species: faker.lorem.words(2),
        article: faker.internet.url()
      });

    nanoid.mockReturnValueOnce(butterflyId2);
    await request(app)
      .post('/api/v1/butterflies')
      .send({
        commonName: faker.lorem.word(),
        species: faker.lorem.words(2),
        article: faker.internet.url()
      });

    nanoid.mockReturnValueOnce(butterflyId3);
    await request(app)
      .post('/api/v1/butterflies')
      .send({
        commonName: faker.lorem.word(),
        species: faker.lorem.words(2),
        article: faker.internet.url()
      });

    nanoid.mockReturnValueOnce(faker.random.alphaNumeric(21));
    await request(app).post('/api/v1/ratings').send({
      userId: testUserId,
      butterflyId: butterflyId1,
      rating: 1
    });

    nanoid.mockReturnValueOnce(faker.random.alphaNumeric(21));
    await request(app).post('/api/v1/ratings').send({
      userId: testUserId,
      butterflyId: butterflyId2,
      rating: 5
    });

    nanoid.mockReturnValueOnce(faker.random.alphaNumeric(21));
    await request(app).post('/api/v1/ratings').send({
      userId: testUserId,
      butterflyId: butterflyId3,
      rating: 3
    });

    const response = await request(app).get(`/api/v1/users/${testUserId}/butterflies`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);

    const ratedButterflies = response.body.filter((rb) =>
      [butterflyId1, butterflyId2, butterflyId3].includes(rb.butterfly.id)
    );

    expect(ratedButterflies.length).toBe(3);

    const ratings = ratedButterflies.map((rb) => rb.rating);
    const sortedRatings = [...ratings].sort((a, b) => b - a);

    expect(ratings).toEqual(sortedRatings);
    expect(ratings[0]).toBe(5);
    expect(ratings[1]).toBe(3);
    expect(ratings[2]).toBe(1);
  });

  it('success - explicit sorting test ascending for rated butterflies', async () => {
    const butterflyId1 = faker.random.alphaNumeric(21);
    const butterflyId2 = faker.random.alphaNumeric(21);
    const butterflyId3 = faker.random.alphaNumeric(21);

    nanoid.mockReturnValueOnce(butterflyId1);
    await request(app)
      .post('/api/v1/butterflies')
      .send({
        commonName: faker.lorem.word(),
        species: faker.lorem.words(2),
        article: faker.internet.url()
      });

    nanoid.mockReturnValueOnce(butterflyId2);
    await request(app)
      .post('/api/v1/butterflies')
      .send({
        commonName: faker.lorem.word(),
        species: faker.lorem.words(2),
        article: faker.internet.url()
      });

    nanoid.mockReturnValueOnce(butterflyId3);
    await request(app)
      .post('/api/v1/butterflies')
      .send({
        commonName: faker.lorem.word(),
        species: faker.lorem.words(2),
        article: faker.internet.url()
      });

    nanoid.mockReturnValueOnce(faker.random.alphaNumeric(21));
    await request(app).post('/api/v1/ratings').send({
      userId: testUserId,
      butterflyId: butterflyId1,
      rating: 1
    });

    nanoid.mockReturnValueOnce(faker.random.alphaNumeric(21));
    await request(app).post('/api/v1/ratings').send({
      userId: testUserId,
      butterflyId: butterflyId2,
      rating: 5
    });

    nanoid.mockReturnValueOnce(faker.random.alphaNumeric(21));
    await request(app).post('/api/v1/ratings').send({
      userId: testUserId,
      butterflyId: butterflyId3,
      rating: 3
    });

    const response = await request(app).get(`/api/v1/users/${testUserId}/butterflies?sort=asc`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);

    const ratedButterflies = response.body.filter((rb) =>
      [butterflyId1, butterflyId2, butterflyId3].includes(rb.butterfly.id)
    );

    expect(ratedButterflies.length).toBe(3);

    const ratings = ratedButterflies.map((rb) => rb.rating);
    const sortedRatings = [...ratings].sort((a, b) => a - b);

    expect(ratings).toEqual(sortedRatings);
    expect(ratings[0]).toBe(1);
    expect(ratings[1]).toBe(3);
    expect(ratings[2]).toBe(5);
  });

  it('error - user not found', async () => {
    const nonExistentId = faker.random.alphaNumeric(21);
    const response = await request(app).get(`/api/v1/users/${nonExistentId}/butterflies`);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: 'User not found'
    });
  });
});

describe('POST user', () => {
  it('success', async () => {
    const newUserId = faker.random.alphaNumeric(21);
    nanoid.mockReturnValue(newUserId);

    const userData = {
      username: faker.internet.userName()
    };

    const postResponse = await request(app).post('/api/v1/users').send(userData);

    expect(postResponse.status).toBe(200);
    expect(postResponse.body).toMatchObject({
      id: newUserId,
      ...userData
    });

    const getResponse = await request(app).get(`/api/v1/users/${newUserId}`);

    expect(getResponse.status).toBe(200);
    expect(getResponse.body).toMatchObject({
      id: newUserId,
      ...userData
    });
  });

  it('error - empty body', async () => {
    const response = await request(app).post('/api/v1/users').send();

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'Invalid request body'
    });
  });

  it('error - missing all attributes', async () => {
    const response = await request(app).post('/api/v1/users').send({});

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'Invalid request body'
    });
  });
});
