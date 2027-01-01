require('dotenv').config();
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const Todo = require('./models/Todo');
const { AppError, ERROR_CODES, notFoundHandler, errorHandler } = require('./utils/errors');
const { requireJsonContentType, validateObjectIdParam, validateTodoBody } = require('./utils/validators');
const { validateListQuery } = require('./utils/queryValidator');

const app = express();
const PORT = process.env.PORT || 3000;
const URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/skillpilot_day8';
const OPTS = { returnDocument: 'after', runValidators: true };
const notFound = () => new AppError(404, 'Todo not found', { code: ERROR_CODES.NOT_FOUND });
const postMw = [requireJsonContentType, validateTodoBody({ requireTitle: true, applyDefaults: true })];
const putMw = [validateObjectIdParam, ...postMw];
const patchMw = [validateObjectIdParam, requireJsonContentType, validateTodoBody({ requireTitle: false, applyDefaults: false })];

app.use(express.json({ limit: '16kb' }));
app.use(express.static(path.join(__dirname, 'public')));

/** GET /api - API metadata. */
app.get('/api', (req, res) => res.json({
  name: 'To-Do List API', version: '2.1.0', database: 'MongoDB (Mongoose)',
  endpoints: ['GET /api/todos?completed&search&sort&limit', 'GET/PUT/PATCH/DELETE /api/todos/:id', 'POST /api/todos']
}));

/** GET /api/todos - List todos with validated filter/search/sort/limit. */
app.get('/api/todos', validateListQuery, async (req, res, next) => {
  try {
    const { filter, sort, limit } = req.todoQuery;
    let q = Todo.find(filter).sort(sort);
    if (limit !== null) q = q.limit(limit);
    res.json(await q);
  } catch (err) { next(err); }
});

/** GET /api/todos/:id - Fetch one todo. */
app.get('/api/todos/:id', validateObjectIdParam, async (req, res, next) => {
  try {
    const todo = await Todo.findById(req.params.id);
    return todo ? res.json(todo) : next(notFound());
  } catch (err) { return next(err); }
});

/** POST /api/todos - Create a todo. */
app.post('/api/todos', postMw, async (req, res, next) => {
  try { res.status(201).json(await Todo.create(req.validatedTodo)); } catch (err) { next(err); }
});

/** PUT /api/todos/:id - Replace a todo. */
app.put('/api/todos/:id', putMw, async (req, res, next) => {
  try {
    const todo = await Todo.findByIdAndUpdate(req.params.id, req.validatedTodo, OPTS);
    return todo ? res.json(todo) : next(notFound());
  } catch (err) { return next(err); }
});

/** PATCH /api/todos/:id - Partially update a todo. */
app.patch('/api/todos/:id', patchMw, async (req, res, next) => {
  try {
    const todo = await Todo.findByIdAndUpdate(req.params.id, req.validatedTodo, OPTS);
    return todo ? res.json(todo) : next(notFound());
  } catch (err) { return next(err); }
});

/** DELETE /api/todos/:id - Delete a todo. */
app.delete('/api/todos/:id', validateObjectIdParam, async (req, res, next) => {
  try {
    const deleted = await Todo.findByIdAndDelete(req.params.id);
    return deleted ? res.json({ message: 'Todo deleted', deleted }) : next(notFound());
  } catch (err) { return next(err); }
});

app.use(notFoundHandler);
app.use(errorHandler);

/** Connects to MongoDB and starts listening. */
async function startServer() {
  await mongoose.connect(URI);
  return app.listen(PORT, () => console.log(`To-Do API listening on http://localhost:${PORT}`));
}

if (require.main === module) {
  startServer().catch((err) => { console.error(err.message); process.exit(1); });
}

module.exports = { app, startServer };
