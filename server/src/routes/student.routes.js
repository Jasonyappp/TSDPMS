// /api/students: student lookup for the Record Offence form (UC06).
const { Router } = require('express');
const { query } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const { ROLES } = require('../constants/enums');
const controller = require('../controllers/offence.controller');

const router = Router();

router.get(
  '/',
  authenticate,
  authorize(ROLES.STAFF, ROLES.GUARD),
  validate([
    query('id').optional({ values: 'falsy' }).isString().trim().isLength({ max: 10 }).withMessage('Invalid Student ID'),
    query('plate').optional({ values: 'falsy' }).isString().trim().isLength({ max: 15 }).withMessage('Invalid plate number'),
    query('id')
      .custom((id, { req }) => Boolean(id || req.query.plate))
      .withMessage('Enter a Student ID or a vehicle plate number'),
  ]),
  controller.findStudent
);

module.exports = router;
