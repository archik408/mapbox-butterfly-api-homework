'use strict';

const errorHandler = require('../errorHandler');

describe('errorHandler', () => {
  let req;
  let res;
  let next;
  let consoleSpy;

  beforeEach(() => {
    // Mock console.error to prevent noise in test output
    consoleSpy = jest.spyOn(console, 'error').mockImplementation();

    req = {
      path: '/api/v1/test',
      method: 'GET'
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    next = jest.fn();
  });

  afterEach(() => {
    consoleSpy.mockRestore();
  });

  describe('production environment', () => {
    beforeEach(() => {
      process.env.NODE_ENV = 'production';
    });

    afterEach(() => {
      delete process.env.NODE_ENV;
    });

    it('should hide error details in production', () => {
      const error = new Error('Test error');
      error.stack = 'Error stack trace';

      errorHandler(error, req, res, next);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Internal server error'
      });
      expect(res.json.mock.calls[0][0]).not.toHaveProperty('stack');
    });
  });

  describe('development environment', () => {
    beforeEach(() => {
      process.env.NODE_ENV = 'development';
    });

    afterEach(() => {
      delete process.env.NODE_ENV;
    });

    it('should show error details in development', () => {
      const error = new Error('Test error');
      error.stack = 'Error stack trace';

      errorHandler(error, req, res, next);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Test error',
        stack: 'Error stack trace'
      });
    });

    it('should use custom status code if provided', () => {
      const error = new Error('Not found');
      error.status = 404;

      errorHandler(error, req, res, next);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Not found',
        stack: expect.any(String)
      });
    });

    it('should handle errors without message', () => {
      const error = {};

      errorHandler(error, req, res, next);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Internal server error',
        stack: undefined
      });
    });
  });

  it('should log error details', () => {
    const error = new Error('Test error');

    errorHandler(error, req, res, next);

    expect(consoleSpy).toHaveBeenCalledWith('Error occurred:', {
      message: 'Test error',
      stack: expect.any(String),
      path: '/api/v1/test',
      method: 'GET',
      timestamp: expect.any(String)
    });
  });
});
