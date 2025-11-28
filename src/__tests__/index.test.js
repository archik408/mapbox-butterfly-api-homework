'use strict';

const path = require('path');
const lowdb = require('lowdb');
const FileAsync = require('lowdb/adapters/FileAsync');
const request = require('supertest');

const createApp = require('../index');

let app;

beforeAll(async () => {
  const testDbPath = path.join(__dirname, '/test.db.json');
  const db = await lowdb(new FileAsync(testDbPath));

  await db
    .setState({
      butterflies: [],
      users: [],
      ratings: []
    })
    .write();

  app = await createApp(testDbPath);
});

describe('GET root', () => {
  it('success', async () => {
    const response = await request(app).get('/');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      message: 'Server is running!'
    });
  });
});
