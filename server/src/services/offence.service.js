// UC06 Record Offence and UC04 Update Offence Record, plus the search and
// detail views of the Offence Records page.
const { Op } = require('sequelize');
const ApiError = require('../utils/ApiError');
const { semesterOf } = require('../utils/semester');
const { todayMY, addDays } = require('../utils/dates');
const { ROLES } = require('../constants/enums');
const { SECURITY_DEPARTMENT } = require('../constants/organisation');
const { normalisePlate } = require('./student.service');
const { notifyStudentOfOffence } = require('./notification.service');
const audit = require('./audit.service');
const { sequelize, Offence, OffenceCategory, Student, User, Vehicle } = require('../models');

const detailInclude = [
  { model: Student, as: 'student', include: [{ model: User, as: 'user', attributes: ['full_name', 'email'] }] },
  { model: OffenceCategory, as: 'category' },
  { model: User, as: 'reporter', attributes: ['user_id', 'full_name', 'role'] },
];

// ---- Access rules (Table 4.3) ------------------------------------------

// Staff may only change offences of the categories handled by their own
// department (UC04 precondition, A3). The administrator may change any.
function canEdit(user, category) {
  if (user.role === ROLES.ADMIN) return true;
  if (user.role === ROLES.STAFF) return category.responsible_department === user.department;
  return false;
}

// Security guards only record offences of the Department of Security (UC06 A4).
function canRecordCategory(user, category) {
  if (user.role === ROLES.GUARD) return category.responsible_department === SECURITY_DEPARTMENT;
  return true;
}

// Guards only see the offences they recorded themselves (Table 4.2).
function scopeFor(user) {
  return user.role === ROLES.GUARD ? { reported_by: user.userId } : {};
}

function toDto(offence, user) {
  const { createdAt, updatedAt, ...o } = offence.get({ plain: true });
  return {
    ...o,
    created_at: createdAt,
    updated_at: updatedAt,
    penalty_amount: Number(o.penalty_amount),
    student: o.student
      ? {
          student_id: o.student.student_id,
          full_name: o.student.user?.full_name,
          programme: o.student.programme,
          faculty: o.student.faculty,
        }
      : null,
    category: o.category
      ? {
          category_id: o.category.category_id,
          category_name: o.category.category_name,
          responsible_department: o.category.responsible_department,
        }
      : null,
    reporter: o.reporter ? { user_id: o.reporter.user_id, full_name: o.reporter.full_name, role: o.reporter.role } : null,
    can_edit: o.category ? canEdit(user, o.category) : false,
  };
}

// ---- Penalty rules -------------------------------------------------------

// Fills in the penalty of a new or changed offence. Only a fine has an
// amount, a due date and a payment status; other penalty types are "Not
// Applicable" (UC06 A3).
function penaltyFields({ penalty_type, penalty_amount, due_date }, category, offenceDate) {
  if (penalty_type !== 'FINE') {
    return { penalty_type, penalty_amount: 0, due_date: null, penalty_status: 'NOT_APPLICABLE' };
  }
  const amount = penalty_amount ?? Number(category.default_penalty);
  if (!(amount > 0)) {
    throw ApiError.badRequest('Please check the highlighted fields', [
      { field: 'penalty_amount', message: 'A fine must be more than RM 0.00' },
    ]);
  }
  return {
    penalty_type,
    penalty_amount: amount,
    due_date: due_date || addDays(offenceDate, category.payment_due_days || 14),
    penalty_status: 'UNPAID',
  };
}

function assertNotFuture(date) {
  if (date > todayMY()) {
    throw ApiError.badRequest('Please check the highlighted fields', [
      { field: 'offence_date', message: 'The offence date cannot be in the future' },
    ]);
  }
}

async function findCategory(categoryId, transaction) {
  const category = await OffenceCategory.findByPk(categoryId, { transaction });
  if (!category) {
    throw ApiError.badRequest('Please check the highlighted fields', [{ field: 'category_id', message: 'Select an offence category' }]);
  }
  return category;
}

function formatRM(amount) {
  return `RM ${Number(amount).toFixed(2)}`;
}

function penaltyText(o) {
  return o.penalty_type === 'FINE' ? `a fine of ${formatRM(o.penalty_amount)} due on ${o.due_date}` : o.penalty_type.toLowerCase();
}

// ---- UC06 Record Offence -------------------------------------------------

