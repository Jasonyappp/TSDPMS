// UC02 Manage User Accounts & Roles (Sprint 2).
const { api, as, login, unique } = require('./helpers');

function newStudent(overrides = {}) {
  const n = unique();
  return {
    full_name: `Test Student ${n}`,
    email: `student${n}@test.my`,
    role: 'STUDENT',
    student: {
      student_id: `25WMR${n}`.slice(0, 10),
      ic_no: `05${n}`.padEnd(12, '0').slice(0, 12),
      programme: 'Bachelor in Software Engineering (Honours)',
      faculty: 'FOCS',
      phone_no: '012-345 6789',
    },
    ...overrides,
  };
}

let admin;
beforeAll(async () => {
  admin = await as('admin@tsdpms.test');
});

describe('UC02 Manage User Accounts', () => {
  test('only the administrator can manage accounts', async () => {
    const staff = await as('staff.focs@tsdpms.test');
    expect((await staff.get('/api/users')).status).toBe(403);
  });

  test('lists and searches users with paging', async () => {
    const res = await admin.get('/api/users?pageSize=2&page=1');
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(2);
    expect(res.body.total).toBeGreaterThanOrEqual(6);

    const search = await admin.get('/api/users?search=24WMR00002');
    expect(search.body.items.map((u) => u.student?.student_id)).toEqual(['24WMR00002']);
  });

  test('creates a student; the temporary password works for login', async () => {
    const body = newStudent();
    const res = await admin.post('/api/users', body);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ email: body.email, role: 'STUDENT', status: 'ACTIVE' });
    expect(res.body.student.student_id).toBe(body.student.student_id.toUpperCase());
    expect(res.body.student.phone_no).toBe('0123456789');
    expect(res.body.temp_password).toEqual(expect.any(String)); // no SMTP in tests

    const token = await login(body.email, res.body.temp_password);
    expect(token).toEqual(expect.any(String));
  });

  test('A1: rejects a duplicate email, Student ID and IC number', async () => {
    const body = newStudent();
    expect((await admin.post('/api/users', body)).status).toBe(201);
    const again = await admin.post('/api/users', { ...body, email: body.email.toUpperCase() });
    expect(again.status).toBe(409);
    expect(again.body.details.map((d) => d.field)).toEqual(
      expect.arrayContaining(['email', 'student.student_id', 'student.ic_no'])
    );
  });

  test('the faculty must be on the list and the programme must belong to it', async () => {
    const badFaculty = await admin.post('/api/users', newStudent({ student: { ...newStudent().student, faculty: 'XYZ' } }));
    expect(badFaculty.status).toBe(400);
    expect(badFaculty.body.details.map((d) => d.field)).toContain('student.faculty');

    const wrongProgramme = await admin.post(
      '/api/users',
      newStudent({ student: { ...newStudent().student, faculty: 'FOCS', programme: 'Diploma in Accounting' } })
    );
    expect(wrongProgramme.status).toBe(400);
    expect(wrongProgramme.body.details.map((d) => d.field)).toContain('student.programme');
  });

  test('creates a guard, changes it to staff, but not to student', async () => {
    const n = unique();
    const created = await admin.post('/api/users', {
      full_name: 'Guard Test',
      email: `guard${n}@test.my`,
      role: 'GUARD',
      staff: { staff_id: `G${n}`.slice(0, 10), department: 'DOS', position: 'Guard' },
    });
    expect(created.status).toBe(201);
    const id = created.body.user_id;

    const toStaff = await admin.put(`/api/users/${id}`, {
      full_name: 'Guard Test',
      email: `guard${n}@test.my`,
      role: 'STAFF',
      staff: { department: 'DSA', position: 'Officer' },
    });
    expect(toStaff.status).toBe(200);
    expect(toStaff.body.user).toMatchObject({ role: 'STAFF', staff: { department: 'DSA', position: 'Officer' } });

    const toStudent = await admin.put(`/api/users/${id}`, { ...newStudent(), email: `guard${n}@test.my` });
    expect(toStudent.status).toBe(400);
  });

  test('A2: a deactivated account cannot log in, and is locked out at once', async () => {
    const body = newStudent();
    const created = await admin.post('/api/users', body);
    const token = await login(body.email, created.body.temp_password);

    const off = await admin.patch(`/api/users/${created.body.user_id}/status`, { status: 'INACTIVE' });
    expect(off.status).toBe(200);

    const loginAgain = await api().post('/api/auth/login').send({ identifier: body.email, password: created.body.temp_password });
    expect(loginAgain.status).toBe(403);
    const me = await api().get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(me.status).toBe(403);
  });

  test('the administrator cannot deactivate their own account', async () => {
    const me = await api().post('/api/auth/login').send({ identifier: 'admin@tsdpms.test', password: 'Password123!' });
    const res = await admin.patch(`/api/users/${me.body.user.user_id}/status`, { status: 'INACTIVE' });
    expect(res.status).toBe(400);
  });

  test('A3: reset password replaces the old password', async () => {
    const body = newStudent();
    const created = await admin.post('/api/users', body);
    const reset = await admin.post(`/api/users/${created.body.user_id}/reset-password`);
    expect(reset.status).toBe(200);
    expect(reset.body.temp_password).not.toBe(created.body.temp_password);

    const oldPw = await api().post('/api/auth/login').send({ identifier: body.email, password: created.body.temp_password });
    expect(oldPw.status).toBe(401);
    await expect(login(body.email, reset.body.temp_password)).resolves.toEqual(expect.any(String));
  });

  test('every change is kept in the account history', async () => {
    const body = newStudent();
    const created = await admin.post('/api/users', body);
    const id = created.body.user_id;
    await admin.put(`/api/users/${id}`, { ...body, full_name: 'Changed Name' });
    await admin.patch(`/api/users/${id}/status`, { status: 'INACTIVE' });
    await admin.post(`/api/users/${id}/reset-password`);

    const res = await admin.get(`/api/users/${id}/history`);
    expect(res.status).toBe(200);
    expect(res.body.history.map((h) => h.action)).toEqual(['CREATE', 'UPDATE', 'DEACTIVATE', 'RESET_PASSWORD']);
    expect(res.body.history[1].changes).toEqual({ full_name: { from: body.full_name, to: 'Changed Name' } });
    expect(res.body.history[0].changed_by.full_name).toBe('System Administrator');
    expect(JSON.stringify(res.body.history)).not.toContain('password_hash');
  });
});
