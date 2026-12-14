// UC02 Manage User Accounts & Roles (administrator).
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const ApiError = require('../utils/ApiError');
const { generateTempPassword } = require('../utils/password');
const mailService = require('./mail.service');
const audit = require('./audit.service');
const { ROLES } = require('../constants/enums');
const { sequelize, User, Student, Staff } = require('../models');

const profileInclude = [
  { model: Student, as: 'student' },
  { model: Staff, as: 'staff' },
];

// Which profile table a role uses. Administrators have no profile.
function profileTypeOf(role) {
  if (role === ROLES.STUDENT) return 'student';
  if (role === ROLES.STAFF || role === ROLES.GUARD) return 'staff';
  return null;
}

// What AUDIT_LOG keeps of an account: its own fields and its profile.
function auditValues(user) {
  return {
    email: user.email,
    full_name: user.full_name,
    role: user.role,
    status: user.status,
    'student.student_id': user.student?.student_id,
    'student.ic_no': user.student?.ic_no,
    'student.programme': user.student?.programme,
    'student.faculty': user.student?.faculty,
    'student.phone_no': user.student?.phone_no,
    'staff.staff_id': user.staff?.staff_id,
    'staff.department': user.staff?.department,
    'staff.position': user.staff?.position,
  };
}

function auditSnapshot(user) {
  return Object.fromEntries(Object.entries(auditValues(user)).filter(([, v]) => v !== undefined && v !== null));
}

function toDto(user) {
  const { student, staff } = user;
  return {
    user_id: user.user_id,
    email: user.email,
    full_name: user.full_name,
    role: user.role,
    status: user.status,
    created_at: user.createdAt,
    student: student
      ? {
          student_id: student.student_id,
          ic_no: student.ic_no,
          programme: student.programme,
          faculty: student.faculty,
          phone_no: student.phone_no,
        }
      : null,
    staff: staff ? { staff_id: staff.staff_id, department: staff.department, position: staff.position } : null,
  };
}

async function findOrFail(userId, transaction) {
  const user = await User.findByPk(userId, { include: profileInclude, transaction });
  if (!user) throw ApiError.notFound('User not found');
  return user;
}

// A friendly 409 for each value that is already taken, before the database
// unique index would reject it (UC02 A1).
async function assertUnique({ email, student, staff }, excludeUserId, transaction) {
  const notSelf = excludeUserId ? { user_id: { [Op.ne]: excludeUserId } } : {};
  const details = [];

  if (email && (await User.count({ where: { email, ...notSelf }, transaction }))) {
    details.push({ field: 'email', message: 'This email is already used by another account' });
  }
  if (student?.student_id && (await Student.count({ where: { student_id: student.student_id, ...notSelf }, transaction }))) {
    details.push({ field: 'student.student_id', message: 'This Student ID already exists' });
  }
  if (student?.ic_no && (await Student.count({ where: { ic_no: student.ic_no, ...notSelf }, transaction }))) {
    details.push({ field: 'student.ic_no', message: 'This IC number already exists' });
  }
  if (staff?.staff_id && (await Staff.count({ where: { staff_id: staff.staff_id, ...notSelf }, transaction }))) {
    details.push({ field: 'staff.staff_id', message: 'This Staff ID already exists' });
  }
  // The same ID may not be used as both a Student ID and a Staff ID, because
  // the login form accepts either.
  if (student?.student_id && (await Staff.count({ where: { staff_id: student.student_id }, transaction }))) {
    details.push({ field: 'student.student_id', message: 'This ID is already used as a Staff ID' });
  }
  if (staff?.staff_id && (await Student.count({ where: { student_id: staff.staff_id }, transaction }))) {
    details.push({ field: 'staff.staff_id', message: 'This ID is already used as a Student ID' });
  }

  if (details.length) throw ApiError.conflict('Some details are already in use', details);
}

// GET /api/users?search=&role=&status=&page=&pageSize=
async function list({ search, role, status, page = 1, pageSize = 20 }) {
  const where = {};
  if (role) where.role = role;
  if (status) where.status = status;
  if (search) {
    const like = { [Op.like]: `%${search}%` };
    where[Op.or] = [
      { full_name: like },
      { email: like },
      { '$student.student_id$': like },
      { '$student.ic_no$': like },
      { '$staff.staff_id$': like },
    ];
  }

  const { rows, count } = await User.findAndCountAll({
    where,
    include: profileInclude,
    order: [['created_at', 'DESC'], ['user_id', 'DESC']],
    limit: pageSize,
    offset: (page - 1) * pageSize,
    subQuery: false, // needed so the search can filter on the joined profile tables
  });

  return { items: rows.map(toDto), total: count, page, pageSize };
}

async function get(userId) {
  return toDto(await findOrFail(userId));
}

