const mongoose = require('mongoose');

/**
 * Custom operational error carrying an HTTP status code for standardized responses.
 */
class AppError extends Error {
  /**
   * @param {number} statusCode - HTTP status code to send.
   * @param {string} message - Client-facing error message.
   */
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

/**
 * Validates that a route parameter is a valid MongoDB ObjectId.
 * @param {string} id - Raw route parameter.
 * @returns {string} The validated ObjectId string.
 * @throws {AppError} 400 error if the ID is invalid.
 */
function ensureObjectId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, 'Invalid todo ID');
  }
  return id;
}

/**
 * Validates and extracts to-do fields from a request body.
 * @param {unknown} body - Incoming JSON request body.
 * @param {{ requireTitle: boolean, applyDefaults: boolean }} options - Validation mode.
 * @returns {{ title?: string, description?: string, completed?: boolean }} Sanitized fields.
 * @throws {AppError} 400 error on missing or invalid fields.
 */
function extractTodoData(body, { requireTitle, applyDefaults }) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(400, 'Request body must be a JSON object');
  }

  const has = (key) => Object.prototype.hasOwnProperty.call(body, key);
  const data = {};

  if (requireTitle || has('title')) {
    if (typeof body.title !== 'string' || body.title.trim() === '') {
      throw new AppError(400, "'title' is required and must be a non-empty string");
    }
    data.title = body.title.trim();
  }

  if (has('description')) {
    if (typeof body.description !== 'string') {
      throw new AppError(400, "'description' must be a string");
    }
    data.description = body.description.trim();
  } else if (applyDefaults) {
    data.description = '';
  }

  if (has('completed')) {
    if (typeof body.completed !== 'boolean') {
      throw new AppError(400, "'completed' must be a boolean");
    }
    data.completed = body.completed;
  } else if (applyDefaults) {
    data.completed = false;
  }

  if (Object.keys(data).length === 0) {
    throw new AppError(
      400,
      "Provide at least one field to update: 'title', 'description', or 'completed'"
    );
  }

  return data;
}

module.exports = { AppError, ensureObjectId, extractTodoData };
