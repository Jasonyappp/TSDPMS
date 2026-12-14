// /api/offences: UC06 Record Offence, UC04 Update Offence Record, and the
// Offence Records search (Table 4.2).
const { Router } = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const { ROLES, PENALTY_TYPE, PENALTY_STATUS, OFFENCE_STATUS } = require('../constants/enums');
const controller = require('../controllers/offence.controller');

const { ADMIN, STAFF, GUARD } = ROLES;
const router = Router();
router.use(authenticate);

const idParam = param('id').isInt({ min: 1 }).withMessage('Invalid offence ID').toInt();
const isFine = (value, { req }) => req.body.penalty_type === 'FINE';

const text = (field, label, max) =>
  body(field)
    .isString().withMessage(`${label} is required`).bail()
    .trim().notEmpty().withMessage(`${label} is required`).bail()
    .isLength({ max }).withMessage(`${label} must be at most ${max} characters`);

// Fields shared by recording and updating an offence.
const detailRules = [
  body('category_id').isInt({ min: 1 }).withMessage('Select an offence category').toInt(),
  body('offence_date').isISO8601({ strict: true }).withMessage('Enter a valid date').bail()
    .matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Enter a valid date'),
  body('offence_time').matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/).withMessage('Enter a valid time'),
  text('location', 'Location', 100),
  body('course_code').optional({ values: 'falsy' }).isString().trim().toUpperCase()
    .matches(/^[A-Z0-9]{1,10}$/).withMessage('Course code may only contain letters and digits (e.g. BACS3403)'),
  text('description', 'Description', 2000),
  body('vehicle_plate_no').optional({ values: 'falsy' }).isString().trim()
    .isLength({ max: 15 }).withMessage('Plate number must be at most 15 characters'),
  body('is_clamped').optional().isBoolean({ strict: true }).withMessage('Clamped must be true or false'),
  body('penalty_type').isIn(PENALTY_TYPE).withMessage('Select a penalty type'),
  body('penalty_amount').if(isFine)
    .isFloat({ min: 0.01, max: 99999.99 }).withMessage('Fine amount must be between RM 0.01 and RM 99,999.99').bail()
    .custom((v) => /^\d+(\.\d{1,2})?$/.test(String(v))).withMessage('Fine amount can have at most 2 decimal places')
    .toFloat(),
  body('due_date').optional({ values: 'falsy' }).isISO8601({ strict: true }).withMessage('Enter a valid due date')
    .custom((due, { req }) => due >= req.body.offence_date).withMessage('The due date cannot be before the offence date'),
];

router.get(
  '/',
  authorize(ADMIN, STAFF, GUARD),
  validate([
    query('search').optional().isString().trim().isLength({ max: 100 }),
    query('category_id').optional({ values: 'falsy' }).isInt({ min: 1 }).toInt(),
    query('offence_status').optional({ values: 'falsy' }).isIn(OFFENCE_STATUS),
    query('penalty_status').optional({ values: 'falsy' }).isIn(PENALTY_STATUS),
    query('semester').optional({ values: 'falsy' }).isString().isLength({ max: 15 }),
    query('date_from').optional({ values: 'falsy' }).isISO8601({ strict: true }),
    query('date_to').optional({ values: 'falsy' }).isISO8601({ strict: true }),
    query('pending').optional({ values: 'falsy' }).isBoolean().toBoolean(),
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('pageSize').optional().isInt({ min: 1, max: 100 }).toInt(),
  ]),
  controller.list
);

// Before '/:id', so "semesters" is not read as an ID.
router.get('/semesters', authorize(ADMIN, STAFF, GUARD), controller.semesters);

router.get('/:id', authorize(ADMIN, STAFF, GUARD), validate([idParam]), controller.get);

router.get('/:id/history', authorize(ADMIN, STAFF, GUARD), validate([idParam]), controller.history);

router.post(
  '/',
  authorize(STAFF, GUARD),
  validate([
    body('student_id').optional({ values: 'falsy' }).isString().trim().toUpperCase().isLength({ max: 10 }),
    ...detailRules,
  ]),
  controller.create
);

router.put(
  '/:id',
  authorize(ADMIN, STAFF),
  validate([
    idParam,
    ...detailRules,
    body('penalty_status').optional({ values: 'falsy' }).isIn(['UNPAID', 'WAIVED', 'PAID', 'NOT_APPLICABLE']).withMessage('Invalid penalty status'),
    body('offence_status').optional({ values: 'falsy' }).isIn(OFFENCE_STATUS).withMessage('Invalid offence status'),
    text('update_remarks', 'Reason for the change', 255),
  ]),
  controller.update
);

module.exports = router;
