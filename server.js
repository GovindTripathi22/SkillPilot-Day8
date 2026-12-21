const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

let nextId = 3;
const todos = [
  {
    id: 1,
    title: 'Learn Express.js routing',
    description: 'Practice GET, POST, PUT, PATCH, and DELETE handlers.',
    completed: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 2,
    title: 'Test CRUD endpoints',
    description: 'Verify create, read, update, and delete responses.',
    completed: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

function parseId(rawId) {
  if (!/^\d+$/.test(rawId)) return null;
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  return id;
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

app.get('/', (req, res) => {
  res.json({
    name: 'To-Do List API',
    version: '1.0.0',
    endpoints: {
      list: 'GET /api/todos',
      filterByStatus: 'GET /api/todos?completed=true|false',
      getOne: 'GET /api/todos/:id',
      create: 'POST /api/todos',
      replace: 'PUT /api/todos/:id',
      update: 'PATCH /api/todos/:id',
      remove: 'DELETE /api/todos/:id'
    }
  });
});

app.get('/api/todos', (req, res) => {
  const { completed } = req.query;

  if (completed === undefined) {
    return res.json(todos);
  }

  if (completed !== 'true' && completed !== 'false') {
    return res.status(400).json({
      error: "Query parameter 'completed' must be 'true' or 'false'"
    });
  }

  const target = completed === 'true';
  return res.json(todos.filter((todo) => todo.completed === target));
});

app.get('/api/todos/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: 'Invalid todo ID' });
  }

  const todo = todos.find((item) => item.id === id);
  if (!todo) {
    return res.status(404).json({ error: 'Todo not found' });
  }

  return res.json(todo);
});

app.post('/api/todos', (req, res) => {
  if (!isPlainObject(req.body)) {
    return res.status(400).json({ error: 'Request body must be a JSON object' });
  }

  const { title, description = '', completed = false } = req.body;

  if (typeof title !== 'string' || title.trim() === '') {
    return res.status(400).json({ error: "'title' is required and must be a non-empty string" });
  }

  if (typeof description !== 'string') {
    return res.status(400).json({ error: "'description' must be a string" });
  }

  if (typeof completed !== 'boolean') {
    return res.status(400).json({ error: "'completed' must be a boolean" });
  }

  const now = new Date().toISOString();
  const todo = {
    id: nextId++,
    title: title.trim(),
    description: description.trim(),
    completed,
    createdAt: now,
    updatedAt: now
  };

  todos.push(todo);
  return res.status(201).json(todo);
});

app.put('/api/todos/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: 'Invalid todo ID' });
  }

  const todo = todos.find((item) => item.id === id);
  if (!todo) {
    return res.status(404).json({ error: 'Todo not found' });
  }

  if (!isPlainObject(req.body)) {
    return res.status(400).json({ error: 'Request body must be a JSON object' });
  }

  const { title, description = '', completed = false } = req.body;

  if (typeof title !== 'string' || title.trim() === '') {
    return res.status(400).json({ error: "'title' is required and must be a non-empty string" });
  }

  if (typeof description !== 'string') {
    return res.status(400).json({ error: "'description' must be a string" });
  }

  if (typeof completed !== 'boolean') {
    return res.status(400).json({ error: "'completed' must be a boolean" });
  }

  todo.title = title.trim();
  todo.description = description.trim();
  todo.completed = completed;
  todo.updatedAt = new Date().toISOString();

  return res.json(todo);
});

app.patch('/api/todos/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: 'Invalid todo ID' });
  }

  const todo = todos.find((item) => item.id === id);
  if (!todo) {
    return res.status(404).json({ error: 'Todo not found' });
  }

  if (!isPlainObject(req.body)) {
    return res.status(400).json({ error: 'Request body must be a JSON object' });
  }

  const hasTitle = Object.prototype.hasOwnProperty.call(req.body, 'title');
  const hasDescription = Object.prototype.hasOwnProperty.call(req.body, 'description');
  const hasCompleted = Object.prototype.hasOwnProperty.call(req.body, 'completed');

  if (!hasTitle && !hasDescription && !hasCompleted) {
    return res.status(400).json({
      error: "Provide at least one field to update: 'title', 'description', or 'completed'"
    });
  }

  if (hasTitle && (typeof req.body.title !== 'string' || req.body.title.trim() === '')) {
    return res.status(400).json({ error: "'title' must be a non-empty string" });
  }

  if (hasDescription && typeof req.body.description !== 'string') {
    return res.status(400).json({ error: "'description' must be a string" });
  }

  if (hasCompleted && typeof req.body.completed !== 'boolean') {
    return res.status(400).json({ error: "'completed' must be a boolean" });
  }

  if (hasTitle) todo.title = req.body.title.trim();
  if (hasDescription) todo.description = req.body.description.trim();
  if (hasCompleted) todo.completed = req.body.completed;
  todo.updatedAt = new Date().toISOString();

  return res.json(todo);
});

app.delete('/api/todos/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: 'Invalid todo ID' });
  }

  const index = todos.findIndex((item) => item.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Todo not found' });
  }

  const [deleted] = todos.splice(index, 1);
  return res.json({ message: 'Todo deleted', deleted });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }

  console.error(err);
  return res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`To-Do API server running at http://localhost:${PORT}`);
});
