// Runs express-validator rules and returns a 400 with the field errors.
const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

function validate(rules) {
  return [
    ...rules,
    (req, res, next) => {
      const result = validationResult(req);
      if (!result.isEmpty()) {
        const details = result.array().map((e) => ({ field: e.path, message: e.msg }));
        throw ApiError.badRequest('Please check the highlighted fields', details);
      }
      next();
    },
  ];
}

module.exports = validate;
