const { Router } = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const controller = require('../controllers/auth.controller');

const router = Router();

router.post(
  '/login',
  validate([
    body('identifier')
      .isString().withMessage('Email or ID is required').bail()
      .trim().notEmpty().withMessage('Email or ID is required'),
    body('password')
      .isString().withMessage('Password is required').bail()
      .notEmpty().withMessage('Password is required'),
  ]),
  controller.login
);

router.get('/me', authenticate, controller.me);

module.exports = router;
