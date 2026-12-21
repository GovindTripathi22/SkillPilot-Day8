# SkillPilot Day 8 - To-Do List CRUD API

A RESTful to-do list API built with **Express.js** supporting full CRUD operations.

> Data is stored in memory and resets whenever the server restarts.

## Run Locally

```bash
npm install
npm start
```

The server listens on `http://localhost:3000` (or `PORT` env variable).

## Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/` | API overview and endpoint list |
| `GET` | `/api/todos` | List all to-dos (supports `?completed=true\|false`) |
| `GET` | `/api/todos/:id` | Get a single to-do by ID |
| `POST` | `/api/todos` | Create a new to-do |
| `PUT` | `/api/todos/:id` | Replace an existing to-do |
| `PATCH` | `/api/todos/:id` | Partially update a to-do |
| `DELETE` | `/api/todos/:id` | Delete a to-do |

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

### Replace (`PUT /api/todos/1`)

```bash
curl -X PUT http://localhost:3000/api/todos/1 \
  -H "Content-Type: application/json" \
  -d '{"title":"Buy groceries","description":"Milk, eggs, bread","completed":true}'
```

### Partial Update (`PATCH /api/todos/1`)

```bash
curl -X PATCH http://localhost:3000/api/todos/1 \
  -H "Content-Type: application/json" \
  -d '{"completed":true}'
```

### Delete (`DELETE /api/todos/1`)

```bash
curl -X DELETE http://localhost:3000/api/todos/1
```
