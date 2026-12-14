// UC03 Manage Offence (offence categories, Sprint 2).
const { as, unique } = require('./helpers');

function newCategory(overrides = {}) {
  return {
    category_name: `Test Category ${unique()}`,
    description: 'Created by an automated test',
    responsible_department: 'DSA',
    default_penalty_type: 'FINE',
    default_penalty: 25,
    payment_due_days: 14,
    allow_appeal: true,
    appeal_period_days: 7,
    repeat_alert_threshold: 3,
    ...overrides,
  };
}

let admin;
beforeAll(async () => {
  admin = await as('admin@tsdpms.test');
});

describe('UC03 Manage Offence categories', () => {
  test('creates a category', async () => {
    const res = await admin.post('/api/categories', newCategory());
    expect(res.status).toBe(201);
    expect(res.body.category).toMatchObject({ default_penalty_type: 'FINE', is_active: true });
  });

  test('A1: rejects a name that already exists, ignoring case', async () => {
    const body = newCategory();
    await admin.post('/api/categories', body);
    const res = await admin.post('/api/categories', { ...body, category_name: body.category_name.toUpperCase() });
    expect(res.status).toBe(409);
  });

  test('validates the fine, the department and the appeal period', async () => {
    const res = await admin.post(
      '/api/categories',
      newCategory({ default_penalty: 0, responsible_department: 'Somewhere', appeal_period_days: 0, repeat_alert_threshold: 0 })
    );
    expect(res.status).toBe(400);
    expect(res.body.details.map((d) => d.field)).toEqual(
      expect.arrayContaining(['default_penalty', 'responsible_department', 'appeal_period_days', 'repeat_alert_threshold'])
    );
  });

  test('a non-fine penalty clears the amount and payment period', async () => {
    const res = await admin.post(
      '/api/categories',
      newCategory({ default_penalty_type: 'REPRIMAND', default_penalty: 99, payment_due_days: 9, allow_appeal: false, appeal_period_days: 5 })
    );
    expect(res.status).toBe(201);
    expect(res.body.category).toMatchObject({ default_penalty: 0, payment_due_days: 0, appeal_period_days: 0 });
  });

  test('A2: an inactive category is hidden from staff but kept for the administrator', async () => {
    const created = await admin.post('/api/categories', newCategory());
    const id = created.body.category.category_id;
    expect((await admin.patch(`/api/categories/${id}/status`, { is_active: false })).status).toBe(200);

    const staff = await as('staff.focs@tsdpms.test');
    const staffList = await staff.get('/api/categories?includeInactive=true');
    expect(staffList.body.categories.map((c) => c.category_id)).not.toContain(id);

    const adminList = await admin.get('/api/categories?includeInactive=true');
    expect(adminList.body.categories.map((c) => c.category_id)).toContain(id);
  });

  test('UC06 A4: guards only see Department of Security categories', async () => {
    const guard = await as('guard@tsdpms.test');
    const res = await guard.get('/api/categories');
    expect(res.status).toBe(200);
    expect(res.body.categories.length).toBeGreaterThan(0);
    expect(res.body.categories.every((c) => c.responsible_department === 'DOS')).toBe(true);
  });

  test('only the administrator can change categories', async () => {
    const staff = await as('staff.focs@tsdpms.test');
    expect((await staff.post('/api/categories', newCategory())).status).toBe(403);
  });

  test('changes are kept in the history', async () => {
    const body = newCategory();
    const created = await admin.post('/api/categories', body);
    const id = created.body.category.category_id;
    await admin.put(`/api/categories/${id}`, { ...body, default_penalty: 40 });

    const { AuditLog } = require('../src/models');
    const rows = await AuditLog.findAll({ where: { table_name: 'offence_category', record_id: String(id) }, order: [['audit_id', 'ASC']] });
    expect(rows.map((r) => r.action)).toEqual(['CREATE', 'UPDATE']);
    expect(rows[1].changes).toEqual({ default_penalty: { from: '25.00', to: 40 } });
  });
});
