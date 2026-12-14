// /api/users: UC02 Manage User Accounts & Roles. Administrator only (Table 4.3).
const { Router } = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const { ROLES, ROLE_LIST, USER_STATUS } = require('../constants/enums');
const { FACULTY_CODES, DEPARTMENT_CODES } = require('../constants/organisation');
const { programmesOf } = require('../constants/programmes');
const controller = require('../controllers/user.controller');

const router = Router();
router.use(authenticate, authorize(ROLES.ADMIN));

const idParam = param('id').isInt({ min: 1 }).withMessage('Invalid user ID').toInt();

const isStudent = (value, { req }) => req.body.role === ROLES.STUDENT;
const isStaff = (value, { req }) => req.body.role === ROLES.STAFF || req.body.role === ROLES.GUARD;

// A required text field. `when` skips the field unless it applies (for
// example, student fields only when the role is Student); it must come
// first in the chain, because .if() only guards the checks after it.
const text = (field, label, max, when) =>
  (when ? body(field).if(when) : body(field))
    .isString().withMessage(`${label} is required`).bail()
    .trim().notEmpty().withMessage(`${label} is required`).bail()
    .isLength({ max }).withMessage(`${label} must be at most ${max} characters`);

// Rules shared by create and update. `withIds` adds the Student/Staff ID,
// which can only be set when the account is created.
function accountRules({ withIds }) {
  const rules = [
    text('full_name', 'Full name', 100),
    body('email')
      .isString().withMessage('Email is required').bail()
      .trim().isEmail().withMessage('Enter a valid email address').bail()
      .isLength({ max: 100 }).withMessage('Email must be at most 100 characters')
      .toLowerCase(),
    body('role').isIn(ROLE_LIST).withMessage('Select a role'),

    // Student profile (Table 4.26)
    body('student').if(isStudent).isObject().withMessage('Student details are required'),
    text('student.ic_no', 'IC number', 12, isStudent)
      .matches(/^\d{12}$/).withMessage('IC number must be 12 digits without dashes'),
    body('student.faculty').if(isStudent).isIn(FACULTY_CODES).withMessage('Select a faculty'),
    body('student.programme')
      .if(isStudent)
      .custom((value, { req }) => programmesOf(req.body.student?.faculty).includes(value))
      .withMessage('Select a programme of the chosen faculty'),
    body('student.phone_no').if(isStudent)
      .isString().withMessage('Phone number is required').bail()
      .customSanitizer((v) => v.replace(/[\s-]/g, ''))
      .matches(/^\+?\d{9,14}$/).withMessage('Enter a valid phone number'),

    // Staff / guard profile (Table 4.27)
    body('staff').if(isStaff).isObject().withMessage('Staff details are required'),
    body('staff.department').if(isStaff).isIn(DEPARTMENT_CODES).withMessage('Select a department'),
    text('staff.position', 'Position', 50, isStaff),
  ];

  if (withIds) {
    rules.push(
      text('student.student_id', 'Student ID', 10, isStudent)
        .toUpperCase()
        .matches(/^[A-Z0-9]+$/).withMessage('Student ID may only contain letters and digits'),
      text('staff.staff_id', 'Staff ID', 10, isStaff)
        .toUpperCase()
        .matches(/^[A-Z0-9]+$/).withMessage('Staff ID may only contain letters and digits')
    );
  }
  return rules;
}

router.get(
  '/',
  validate([
    query('search').optional().isString().trim().isLength({ max: 100 }),
    query('role').optional({ values: 'falsy' }).isIn(ROLE_LIST).withMessage('Invalid role'),
    query('status').optional({ values: 'falsy' }).isIn(USER_STATUS).withMessage('Invalid status'),
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('pageSize').optional().isInt({ min: 1, max: 100 }).toInt(),
  ]),
  controller.list
);

router.get('/:id', validate([idParam]), controller.get);

router.post('/', validate(accountRules({ withIds: true })), controller.create);

router.put('/:id', validate([idParam, ...accountRules({ withIds: false })]), controller.update);

router.patch(
  '/:id/status',
  validate([idParam, body('status').isIn(USER_STATUS).withMessage('Status must be ACTIVE or INACTIVE')]),
  controller.setStatus
);

router.post('/:id/reset-password', validate([idParam]), controller.resetPassword);

router.get('/:id/history', validate([idParam]), controller.history);

module.exports = router;
