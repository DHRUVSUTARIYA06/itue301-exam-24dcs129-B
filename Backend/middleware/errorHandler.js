import { AppError } from '../utils/AppError.js';

export function notFoundHandler(req, res, _next) {
  res.status(404).json({
    status: 'error',
    statusCode: 404,
    error: `Route ${req.originalUrl} not found.`,
  });
}

export function globalErrorHandler(err, _req, res, _next) {
  let statusCode = err instanceof AppError ? err.statusCode : err.status || 500;
  let message = err instanceof AppError ? err.message : 'Internal server error.';

  if (err?.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path || 'identifier'} format.`;
  } else if (err?.name === 'ValidationError') {
    statusCode = 400;
    const messages = Object.values(err.errors || {}).map((item) => item.message);
    message = messages.length > 0 ? messages.join(' ') : 'Validation failed.';
  } else if (err?.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0];
    message =
      field === 'email'
        ? 'An account with this email already exists.'
        : 'Resource conflict: duplicate record.';
  } else if (err?.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token.';
  } else if (err?.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token has expired. Please log in again.';
  } else if (err?.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Malformed JSON request body.';
  } else if (err?.name === 'MulterError') {
    statusCode = 400;
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Image size must not exceed 5 MB.'
        : err.message || 'File upload failed.';
  }

  if (statusCode >= 500) {
    console.error('[Server Error]', err?.message || err);
    message = 'Internal server error.';
  }

  res.status(statusCode).json({
    status: 'error',
    statusCode,
    error: message,
  });
}
