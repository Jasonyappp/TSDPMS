// UC06 Record Offence, UC04 Search and Update Offence Record (Sprint 2),
// and the offence change history (audit_log).
const { as, unique } = require('./helpers');
const { Vehicle, Notification, Offence } = require('../src/models');
const { todayMY, addDays } = require('../src/utils/dates');

const STUDENT_ID = '24WMR00001';
const today = todayMY();

let admin;
let focs; // FOCS lecturer
let security; // Department of Security officer (staff)
let guard;
let categoryId; // name -> id of the seeded categories

beforeAll(async () => {
  [admin, focs, security, guard] = await Promise.all([
    as('admin@tsdpms.test'),
    as('staff.focs@tsdpms.test'),
    as('staff.security@tsdpms.test'),
    as('guard@tsdpms.test'),
  ]);
  const res = await admin.get('/api/categories?includeInactive=true');
  const byName = Object.fromEntries(res.body.categories.map((c) => [c.category_name, c.category_id]));
  categoryId = (name) => {
    if (!byName[name]) throw new Error(`Seeded category not found: ${name}`);
    return byName[name];
  };
});

function parkingOffence(overrides = {}) {
  return {
    category_id: categoryId('Parking Violation'),
    offence_date: today,
    offence_time: '10:30',
    location: 'Block K car park',
    description: 'Parked in a reserved bay',
    penalty_type: 'FINE',
    penalty_amount: 50,
    ...overrides,
  };
}

// The body PUT /api/offences/:id needs, built from an offence the API returned.
function editBody(offence, overrides = {}) {
  return {
    category_id: offence.category.category_id,
    offence_date: offence.offence_date,
    offence_time: offence.offence_time.slice(0, 5),
    location: offence.location,
    course_code: offence.course_code || '',
    description: offence.description,
    vehicle_plate_no: offence.vehicle_plate_no || '',
    is_clamped: offence.is_clamped,
    penalty_type: offence.penalty_type,
    penalty_amount: offence.penalty_amount,
    due_date: offence.due_date || '',
    penalty_status: offence.penalty_status,
    offence_status: offence.offence_status,
    update_remarks: 'Updated by an automated test',
    ...overrides,
  };
}