async function create(data, user) {
  assertNotFuture(data.offence_date);

  return sequelize.transaction(async (transaction) => {
    const category = await findCategory(data.category_id, transaction);
    if (!category.is_active) {
      throw ApiError.badRequest('This category is no longer in use', [
        { field: 'category_id', message: 'This category is inactive. Select another one.' },
      ]);
    }
    if (!canRecordCategory(user, category)) {
      throw ApiError.forbidden('Security guards can only record offences handled by the Department of Security');
    }

    const plateNo = data.vehicle_plate_no ? normalisePlate(data.vehicle_plate_no) : null;
    let studentId = null;

    if (data.student_id) {
      const student = await Student.findByPk(data.student_id, { transaction });
      if (!student) {
        throw ApiError.badRequest('Please check the highlighted fields', [
          { field: 'student_id', message: 'No student found with this Student ID' },
        ]);
      }
      studentId = student.student_id;
    } else if (plateNo) {
      // Link the offence to the owner of an approved vehicle, if there is one;
      // otherwise it stays "Pending Identification" (UC06 A1).
      const vehicle = await Vehicle.findOne({ where: { plate_no: plateNo, reg_status: 'APPROVED' }, transaction });
      studentId = vehicle?.student_id ?? null;
    } else {
      throw ApiError.badRequest('Please check the highlighted fields', [
        { field: 'student_id', message: 'Enter a Student ID or a vehicle plate number' },
      ]);
    }

    const offence = await Offence.create(
      {
        student_id: studentId,
        category_id: category.category_id,
        reported_by: user.userId,
        semester: semesterOf(data.offence_date),
        offence_date: data.offence_date,
        offence_time: fullTime(data.offence_time),
        location: data.location,
        course_code: data.course_code || null,
        description: data.description,
        vehicle_plate_no: plateNo,
        is_clamped: Boolean(plateNo && data.is_clamped),
        ...penaltyFields(
          { penalty_type: data.penalty_type || category.default_penalty_type, penalty_amount: data.penalty_amount, due_date: data.due_date },
          category,
          data.offence_date
        ),
        offence_status: 'OPEN',
      },
      { transaction }
    );

    await audit.record(
      {
        table: 'offence',
        recordId: offence.offence_id,
        action: 'CREATE',
        userId: user.userId,
        changes: audit.snapshot(offence.get(), AUDITED_FIELDS),
      },
      transaction
    );

    await notifyStudentOfOffence(
      offence,
      {
        senderId: user.userId,
        title: `New offence: ${category.category_name}`,
        message: `An offence (${category.category_name}) was recorded on ${offence.offence_date} at ${offence.location}. Penalty: ${penaltyText(offence)}.`,
      },
      transaction
    );

    return offence.offence_id;
  }).then((id) => get(id, user));
}

// ---- Search and detail ---------------------------------------------------

// GET /api/offences
async function list(filters, user) {
  const { search, category_id, offence_status, penalty_status, semester, date_from, date_to, pending, page = 1, pageSize = 20 } = filters;
  const where = { ...scopeFor(user) };

  if (category_id) where.category_id = category_id;
  if (offence_status) where.offence_status = offence_status;
  if (penalty_status) where.penalty_status = penalty_status;
  if (semester) where.semester = semester;
  if (pending) where.student_id = null;
  if (date_from || date_to) {
    where.offence_date = {
      ...(date_from && { [Op.gte]: date_from }),
      ...(date_to && { [Op.lte]: date_to }),
    };
  }
  if (search) {
    const like = { [Op.like]: `%${search}%` };
    where[Op.or] = [
      { student_id: like },
      { vehicle_plate_no: { [Op.like]: `%${normalisePlate(search)}%` } },
      { '$student.user.full_name$': like },
      { location: like },
    ];
  }

  const { rows, count } = await Offence.findAndCountAll({
    where,
    include: detailInclude,
    order: [['offence_date', 'DESC'], ['offence_time', 'DESC'], ['offence_id', 'DESC']],
    limit: pageSize,
    offset: (page - 1) * pageSize,
    subQuery: false,
    distinct: true,
  });

  return { items: rows.map((o) => toDto(o, user)), total: count, page, pageSize };
}

// Semesters that have offences, newest first, for the filter.
async function semesters(user) {
  const rows = await Offence.findAll({
    attributes: ['semester'],
    where: scopeFor(user),
    group: ['semester'],
    order: [['semester', 'DESC']],
    raw: true,
  });
  return rows.map((r) => r.semester);
}

async function findOrFail(id, user, transaction) {
  const offence = await Offence.findOne({ where: { offence_id: id, ...scopeFor(user) }, include: detailInclude, transaction });
  if (!offence) throw ApiError.notFound('Offence record not found');
  return offence;
}

async function get(id, user) {
  return toDto(await findOrFail(id, user), user);
}

// ---- UC04 Update Offence Record -----------------------------------------

const EDITABLE_STATUS = ['OPEN', 'RESOLVED', 'CANCELLED'];

