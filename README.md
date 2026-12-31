# SkillPilot Day 8 - To-Do List CRUD API

A RESTful to-do list API built with **Express.js** and **MongoDB** (**Mongoose**) supporting full CRUD operations, JSDoc-documented handlers, and centralized JSON error handling.

## Project Structure

- `server.js` — Express app, static UI hosting, MongoDB connection, CRUD routes, and centralized error middleware
- `public/index.html`, `public/style.css`, `public/app.js` — Responsive To-Do UI wired to `/api/todos` (create, edit, toggle, search, filter, delete, light/dark mode)
- `models/Todo.js` — Mongoose `Todo` schema (`title`, `description`, `completed`, `timestamps`)
- `utils/helpers.js` — `AppError`, `ensureObjectId`, and `extractTodoData` validation helpers
- `.env.example` — Environment variable template

## Setup & Run Locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure environment variables by copying `.env.example` to `.env` (and ensure MongoDB is running locally or provide a MongoDB Atlas URI):

   ```bash
   PORT=3000
   MONGODB_URI=mongodb://127.0.0.1:27017/skillpilot_day8
   ```

3. Start the server:

   ```bash
   npm start
   ```

## Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/` | Interactive To-Do Web UI (`public/index.html`) |
| `GET` | `/api` | API overview and endpoint list |
| `GET` | `/api/todos` | List all to-dos (supports `?completed=true\|false`) |
| `GET` | `/api/todos/:id` | Get a single to-do by MongoDB ObjectId |
| `POST` | `/api/todos` | Create a new to-do (`201`) |
| `PUT` | `/api/todos/:id` | Replace an existing to-do |
| `PATCH` | `/api/todos/:id` | Partially update a to-do |
| `DELETE` | `/api/todos/:id` | Delete a to-do |

## Standardized Error Format

All errors flow through `next(err)` into the centralized Express error-handling middleware:

```json
{
  "error": {
    "status": 400,
    "message": "Invalid todo ID"
  }
}
```

## Examples

### Create (`POST /api/todos`)

```bash
curl -X POST http://localhost:3000/api/todos \
  -H "Content-Type: application/json" \
  -d '{"title":"Buy groceries","description":"Milk and eggs"}'
```

### List (`GET /api/todos`)

```bash
curl http://localhost:3000/api/todos
curl "http://localhost:3000/api/todos?completed=false"
```

### Replace (`PUT /api/todos/<id>`)

```bash
curl -X PUT http://localhost:3000/api/todos/<id> \
  -H "Content-Type: application/json" \
  -d '{"title":"Buy groceries","description":"Milk, eggs, bread","completed":true}'
```

### Partial Update (`PATCH /api/todos/<id>`)

```bash
curl -X PATCH http://localhost:3000/api/todos/<id> \
  -H "Content-Type: application/json" \
  -d '{"completed":true}'
```

### Delete (`DELETE /api/todos/<id>`)

```bash
curl -X DELETE http://localhost:3000/api/todos/<id>
```
