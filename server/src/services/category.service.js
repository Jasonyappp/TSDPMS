// UC03 Manage Offence: offence categories with their default penalty,
// payment, appeal and repeat-alert settings.
// Changing a category never changes offences that were already recorded,
// because each offence keeps its own copy of the penalty (Table 4.30).
const { Op } = require('sequelize');
const ApiError = require('../utils/ApiError');
const { ROLES } = require('../constants/enums');
const { SECURITY_DEPARTMENT } = require('../constants/organisation');
const { sequelize, OffenceCategory } = require('../models');
const audit = require('./audit.service');

const FIELDS = [
  'category_name',
  'description',
  'responsible_department',
  'default_penalty_type',
  'default_penalty',
  'payment_due_days',
  'allow_appeal',
  'appeal_period_days',
  'repeat_alert_threshold',
];

function pick(data) {
  return Object.fromEntries(FIELDS.map((f) => [f, data[f]]));
}

// Only a fine has an amount and a payment period; without an appeal there is
// no appeal period. Clearing these keeps the record consistent.
function normalise(values) {
  const v = { ...values };
  if (v.default_penalty_type !== 'FINE') {
    v.default_penalty = 0;
    v.payment_due_days = 0;
  }
  if (!v.allow_appeal) v.appeal_period_days = 0;
  return v;
}

async function findOrFail(id) {
  const category = await OffenceCategory.findByPk(id);
  if (!category) throw ApiError.notFound('Offence category not found');
  return category;
}

async function assertNameFree(name, excludeId) {
  const where = { category_name: name };
  if (excludeId) where.category_id = { [Op.ne]: excludeId };
  if (await OffenceCategory.count({ where })) {
    throw ApiError.conflict('This category name already exists', [
      { field: 'category_name', message: 'This category name already exists' },
    ]);
  }
}

// GET /api/categories. Staff and guards only see active categories (the ones
// they can choose in the offence form); the administrator can see all.
async function list(user, { includeInactive } = {}) {
  const where = {};
  if (!(includeInactive && user.role === ROLES.ADMIN)) where.is_active = true;
  // Security guards only record offences of the Department of Security (UC06 A4).
  if (user.role === ROLES.GUARD) where.responsible_department = SECURITY_DEPARTMENT;
  return OffenceCategory.findAll({ where, order: [['category_name', 'ASC']] });
}

async function get(id) {
  return findOrFail(id);
}

async function create(data, user) {
  await assertNameFree(data.category_name);
  return sequelize.transaction(async (transaction) => {
    const category = await OffenceCategory.create({ ...normalise(pick(data)), is_active: true }, { transaction });
    await audit.record(
      { table: 'offence_category', recordId: category.category_id, action: 'CREATE', userId: user.userId, changes: audit.snapshot(category.get(), FIELDS) },
      transaction
    );
    return category;
  });
}

async function update(id, data, user) {
  const category = await findOrFail(id);
  await assertNameFree(data.category_name, category.category_id);
  // A copy: without includes, get() returns the live values object.
  const before = { ...category.get({ plain: true }) };
  await sequelize.transaction(async (transaction) => {
    await category.update(normalise(pick(data)), { transaction });
    await audit.record(
      {
        table: 'offence_category',
        recordId: category.category_id,
        action: 'UPDATE',
        userId: user.userId,
        changes: audit.diff(before, category.get({ plain: true }), FIELDS),
      },
      transaction
    );
  });
  return category;
}

// PATCH /api/categories/:id/status (UC03 A2). An inactive category is hidden
// from new offence forms but stays linked to old records.
async function setActive(id, isActive, user) {
  const category = await findOrFail(id);
  if (category.is_active === isActive) return category;
  await sequelize.transaction(async (transaction) => {
    await category.update({ is_active: isActive }, { transaction });
    await audit.record(
      {
        table: 'offence_category',
        recordId: category.category_id,
        action: isActive ? 'ACTIVATE' : 'DEACTIVATE',
        userId: user.userId,
        changes: { is_active: { from: !isActive, to: isActive } },
      },
      transaction
    );
  });
  return category;
}

module.exports = { list, get, create, update, setActive };