// Fields whose changes are kept in AUDIT_LOG.
const AUDITED_FIELDS = [
  'student_id',
  'category_id',
  'offence_date',
  'offence_time',
  'semester',
  'location',
  'course_code',
  'description',
  'vehicle_plate_no',
  'is_clamped',
  'penalty_type',
  'penalty_amount',
  'due_date',
  'penalty_status',
  'offence_status',
];

// '10:30' -> '10:30:00', the way MySQL returns a TIME.
function fullTime(time) {
  return time.length === 5 ? `${time}:00` : time;
}

async function update(id, data, user) {
  assertNotFuture(data.offence_date);

  await sequelize.transaction(async (transaction) => {
    const offence = await findOrFail(id, user, transaction);

    // UC04 A3: another department's offence is read-only for staff.
    if (!canEdit(user, offence.category)) {
      throw ApiError.forbidden('This offence is handled by another department and is read-only for you');
    }

    const category = await findCategory(data.category_id, transaction);
    if (!canEdit(user, category)) {
      throw ApiError.badRequest('Please check the highlighted fields', [
        { field: 'category_id', message: 'You can only choose a category handled by your department' },
      ]);
    }

    const changes = {
      category_id: category.category_id,
      offence_date: data.offence_date,
      offence_time: fullTime(data.offence_time),
      semester: semesterOf(data.offence_date),
      location: data.location,
      course_code: data.course_code || null,
      description: data.description,
      update_remarks: data.update_remarks,
    };

    if (offence.vehicle_plate_no || data.vehicle_plate_no) {
      changes.vehicle_plate_no = data.vehicle_plate_no ? normalisePlate(data.vehicle_plate_no) : null;
      changes.is_clamped = Boolean(changes.vehicle_plate_no && data.is_clamped);
    }

    // UC04 A1: once paid, the penalty can no longer be changed.
    if (offence.penalty_status === 'PAID') {
      const amountChanged = data.penalty_type !== offence.penalty_type || Number(data.penalty_amount) !== Number(offence.penalty_amount);
      if (amountChanged) {
        throw ApiError.badRequest('This penalty has already been paid', [
          { field: 'penalty_amount', message: 'The penalty has been paid and cannot be changed' },
        ]);
      }
    } else {
      Object.assign(changes, penaltyFields(data, category, data.offence_date));
      // A fine can be waived (and un-waived) by the department.
      if (changes.penalty_type === 'FINE' && data.penalty_status === 'WAIVED') changes.penalty_status = 'WAIVED';
    }

    // The appeal decides an offence that is under appeal (UC12, Sprint 3).
    if (offence.offence_status === 'UNDER_APPEAL') {
      if (data.offence_status && data.offence_status !== 'UNDER_APPEAL') {
        throw ApiError.badRequest('This offence is under appeal', [
          { field: 'offence_status', message: 'The status is set by the appeal decision' },
        ]);
      }
    } else if (EDITABLE_STATUS.includes(data.offence_status)) {
      changes.offence_status = data.offence_status;
    }

    const before = { ...offence.get({ plain: true }) };
    await offence.update(changes, { transaction });
    await audit.record(
      {
        table: 'offence',
        recordId: offence.offence_id,
        action: 'UPDATE',
        userId: user.userId,
        changes: audit.diff(before, offence.get({ plain: true }), AUDITED_FIELDS),
        remarks: data.update_remarks,
      },
      transaction
    );

    await notifyStudentOfOffence(
      offence,
      {
        senderId: user.userId,
        title: `Offence updated: ${category.category_name}`,
        message: `Your offence record of ${offence.offence_date} has been updated. Penalty: ${penaltyText(offence)}. Status: ${offence.offence_status}. Reason: ${data.update_remarks}`,
      },
      transaction
    );
  });

  return get(id, user);
}

// GET /api/offences/:id/history: every change, oldest first. Uses the same
// access check as the detail page.
// The log keeps category IDs; the history also gives their names
// (category_names: { id: name }) so the page can show them.
async function history(id, user) {
  await findOrFail(id, user);
  const entries = await audit.history('offence', id);
  const ids = new Set();
  for (const { changes } of entries) {
    const c = changes?.category_id;
    if (c === undefined || c === null) continue;
    if (typeof c === 'object') [c.from, c.to].forEach((v) => v && ids.add(v));
    else ids.add(c);
  }
  const categories = ids.size
    ? await OffenceCategory.findAll({ where: { category_id: [...ids] }, attributes: ['category_id', 'category_name'] })
    : [];
  return {
    history: entries,
    category_names: Object.fromEntries(categories.map((c) => [c.category_id, c.category_name])),
  };
}

module.exports = { create, list, semesters, get, update, history, canEdit };