describe('Student lookup for the Record Offence form', () => {
  test('finds a student by Student ID, ignoring case', async () => {
    const res = await guard.get('/api/students?id=24wmr00001');
    expect(res.status).toBe(200);
    expect(res.body.student).toMatchObject({ student_id: STUDENT_ID, full_name: 'Demo Student One' });
  });

  test('A2: an unknown Student ID gives 404', async () => {
    expect((await guard.get('/api/students?id=99XXX99999')).status).toBe(404);
  });

  test('finds the owner of an approved vehicle by plate, ignoring spaces', async () => {
    const plate = `TST${unique()}`;
    await Vehicle.create({ student_id: STUDENT_ID, plate_no: plate, vehicle_type: 'CAR', reg_card_path: 'test', reg_status: 'APPROVED' });
    const res = await guard.get(`/api/students?plate=${plate.slice(0, 3)} ${plate.slice(3).toLowerCase()}`);
    expect(res.status).toBe(200);
    expect(res.body.student.student_id).toBe(STUDENT_ID);
  });

  test('A1: a plate with no approved registration returns no student', async () => {
    const plate = `PND${unique()}`;
    await Vehicle.create({ student_id: STUDENT_ID, plate_no: plate, vehicle_type: 'CAR', reg_card_path: 'test', reg_status: 'PENDING' });
    const res = await guard.get(`/api/students?plate=${plate}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ student: null, plate_no: plate });
  });

  test('needs a Student ID or a plate, and is not open to students', async () => {
    expect((await guard.get('/api/students')).status).toBe(400);
    const student = await as(STUDENT_ID);
    expect((await student.get(`/api/students?id=${STUDENT_ID}`)).status).toBe(403);
  });
});

describe('UC06 Record Offence', () => {
  test('a guard records a parking offence by an approved plate, and the student is notified', async () => {
    const plate = `APR${unique()}`;
    await Vehicle.create({ student_id: STUDENT_ID, plate_no: plate, vehicle_type: 'CAR', reg_card_path: 'test', reg_status: 'APPROVED' });

    const res = await guard.post('/api/offences', parkingOffence({ vehicle_plate_no: plate, is_clamped: true }));
    expect(res.status).toBe(201);
    const offence = res.body.offence;
    expect(offence).toMatchObject({
      student_id: STUDENT_ID,
      vehicle_plate_no: plate,
      is_clamped: true,
      penalty_type: 'FINE',
      penalty_amount: 50,
      penalty_status: 'UNPAID',
      offence_status: 'OPEN',
      offence_time: '10:30:00',
      due_date: addDays(today, 14),
    });
    expect(offence.semester).toMatch(/^\d{4}\/\d{2} S[12]$/);

    const notes = await Notification.count({ where: { offence_id: offence.offence_id } });
    expect(notes).toBe(1);
  });

  test('A1: an unknown plate is saved as Pending Identification, with no notification', async () => {
    const plate = `UNK${unique()}`;
    const res = await guard.post('/api/offences', parkingOffence({ vehicle_plate_no: plate }));
    expect(res.status).toBe(201);
    expect(res.body.offence.student_id).toBeNull();
    expect(await Notification.count({ where: { offence_id: res.body.offence.offence_id } })).toBe(0);

    const pending = await security.get('/api/offences?pending=true&pageSize=100');
    expect(pending.body.items.map((o) => o.offence_id)).toContain(res.body.offence.offence_id);
  });

  test('A4: a guard cannot record an offence of another department', async () => {
    const res = await guard.post(
      '/api/offences',
      parkingOffence({ student_id: STUDENT_ID, category_id: categoryId('Dress Code Violation') })
    );
    expect(res.status).toBe(403);
  });

  test('A3: a penalty other than a fine has no amount and is Not Applicable', async () => {
    const res = await focs.post('/api/offences', {
      student_id: STUDENT_ID,
      category_id: categoryId('Attendance Violation'),
      offence_date: today,
      offence_time: '09:00',
      location: 'Lecture hall',
      course_code: 'bacs3403',
      description: 'Attendance below 80%',
      penalty_type: 'BARRED',
      penalty_amount: 30,
    });
    expect(res.status).toBe(201);
    expect(res.body.offence).toMatchObject({
      penalty_type: 'BARRED',
      penalty_amount: 0,
      due_date: null,
      penalty_status: 'NOT_APPLICABLE',
      course_code: 'BACS3403',
    });
  });

  test('rejects a future date, an unknown student and missing fields', async () => {
    const future = await guard.post('/api/offences', parkingOffence({ student_id: STUDENT_ID, offence_date: addDays(today, 1) }));
    expect(future.status).toBe(400);
    expect(future.body.details.map((d) => d.field)).toContain('offence_date');

    const unknown = await guard.post('/api/offences', parkingOffence({ student_id: '99XXX99999' }));
    expect(unknown.status).toBe(400);
    expect(unknown.body.details.map((d) => d.field)).toContain('student_id');

    const neither = await guard.post('/api/offences', parkingOffence());
    expect(neither.status).toBe(400);

    const empty = await guard.post('/api/offences', {});
    expect(empty.status).toBe(400);
    expect(empty.body.details.map((d) => d.field)).toEqual(
      expect.arrayContaining(['category_id', 'offence_date', 'offence_time', 'location', 'description', 'penalty_type'])
    );
  });

  test('students and administrators cannot record offences', async () => {
    const student = await as(STUDENT_ID);
    expect((await student.post('/api/offences', parkingOffence({ student_id: STUDENT_ID }))).status).toBe(403);
    expect((await admin.post('/api/offences', parkingOffence({ student_id: STUDENT_ID }))).status).toBe(403);
  });
});

describe('UC04 Search and Update Offence Record', () => {
  let dosOffence; // a parking offence handled by the Department of Security

  beforeAll(async () => {
    const res = await guard.post('/api/offences', parkingOffence({ student_id: STUDENT_ID, location: `Gate ${unique()}` }));
    dosOffence = res.body.offence;
  });

  test('searches by location and filters by category', async () => {
    const res = await security.get(
      `/api/offences?search=${encodeURIComponent(dosOffence.location)}&category_id=${dosOffence.category.category_id}`
    );
    expect(res.status).toBe(200);
    expect(res.body.items.map((o) => o.offence_id)).toEqual([dosOffence.offence_id]);
  });

  test('guards only see the offences they recorded', async () => {
    const own = await focs.post('/api/offences', {
      student_id: STUDENT_ID,
      category_id: categoryId('Free-Rider'),
      offence_date: today,
      offence_time: '14:00',
      location: 'Lab 3',
      description: 'Did not contribute to the assignment',
      penalty_type: 'REPRIMAND',
    });
    expect(own.status).toBe(201);

    const list = await guard.get('/api/offences?pageSize=100');
    expect(list.body.items.length).toBeGreaterThan(0);
    expect(list.body.items.every((o) => o.reporter.user_id === dosOffence.reporter.user_id)).toBe(true);
    expect((await guard.get(`/api/offences/${own.body.offence.offence_id}`)).status).toBe(404);
  });

  test('A3: another department\'s offence is read-only', async () => {
    const view = await focs.get(`/api/offences/${dosOffence.offence_id}`);
    expect(view.status).toBe(200);
    expect(view.body.offence.can_edit).toBe(false);

    const res = await focs.put(`/api/offences/${dosOffence.offence_id}`, editBody(dosOffence, { location: 'Changed' }));
    expect(res.status).toBe(403);
  });

  test('guards cannot update offences', async () => {
    expect((await guard.put(`/api/offences/${dosOffence.offence_id}`, editBody(dosOffence))).status).toBe(403);
  });

  test('a reason for the change is required', async () => {
    const res = await security.put(`/api/offences/${dosOffence.offence_id}`, editBody(dosOffence, { update_remarks: '  ' }));
    expect(res.status).toBe(400);
    expect(res.body.details.map((d) => d.field)).toContain('update_remarks');
  });

  test('the department waives the fine, the student is notified, and the change is in the history', async () => {
    const before = await Notification.count({ where: { offence_id: dosOffence.offence_id } });
    const res = await security.put(
      `/api/offences/${dosOffence.offence_id}`,
      editBody(dosOffence, { penalty_status: 'WAIVED', offence_status: 'RESOLVED', update_remarks: 'First offence, fine waived' })
    );
    expect(res.status).toBe(200);
    expect(res.body.offence).toMatchObject({ penalty_status: 'WAIVED', offence_status: 'RESOLVED', update_remarks: 'First offence, fine waived' });
    expect(await Notification.count({ where: { offence_id: dosOffence.offence_id } })).toBe(before + 1);

    const history = await security.get(`/api/offences/${dosOffence.offence_id}/history`);
    expect(history.status).toBe(200);
    expect(history.body.history.map((h) => h.action)).toEqual(['CREATE', 'UPDATE']);
    expect(history.body.category_names).toEqual({ [dosOffence.category.category_id]: 'Parking Violation' });

    const [created, updated] = history.body.history;
    expect(created.changed_by).toMatchObject({ full_name: 'Demo Security Guard', role: 'GUARD' });
    expect(created.changes).toMatchObject({ student_id: STUDENT_ID, penalty_status: 'UNPAID' });
    expect(updated.changed_by).toMatchObject({ full_name: 'Demo Security Officer', role: 'STAFF' });
    expect(updated.remarks).toBe('First offence, fine waived');
    expect(updated.changes).toEqual({
      penalty_status: { from: 'UNPAID', to: 'WAIVED' },
      offence_status: { from: 'OPEN', to: 'RESOLVED' },
    });
  });

  test('saving with no field changed still records who saved it and why', async () => {
    const current = (await security.get(`/api/offences/${dosOffence.offence_id}`)).body.offence;
    await security.put(`/api/offences/${dosOffence.offence_id}`, editBody(current, { update_remarks: 'Checked again' }));
    const history = (await security.get(`/api/offences/${dosOffence.offence_id}/history`)).body.history;
    expect(history.at(-1)).toMatchObject({ action: 'UPDATE', changes: null, remarks: 'Checked again' });
  });

  test('A1: a paid penalty cannot be changed, but other details can', async () => {
    const created = await guard.post('/api/offences', parkingOffence({ student_id: STUDENT_ID }));
    const id = created.body.offence.offence_id;
    await Offence.update({ penalty_status: 'PAID' }, { where: { offence_id: id } });
    const paid = (await security.get(`/api/offences/${id}`)).body.offence;

    const amount = await security.put(`/api/offences/${id}`, editBody(paid, { penalty_amount: 10 }));
    expect(amount.status).toBe(400);
    expect(amount.body.details.map((d) => d.field)).toContain('penalty_amount');

    const location = await security.put(`/api/offences/${id}`, editBody(paid, { location: 'Block A car park' }));
    expect(location.status).toBe(200);
    expect(location.body.offence).toMatchObject({ location: 'Block A car park', penalty_status: 'PAID' });
  });

  test('the history follows the same access rules as the record', async () => {
    const student = await as(STUDENT_ID);
    expect((await student.get(`/api/offences/${dosOffence.offence_id}/history`)).status).toBe(403);
    expect((await admin.get('/api/offences/999999/history')).status).toBe(404);
  });
});
