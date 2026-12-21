const mongoose = require('mongoose');

/**
 * Mongoose schema defining a to-do item persisted in MongoDB.
 */
const todoSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "'title' is required"],
      trim: true,
      minlength: [1, "'title' must be a non-empty string"]
    },
    description: {
      type: String,
      default: '',
      trim: true
    },
    completed: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Todo', todoSchema);