// POST /api/users: creates the account and its profile in one transaction,
// then emails a temporary password (Figure 4.4).
async function create(data, currentUser) {
  const type = profileTypeOf(data.role);
  const tempPassword = generateTempPassword();
  const password_hash = await bcrypt.hash(tempPassword, 10);

  const userId = await sequelize.transaction(async (transaction) => {
    await assertUnique(
      { email: data.email, student: type === 'student' && data.student, staff: type === 'staff' && data.staff },
      null,
      transaction
    );

    const user = await User.create(
      { email: data.email, full_name: data.full_name, role: data.role, status: 'ACTIVE', password_hash },
      { transaction }
    );
    if (type === 'student') await Student.create({ ...data.student, user_id: user.user_id }, { transaction });
    if (type === 'staff') await Staff.create({ ...data.staff, user_id: user.user_id }, { transaction });

    const saved = await findOrFail(user.user_id, transaction);
    await audit.record(
      { table: 'user', recordId: user.user_id, action: 'CREATE', userId: currentUser.userId, changes: auditSnapshot(saved) },
      transaction
    );
    return user.user_id;
  });

  const user = await findOrFail(userId);
  const mail = await sendSafely(() => mailService.sendAccountCreated(user, tempPassword));
  return withMailResult(toDto(user), mail, tempPassword);
}

// PUT /api/users/:id: updates the name, email, role and profile details.
// The Student ID / Staff ID is the key that offence records point to, so it
// cannot be changed here.
async function update(userId, data, currentUser) {
  await sequelize.transaction(async (transaction) => {
    const user = await findOrFail(userId, transaction);
    const oldType = profileTypeOf(user.role);
    const newType = profileTypeOf(data.role);

    if (oldType !== newType) {
      throw ApiError.badRequest('This role change is not allowed', [
        { field: 'role', message: 'A role can only be changed between Authorized Staff and Security Guard' },
      ]);
    }
    if (user.user_id === currentUser.userId && data.role !== user.role) {
      throw ApiError.badRequest('You cannot change your own role', [{ field: 'role', message: 'You cannot change your own role' }]);
    }

    const student = newType === 'student' ? { ...data.student, student_id: undefined } : null;
    const staff = newType === 'staff' ? { ...data.staff, staff_id: undefined } : null;
    await assertUnique({ email: data.email, student, staff }, user.user_id, transaction);

    const before = auditValues(user);
    await user.update({ email: data.email, full_name: data.full_name, role: data.role }, { transaction });
    if (student) {
      const { ic_no, programme, faculty, phone_no } = data.student;
      await user.student.update({ ic_no, programme, faculty, phone_no }, { transaction });
    }
    if (staff) {
      const { department, position } = data.staff;
      await user.staff.update({ department, position }, { transaction });
    }

    const after = auditValues(user);
    await audit.record(
      { table: 'user', recordId: user.user_id, action: 'UPDATE', userId: currentUser.userId, changes: audit.diff(before, after, Object.keys(after)) },
      transaction
    );
  });

  return get(userId);
}

// PATCH /api/users/:id/status (UC02 A2). Records are kept; only login is blocked.
async function setStatus(userId, status, currentUser) {
  const user = await findOrFail(userId);
  if (user.user_id === currentUser.userId && status !== 'ACTIVE') {
    throw ApiError.badRequest('You cannot deactivate your own account');
  }
  if (user.status === status) return toDto(user);
  await sequelize.transaction(async (transaction) => {
    await user.update({ status }, { transaction });
    await audit.record(
      {
        table: 'user',
        recordId: user.user_id,
        action: status === 'ACTIVE' ? 'ACTIVATE' : 'DEACTIVATE',
        userId: currentUser.userId,
        changes: { status: { from: status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE', to: status } },
      },
      transaction
    );
  });
  return toDto(user);
}

// POST /api/users/:id/reset-password (UC02 A3).
async function resetPassword(userId, currentUser) {
  const user = await findOrFail(userId);
  const tempPassword = generateTempPassword();
  const password_hash = await bcrypt.hash(tempPassword, 10);
  await sequelize.transaction(async (transaction) => {
    await user.update({ password_hash }, { transaction });
    await audit.record({ table: 'user', recordId: user.user_id, action: 'RESET_PASSWORD', userId: currentUser.userId }, transaction);
  });
  const mail = await sendSafely(() => mailService.sendPasswordReset(user, tempPassword));
  return withMailResult({ user_id: user.user_id, email: user.email }, mail, tempPassword);
}

// The account is already saved, so a mail failure must not turn into an
// error: the administrator is told instead and can reset the password again.
async function sendSafely(send) {
  try {
    return await send();
  } catch (err) {
    console.error('Could not send email:', err.message);
    return { sent: false, error: true };
  }
}

// Only when no SMTP server is set up (development), the temporary password is
// returned once so the administrator can pass it on. With SMTP configured it
// only ever travels by email.
function withMailResult(result, mail, tempPassword) {
  return {
    ...result,
    email_sent: mail.sent,
    email_error: Boolean(mail.error),
    ...(!mailService.isConfigured && { temp_password: tempPassword }),
  };
}

async function history(userId) {
  await findOrFail(userId);
  return audit.history('user', userId);
}

module.exports = { list, get, create, update, setStatus, resetPassword, history };
