'use strict';

const asyncHandler = require('../asyncHandler');

describe('asyncHandler', () => {
  let req;
  let res;
  let next;

  beforeEach(() => {
    req = {};
    res = {};
    next = jest.fn();
  });

  it('should call handler function with req and res', async () => {
    const handler = jest.fn().mockResolvedValue(undefined);

    await asyncHandler(handler)(req, res, next);

    expect(handler).toHaveBeenCalledWith(req, res, next);
    expect(next).not.toHaveBeenCalled();
  });

  it('should pass errors to next middleware', async () => {
    const error = new Error('Test error');
    const handler = jest.fn().mockRejectedValue(error);

    await asyncHandler(handler)(req, res, next);

    expect(handler).toHaveBeenCalledWith(req, res, next);
    expect(next).toHaveBeenCalledWith(error);
  });

  it('should handle non-error rejections', async () => {
    const rejection = 'String rejection';
    const handler = jest.fn().mockRejectedValue(rejection);

    await asyncHandler(handler)(req, res, next);

    expect(next).toHaveBeenCalledWith(rejection);
  });
});
