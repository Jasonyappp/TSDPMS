// /api/categories: UC03 Manage Offence (Table 4.2).
// Everyone who records or views offences can list the categories; only the
// administrator can change them.
const { Router } = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const { ROLES, PENALTY_TYPE } = require('../constants/enums');
const { DEPARTMENT_CODES } = require('../constants/organisation');
const controller = require('../controllers/category.controller');

const { ADMIN, STAFF, GUARD } = ROLES;
const router = Router();
router.use(authenticate);

const idParam = param('id').isInt({ min: 1 }).withMessage('Invalid category ID').toInt();

const isFine = (value, { req }) => req.body.default_penalty_type === 'FINE';
const allowsAppeal = (value, { req }) => req.body.allow_appeal === true;

const categoryRules = [
  body('category_name')
    .isString().withMessage('Category name is required').bail()
    .trim().notEmpty().withMessage('Category name is required').bail()
    .isLength({ max: 50 }).withMessage('Category name must be at most 50 characters'),
  body('description')
    .isString().withMessage('Description is required').bail()
    .trim().notEmpty().withMessage('Description is required').bail()
    .isLength({ max: 1000 }).withMessage('Description must be at most 1000 characters'),
  body('responsible_department').isIn(DEPARTMENT_CODES).withMessage('Select a department'),
  body('default_penalty_type').isIn(PENALTY_TYPE).withMessage('Select a penalty type'),
  body('allow_appeal').isBoolean({ strict: true }).withMessage('Choose whether an appeal is allowed'),
  body('repeat_alert_threshold')
    .isInt({ min: 1, max: 99 }).withMessage('Repeat alert threshold must be between 1 and 99').toInt(),

  // Only checked for a fine; for other penalty types they are set to 0.
  body('default_penalty')
    .if(isFine)
    .isFloat({ min: 0.01, max: 99999.99 }).withMessage('Fine amount must be between RM 0.01 and RM 99,999.99').bail()
    .custom((v) => /^\d+(\.\d{1,2})?$/.test(String(v))).withMessage('Fine amount can have at most 2 decimal places')
    .toFloat(),
  body('payment_due_days')
    .if(isFine)
    .isInt({ min: 1, max: 365 }).withMessage('Payment due days must be between 1 and 365').toInt(),

  // Only checked when an appeal is allowed.
  body('appeal_period_days')
    .if(allowsAppeal)
    .isInt({ min: 1, max: 90 }).withMessage('Appeal period must be between 1 and 90 days').toInt(),
];

router.get(
  '/',
  authorize(ADMIN, STAFF, GUARD),
  validate([query('includeInactive').optional().isBoolean().toBoolean()]),
  controller.list
);

router.get('/:id', authorize(ADMIN, STAFF, GUARD), validate([idParam]), controller.get);

router.post('/', authorize(ADMIN), validate(categoryRules), controller.create);

router.put('/:id', authorize(ADMIN), validate([idParam, ...categoryRules]), controller.update);

router.patch(
  '/:id/status',
  authorize(ADMIN),
  validate([idParam, body('is_active').isBoolean({ strict: true }).withMessage('is_active must be true or false')]),
  controller.setActive
);

module.exports = router;
