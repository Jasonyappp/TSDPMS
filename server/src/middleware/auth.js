// JWT authentication and role-based access control (Chapter 4.2.4).
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { User, Student, Staff } = require('../models');

// Verifies the Bearer token and loads the current user into req.user.
// The account is re-checked on every request, so a deactivated user is
// locked out at once instead of when the token expires.
async function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw ApiError.unauthorized();

  let payload;
  try {
    payload = jwt.verify(token, env.jwt.secret);
  } catch {
    throw ApiError.unauthorized('Your session has expired. Please log in again.');
  }

  const user = await User.findByPk(payload.sub, {
    include: [
      { model: Student, as: 'student' },
      { model: Staff, as: 'staff' },
    ],
  });
  if (!user) throw ApiError.unauthorized();
  if (user.status !== 'ACTIVE') throw ApiError.forbidden('Your account has been deactivated. Please contact the administrator.');

  req.user = {
    userId: user.user_id,
    role: user.role,
    fullName: user.full_name,
    studentId: user.student?.student_id ?? null,
    staffId: user.staff?.staff_id ?? null,
    department: user.staff?.department ?? null,
  };
  next();
}

// Usage: router.get('/users', authenticate, authorize('ADMIN'), handler)
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) throw ApiError.unauthorized();
    if (!allowedRoles.includes(req.user.role)) throw ApiError.forbidden();
    next();
  };
}

module.exports = { authenticate, authorize };
