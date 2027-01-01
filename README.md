# SkillPilot Day 8 - To-Do List CRUD API

RESTful to-do list API built with **Express.js** and **MongoDB** (**Mongoose**) with comprehensive request validation, standardized error responses, and a responsive Web UI.

## Structure

- `server.js` — Express app, MongoDB connection, CRUD routes, and middleware wiring
- `models/Todo.js` — Mongoose `Todo` schema (`title` 1–120 chars, `description` ≤1000 chars, `completed`, `timestamps`)
- `utils/errors.js` — `ERROR_CODES`, `AppError`, `normalizeError`, `notFoundHandler`, and `errorHandler`
- `utils/validators.js` — `requireJsonContentType`, `validateObjectIdParam`, and `validateTodoBody`
- `utils/queryValidator.js` — `validateListQuery` (`completed`, `search`, `sort`, `limit`)
- `public/index.html`, `public/style.css`, `public/app.js` — Responsive To-Do Web UI wired to `/api/todos`

## Setup & Run

1. `npm install`
2. Copy `.env.example` to `.env` and set `MONGODB_URI` (local MongoDB or Atlas).
3. `npm start` (listens on `http://localhost:3000`).

## Endpoints

- `GET /` — To-Do Web UI
- `GET /api` — API metadata
- `GET /api/todos` — List todos; supports `?completed=true|false`, `?search=<text>` (≤100 chars), `?sort=createdAt|-createdAt|updatedAt|-updatedAt|title|-title`, `?limit=1..100`
- `GET /api/todos/:id` — Get one todo (strict 24-char hex ObjectId)
- `POST /api/todos` — Create todo (`201`)
- `PUT /api/todos/:id` — Replace todo (`200`)
- `PATCH /api/todos/:id` — Partial update (`200`)
- `DELETE /api/todos/:id` — Delete todo (`200`)

## Validation Rules

- Request body must be a JSON object (`Content-Type: application/json`, max `16kb`).
- Unknown body fields and unknown/repeated query parameters are rejected.
- `title`: required on `POST`/`PUT`, string, trimmed length `1–120`, no control chars.
- `description`: optional string, trimmed length `≤1000`, no invalid control chars.
- `completed`: optional strict boolean.
- `PATCH` requires at least one allowed field.
- Multiple violations are aggregated in `error.details`.

## Standardized Error Format

```json
{
  "error": {
    "status": 400,
    "code": "VALIDATION_ERROR",
    "message": "Validation failed (2 errors)",
    "details": [
      { "field": "title", "message": "'title' must be between 1 and 120 characters" },
      { "field": "completed", "message": "'completed' must be a boolean" }
    ],
    "path": "/api/todos",
    "timestamp": "2027-01-01T00:00:00.000Z"
  }
}
```

Error codes: `VALIDATION_ERROR` (`400`), `INVALID_ID` (`400`), `INVALID_JSON` (`400`), `INVALID_QUERY` (`400`), `NOT_FOUND` (`404`), `CONFLICT` (`409`), `PAYLOAD_TOO_LARGE` (`413`), `UNSUPPORTED_MEDIA_TYPE` (`415`), `DATABASE_ERROR` (`503`), `INTERNAL_ERROR` (`500`).
