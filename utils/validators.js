const mongoose = require('mongoose');
const { AppError, ERROR_CODES } = require('./errors');

const ALLOWED_FIELDS = new Set(['title', 'description', 'completed']);
const OBJECT_ID_RE = /^[a-fA-F0-9]{24}$/;
// eslint-disable-next-line no-control-regex
const TITLE_CTRL_RE = /[\x00-\x1F\x7F]/;
// eslint-disable-next-line no-control-regex
const DESC_CTRL_RE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/;

function err400(details) {
  const msg = details.length === 1 ? details[0].message : `Validation failed (${details.length} errors)`;
  return new AppError(400, msg, { code: ERROR_CODES.VALIDATION_ERROR, details });
}

function checkText(val, field, min, max, ctrlRe) {
  if (typeof val !== 'string') return { error: `'${field}' must be a string` };
  const t = val.trim();
  if (t.length < min || t.length > max) {
    return { error: min ? `'${field}' must be ${min}-${max} chars` : `'${field}' max ${max} chars` };
  }
  return ctrlRe.test(t) ? { error: `'${field}' has invalid control chars` } : { value: t };
}

/** Rejects non-JSON Content-Type headers on write requests. */
function requireJsonContentType(req, res, next) {
  const ct = req.headers['content-type'];
  if (ct && !req.is('application/json')) {
    return next(new AppError(415, "Content-Type must be 'application/json'", {
      code: ERROR_CODES.UNSUPPORTED_MEDIA_TYPE,
      details: [{ field: 'content-type', message: `Unsupported: ${ct}` }]
    }));
  }
  return next();
}

/** Validates :id is a strict 24-char hex MongoDB ObjectId. */
function validateObjectIdParam(req, res, next) {
  const { id } = req.params;
  if (!OBJECT_ID_RE.test(id) || !mongoose.isValidObjectId(id)) {
    return next(new AppError(400, 'Invalid todo ID format', {
      code: ERROR_CODES.INVALID_ID,
      details: [{ field: 'id', message: 'Must be a 24-char hex ObjectId' }]
    }));
  }
  return next();
}

/** Validates and sanitizes todo request bodies, aggregating all field errors. */
function validateTodoBody({ requireTitle, applyDefaults }) {
  return (req, res, next) => {
    const body = req.body;
    if (body === null || typeof body !== 'object' || Array.isArray(body)) {
      return next(err400([{ field: 'body', message: 'Body must be a JSON object' }]));
    }
    const details = [];
    const data = {};
    const has = (k) => Object.prototype.hasOwnProperty.call(body, k);

    for (const k of Object.keys(body)) {
      if (!ALLOWED_FIELDS.has(k)) details.push({ field: k, message: `Unknown field '${k}'` });
    }
    if (requireTitle || has('title')) {
      const r = checkText(body.title, 'title', 1, 120, TITLE_CTRL_RE);
      if (r.error) details.push({ field: 'title', message: r.error }); else data.title = r.value;
    }
    if (has('description')) {
      const r = checkText(body.description, 'description', 0, 1000, DESC_CTRL_RE);
      if (r.error) details.push({ field: 'description', message: r.error }); else data.description = r.value;
    } else if (applyDefaults) data.description = '';

    if (has('completed')) {
      if (typeof body.completed !== 'boolean') details.push({ field: 'completed', message: "'completed' must be boolean" });
      else data.completed = body.completed;
    } else if (applyDefaults) data.completed = false;

    if (!requireTitle && !has('title') && !has('description') && !has('completed')) {
      details.push({ field: 'body', message: "Provide 'title', 'description', or 'completed'" });
    }
    if (details.length) return next(err400(details));
    req.validatedTodo = data;
    return next();
  };
}

module.exports = { requireJsonContentType, validateObjectIdParam, validateTodoBody };
