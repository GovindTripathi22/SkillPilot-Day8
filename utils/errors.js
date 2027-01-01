const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_ID: 'INVALID_ID',
  INVALID_JSON: 'INVALID_JSON',
  INVALID_QUERY: 'INVALID_QUERY',
  PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE',
  UNSUPPORTED_MEDIA_TYPE: 'UNSUPPORTED_MEDIA_TYPE',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  DATABASE_ERROR: 'DATABASE_ERROR',
  INTERNAL_ERROR: 'INTERNAL_ERROR'
};

/**
 * Custom operational error carrying HTTP status, machine-readable code, and field details.
 */
class AppError extends Error {
  constructor(statusCode, message, { code = ERROR_CODES.INTERNAL_ERROR, details = [] } = {}) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

/** Formats any thrown error into a standardized AppError instance. */
function normalizeError(err) {
  if (err instanceof AppError) return err;
  if (err.type === 'entity.parse.failed') {
    return new AppError(400, 'Invalid JSON body', { code: ERROR_CODES.INVALID_JSON });
  }
  if (err.type === 'entity.too.large') {
    return new AppError(413, 'Request body exceeds 16KB limit', {
      code: ERROR_CODES.PAYLOAD_TOO_LARGE
    });
  }
  if (err.name === 'CastError') {
    return new AppError(400, 'Invalid todo ID format', {
      code: ERROR_CODES.INVALID_ID,
      details: [{ field: err.path || 'id', message: 'Must be a 24-character hex ObjectId' }]
    });
  }
  if (err.name === 'ValidationError' && err.errors) {
    const details = Object.entries(err.errors).map(([field, e]) => ({
      field,
      message: e.message
    }));
    const message = details.length === 1
      ? details[0].message
      : `Validation failed on: ${details.map((d) => d.field).join(', ')}`;
    return new AppError(400, message, { code: ERROR_CODES.VALIDATION_ERROR, details });
  }
  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern || {});
    return new AppError(409, 'Duplicate resource conflict', {
      code: ERROR_CODES.CONFLICT,
      details: fields.map((field) => ({ field, message: `'${field}' must be unique` }))
    });
  }
  if (
    err.name === 'MongoServerError' ||
    err.name === 'MongoNetworkError' ||
    err.name === 'MongooseServerSelectionError'
  ) {
    return new AppError(503, 'Database unavailable', { code: ERROR_CODES.DATABASE_ERROR });
  }
  return new AppError(500, 'Internal server error', { code: ERROR_CODES.INTERNAL_ERROR });
}

/** Forwards unmatched routes as standardized 404 AppErrors. */
function notFoundHandler(req, res, next) {
  next(
    new AppError(404, 'Route not found', {
      code: ERROR_CODES.NOT_FOUND,
      details: [{ field: 'path', message: `Cannot ${req.method} ${req.originalUrl}` }]
    })
  );
}

/** Express error-handling middleware returning standardized JSON error envelopes. */
function errorHandler(err, req, res, _next) {
  const normalized = normalizeError(err);
  if (normalized.statusCode >= 500) console.error(err);
  res.status(normalized.statusCode).json({
    error: {
      status: normalized.statusCode,
      code: normalized.code,
      message: normalized.message,
      details: normalized.details,
      path: req.originalUrl,
      timestamp: new Date().toISOString()
    }
  });
}

module.exports = { ERROR_CODES, AppError, normalizeError, notFoundHandler, errorHandler };
