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
      minlength: [1, "'title' must be between 1 and 120 characters"],
      maxlength: [120, "'title' must be between 1 and 120 characters"]
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [1000, "'description' must be at most 1000 characters"]
    },
    completed: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Todo', todoSchema);
