const { AppError, ERROR_CODES } = require('./errors');

const ALLOWED_QUERY = new Set(['completed', 'search', 'sort', 'limit']);
const SEARCH_MAX = 100;
const LIMIT_MAX = 100;
const SORT_MAP = {
  createdAt: { createdAt: 1 },
  '-createdAt': { createdAt: -1 },
  updatedAt: { updatedAt: 1 },
  '-updatedAt': { updatedAt: -1 },
  title: { title: 1 },
  '-title': { title: -1 }
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Validates query parameters for GET /api/todos and builds safe MongoDB query options. */
function validateListQuery(req, res, next) {
  const query = req.query || {};
  const details = [];
  const filter = {};
  let sort = SORT_MAP['-createdAt'];
  let limit = null;

  for (const [key, val] of Object.entries(query)) {
    if (!ALLOWED_QUERY.has(key)) {
      details.push({ field: key, message: `Unknown query parameter '${key}'` });
    } else if (typeof val !== 'string') {
      details.push({ field: key, message: `Query parameter '${key}' must appear only once` });
    }
  }

  if (typeof query.completed === 'string') {
    if (query.completed === 'true' || query.completed === 'false') {
      filter.completed = query.completed === 'true';
    } else {
      details.push({
        field: 'completed',
        message: "Query parameter 'completed' must be 'true' or 'false'"
      });
    }
  }

  if (typeof query.search === 'string') {
    const term = query.search.trim();
    if (term.length > SEARCH_MAX) {
      details.push({
        field: 'search',
        message: `Query parameter 'search' must be at most ${SEARCH_MAX} characters`
      });
    } else if (term.length > 0) {
      const rx = new RegExp(escapeRegex(term), 'i');
      filter.$or = [{ title: rx }, { description: rx }];
    }
  }

  if (typeof query.sort === 'string') {
    if (Object.prototype.hasOwnProperty.call(SORT_MAP, query.sort)) {
      sort = SORT_MAP[query.sort];
    } else {
      details.push({
        field: 'sort',
        message: `Query parameter 'sort' must be one of: ${Object.keys(SORT_MAP).join(', ')}`
      });
    }
  }

  if (typeof query.limit === 'string') {
    if (!/^\d+$/.test(query.limit) || Number(query.limit) < 1 || Number(query.limit) > LIMIT_MAX) {
      details.push({
        field: 'limit',
        message: `Query parameter 'limit' must be an integer between 1 and ${LIMIT_MAX}`
      });
    } else {
      limit = Number(query.limit);
    }
  }

  if (details.length > 0) {
    const message = details.length === 1
      ? details[0].message
      : `Invalid query parameters (${details.length} errors)`;
    return next(new AppError(400, message, { code: ERROR_CODES.INVALID_QUERY, details }));
  }

  req.todoQuery = { filter, sort, limit };
  return next();
}

module.exports = { validateListQuery, SORT_MAP };
