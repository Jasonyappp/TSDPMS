// Writes and reads AUDIT_LOG. Call record() inside the same transaction as
// the change, so a change is never saved without its history (or the other
// way round).
const { AuditLog, User } = require('../models');

// Fields that are never written to the log.
const HIDDEN = new Set(['password_hash']);

function plain(value) {
  if (value instanceof Date) return value.toISOString();
  if (value === undefined) return null;
  return value;
}

// Compares two plain objects and returns { field: { from, to } } for the
// fields in `fields` whose value changed. Numbers and numeric strings
// (e.g. DECIMAL "50.00" and 50) are compared as numbers.
function diff(before, after, fields) {
  const changes = {};
  for (const field of fields) {
    if (HIDDEN.has(field)) continue;
    const from = plain(before[field]);
    const to = plain(after[field]);
    const same =
      from === to ||
      (from !== null && to !== null && from !== '' && to !== '' && !Number.isNaN(Number(from)) && Number(from) === Number(to));
    if (!same) changes[field] = { from, to };
  }
  return changes;
}

function snapshot(values, fields) {
  return Object.fromEntries(fields.filter((f) => !HIDDEN.has(f)).map((f) => [f, plain(values[f])]));
}

async function record({ table, recordId, action, userId, changes, remarks }, transaction) {
  return AuditLog.create(
    {
      table_name: table,
      record_id: String(recordId),
      action,
      changed_by: userId ?? null,
      changes: changes && Object.keys(changes).length ? changes : null,
      remarks: remarks || null,
    },
    { transaction }
  );
}

// History of one record, oldest first.
async function history(table, recordId) {
  const rows = await AuditLog.findAll({
    where: { table_name: table, record_id: String(recordId) },
    include: [{ model: User, as: 'changedBy', attributes: ['user_id', 'full_name', 'role'] }],
    order: [['created_at', 'ASC'], ['audit_id', 'ASC']],
  });
  return rows.map((r) => ({
    audit_id: r.audit_id,
    action: r.action,
    changes: r.changes,
    remarks: r.remarks,
    created_at: r.createdAt,
    changed_by: r.changedBy ? { user_id: r.changedBy.user_id, full_name: r.changedBy.full_name, role: r.changedBy.role } : null,
  }));
}

module.exports = { diff, snapshot, record, history };
