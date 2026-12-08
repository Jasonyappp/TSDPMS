// UC01 Login: checks the credentials and issues a JWT.
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { User, Student, Staff } = require('../models');

const profileInclude = [
  { model: Student, as: 'student' },
  { model: Staff, as: 'staff' },
];

// The user may log in with an email, a Student ID or a Staff ID.
async function findUserByIdentifier(identifier) {
  const value = identifier.trim();
  if (value.includes('@')) {
    return User.findOne({ where: { email: value.toLowerCase() }, include: profileInclude });
  }
  const id = value.toUpperCase();
  const student = await Student.findByPk(id);
  if (student) return User.findByPk(student.user_id, { include: profileInclude });
  const staff = await Staff.findByPk(id);
  if (staff) return User.findByPk(staff.user_id, { include: profileInclude });
  return null;
}

// What the frontend needs to know about the logged-in user.
function toProfile(user) {
  return {
    user_id: user.user_id,
    email: user.email,
    full_name: user.full_name,
    role: user.role,
    student_id: user.student?.student_id ?? null,
    staff_id: user.staff?.staff_id ?? null,
    department: user.staff?.department ?? null,
  };
}

async function login(identifier, password) {
  const user = await findUserByIdentifier(identifier);

  // Same message for an unknown user and a wrong password, so the login form
  // does not reveal which accounts exist.
  const passwordOk = user && (await bcrypt.compare(password, user.password_hash));
  if (!passwordOk) throw ApiError.unauthorized('Invalid email/ID or password');

  if (user.status !== 'ACTIVE') {
    throw ApiError.forbidden('Your account has been deactivated. Please contact the administrator.');
  }

  const token = jwt.sign({ sub: user.user_id, role: user.role }, env.jwt.secret, {
    expiresIn: env.jwt.expiresIn,
  });

  return { token, user: toProfile(user) };
}

async function getProfile(userId) {
  const user = await User.findByPk(userId, { include: profileInclude });
  if (!user) throw ApiError.notFound('User not found');
  return toProfile(user);
}

module.exports = { login, getProfile };
