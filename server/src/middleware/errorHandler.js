// Turns any thrown error into a consistent JSON response.
const { ValidationError, UniqueConstraintError } = require('sequelize');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');

function notFound(req, res, next) {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof UniqueConstraintError) {
    return res.status(409).json({
      message: 'This record already exists',
      details: err.errors.map((e) => ({ field: e.path, message: `${e.path} is already in use` })),
    });
  }
  if (err instanceof ValidationError) {
    return res.status(400).json({
      message: 'Please check the highlighted fields',
      details: err.errors.map((e) => ({ field: e.path, message: e.message })),
    });
  }
  if (err instanceof ApiError) {
    return res.status(err.status).json({ message: err.message, details: err.details });
  }

  console.error(err);
  return res.status(500).json({
    message: 'Something went wrong on the server',
    ...(env.nodeEnv === 'development' && { error: err.message }),
  });
}

module.exports = { notFound, errorHandler };
