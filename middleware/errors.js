import { HttpError } from '../utils/httpError.js';

export function notFound(_req, _res, next) {
  next(new HttpError(404, 'Route not found'));
}

export function errorHandler(error, _req, res, _next) {
  const statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;
  if (statusCode >= 500) console.error(error);
  res.status(statusCode).json({
    error: statusCode >= 500 ? 'Internal server error' : error.message,
    ...(error.details ? { details: error.details } : {}),
  });
}
