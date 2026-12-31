require('dotenv').config();
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const Todo = require('./models/Todo');
const { AppError, ensureObjectId, extractTodoData } = require('./utils/helpers');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/skillpilot_day8';
const UPDATE_OPTS = { returnDocument: 'after', runValidators: true };

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

/** GET /api - Returns API metadata and available endpoints. */
app.get('/api', (req, res) => {
  res.json({
    name: 'To-Do List API',
    version: '2.0.0',
    database: 'MongoDB (Mongoose)',
    endpoints: [
      'GET /api/todos',
      'GET /api/todos?completed=true|false',
      'GET /api/todos/:id',
      'POST /api/todos',
      'PUT /api/todos/:id',
      'PATCH /api/todos/:id',
      'DELETE /api/todos/:id'
    ]
  });
});

/** GET /api/todos - Lists todos, optionally filtered by ?completed=true|false. */
app.get('/api/todos', async (req, res, next) => {
  try {
    const { completed } = req.query;
    const filter = {};
    if (completed !== undefined) {
      if (completed !== 'true' && completed !== 'false') {
        return next(new AppError(400, "Query parameter 'completed' must be 'true' or 'false'"));
      }
      filter.completed = completed === 'true';
    }
    res.json(await Todo.find(filter).sort({ createdAt: -1 }));
  } catch (err) {
    next(err);
  }
});

/** GET /api/todos/:id - Fetches a single todo by MongoDB ObjectId. */
app.get('/api/todos/:id', async (req, res, next) => {
  try {
    const todo = await Todo.findById(ensureObjectId(req.params.id));
    if (!todo) return next(new AppError(404, 'Todo not found'));
    res.json(todo);
  } catch (err) {
    next(err);
  }
});

/** POST /api/todos - Creates a new todo document. */
app.post('/api/todos', async (req, res, next) => {
  try {
    const data = extractTodoData(req.body, { requireTitle: true, applyDefaults: true });
    res.status(201).json(await Todo.create(data));
  } catch (err) {
    next(err);
  }
});

/** PUT /api/todos/:id - Replaces an existing todo document. */
app.put('/api/todos/:id', async (req, res, next) => {
  try {
    const id = ensureObjectId(req.params.id);
    const data = extractTodoData(req.body, { requireTitle: true, applyDefaults: true });
    const todo = await Todo.findByIdAndUpdate(id, data, UPDATE_OPTS);
    if (!todo) return next(new AppError(404, 'Todo not found'));
    res.json(todo);
  } catch (err) {
    next(err);
  }
});

/** PATCH /api/todos/:id - Partially updates one or more fields of a todo. */
app.patch('/api/todos/:id', async (req, res, next) => {
  try {
    const id = ensureObjectId(req.params.id);
    const data = extractTodoData(req.body, { requireTitle: false, applyDefaults: false });
    const todo = await Todo.findByIdAndUpdate(id, data, UPDATE_OPTS);
    if (!todo) return next(new AppError(404, 'Todo not found'));
    res.json(todo);
  } catch (err) {
    next(err);
  }
});

/** DELETE /api/todos/:id - Deletes a todo document by ObjectId. */
app.delete('/api/todos/:id', async (req, res, next) => {
  try {
    const deleted = await Todo.findByIdAndDelete(ensureObjectId(req.params.id));
    if (!deleted) return next(new AppError(404, 'Todo not found'));
    res.json({ message: 'Todo deleted', deleted });
  } catch (err) {
    next(err);
  }
});

/** Catch-all middleware forwarding unmatched routes as 404 errors. */
app.use((req, res, next) => next(new AppError(404, 'Route not found')));

/** Centralized error-handling middleware returning standardized JSON errors. */
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') err = new AppError(400, 'Invalid JSON body');
  else if (err.name === 'CastError') err = new AppError(400, 'Invalid todo ID');
  else if (err.name === 'ValidationError') {
    const msg = Object.values(err.errors).map((e) => e.message).join('; ');
    err = new AppError(400, msg || 'Validation failed');
  }

  const status = err.statusCode || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    error: { status, message: status >= 500 ? 'Internal server error' : err.message }
  });
});

/** Connects to MongoDB and starts the HTTP server. */
async function startServer() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');
  return app.listen(PORT, () => console.log(`To-Do API listening on http://localhost:${PORT}`));
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
}

module.exports = { app, startServer };
