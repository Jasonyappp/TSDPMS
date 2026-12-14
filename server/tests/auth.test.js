// UC01 Login and role-based access control (Sprint 1).
const { api, login, as, PASSWORD } = require('./helpers');

describe('UC01 Login', () => {
  test('health check is public', async () => {
    const res = await api().get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  test('logs in with an email', async () => {
    const res = await api().post('/api/auth/login').send({ identifier: 'admin@tsdpms.test', password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ email: 'admin@tsdpms.test', role: 'ADMIN' });
    expect(res.body.user.password_hash).toBeUndefined();
  });

  test('logs in with a Student ID in lower case', async () => {
    const res = await api().post('/api/auth/login').send({ identifier: '24wmr00001', password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ role: 'STUDENT', student_id: '24WMR00001' });
  });

  test('logs in with a Staff ID and returns the department', async () => {
    const res = await api().post('/api/auth/login').send({ identifier: 'S2001', password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ role: 'STAFF', staff_id: 'S2001', department: 'DOS' });
  });

  test('A1: wrong password and unknown user give the same 401 message', async () => {
    const wrong = await api().post('/api/auth/login').send({ identifier: 'admin@tsdpms.test', password: 'nope' });
    const unknown = await api().post('/api/auth/login').send({ identifier: 'nobody@tsdpms.test', password: 'nope' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.message).toBe(unknown.body.message);
  });

  test('rejects an empty form with field errors', async () => {
    const res = await api().post('/api/auth/login').send({});
    expect(res.status).toBe(400);
    expect(res.body.details.map((d) => d.field)).toEqual(expect.arrayContaining(['identifier', 'password']));
  });

  test('/me needs a valid token', async () => {
    expect((await api().get('/api/auth/me')).status).toBe(401);
    expect((await api().get('/api/auth/me').set('Authorization', 'Bearer not-a-token')).status).toBe(401);

    const token = await login('guard@tsdpms.test');
    const res = await api().get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ role: 'GUARD', staff_id: 'G3001' });
  });

  test('role-based access: a student cannot open admin APIs', async () => {
    const student = await as('student1@tsdpms.test');
    expect((await student.get('/api/users')).status).toBe(403);
    expect((await student.get('/api/offences')).status).toBe(403);
  });
});
