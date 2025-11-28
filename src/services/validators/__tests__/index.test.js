'use strict';

const faker = require('faker');
const { validateButterfly, validateUser } = require('../index');

describe('validateButterfly', () => {
  it('is ok for a valid butterfly', () => {
    const validButterfly = {
      commonName: faker.lorem.word(),
      species: faker.lorem.words(2),
      article: faker.internet.url()
    };

    const result = validateButterfly(validButterfly);
    expect(result).toBe(undefined);
  });

  it('throws an error when invalid', () => {
    const validButterfly = {
      commonName: faker.lorem.word(),
      species: faker.lorem.words(2),
      article: faker.internet.url()
    };

    expect(() => {
      validateButterfly({});
    }).toThrow('The following properties have invalid values:');

    expect(() => {
      validateButterfly({
        ...validButterfly,
        commonName: 123
      });
    }).toThrow('commonName must be a string.');

    expect(() => {
      validateButterfly({
        extra: 'field',
        ...validButterfly
      });
    }).toThrow('The following keys are invalid: extra');
  });
});

describe('validateUser', () => {
  it('is ok for a valid user', () => {
    const validUser = {
      username: faker.internet.userName()
    };

    const result = validateUser(validUser);
    expect(result).toBe(undefined);
  });

  it('throws an error when invalid', () => {
    const validUser = {
      username: faker.internet.userName()
    };

    expect(() => {
      validateUser({});
    }).toThrow('username is required');

    expect(() => {
      validateUser({
        extra: 'field',
        ...validUser
      });
    }).toThrow('The following keys are invalid: extra');

    expect(() => {
      validateUser({
        username: [555]
      });
    }).toThrow('username must be a string');
  });
});
