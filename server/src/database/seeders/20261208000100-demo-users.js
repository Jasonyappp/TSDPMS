'use strict';
// Demo accounts for development and testing only. Every account uses the
// password in DEMO_PASSWORD. Do not run this seeder on a real deployment.

const bcrypt = require('bcryptjs');

const DEMO_PASSWORD = 'Password123!';
const EMAILS = [
  'admin@tsdpms.test',
  'staff.focs@tsdpms.test',
  'staff.security@tsdpms.test',
  'guard@tsdpms.test',
  'student1@tsdpms.test',
  'student2@tsdpms.test',
];

module.exports = {
  async up(queryInterface) {
    const password_hash = await bcrypt.hash(DEMO_PASSWORD, 10);
    const created_at = new Date();

    await queryInterface.bulkInsert('user', [
      { email: EMAILS[0], password_hash, full_name: 'System Administrator', role: 'ADMIN', status: 'ACTIVE', created_at },
      { email: EMAILS[1], password_hash, full_name: 'Demo FOCS Lecturer', role: 'STAFF', status: 'ACTIVE', created_at },
      { email: EMAILS[2], password_hash, full_name: 'Demo Security Officer', role: 'STAFF', status: 'ACTIVE', created_at },
      { email: EMAILS[3], password_hash, full_name: 'Demo Security Guard', role: 'GUARD', status: 'ACTIVE', created_at },
      { email: EMAILS[4], password_hash, full_name: 'Demo Student One', role: 'STUDENT', status: 'ACTIVE', created_at },
      { email: EMAILS[5], password_hash, full_name: 'Demo Student Two', role: 'STUDENT', status: 'ACTIVE', created_at },
    ]);

    // Look up the generated IDs instead of assuming they start at 1.
    const [rows] = await queryInterface.sequelize.query(
      'SELECT user_id, email FROM `user` WHERE email IN (:emails)',
      { replacements: { emails: EMAILS } }
    );
    const idOf = Object.fromEntries(rows.map((r) => [r.email, r.user_id]));

    await queryInterface.bulkInsert('staff', [
      { staff_id: 'S1001', user_id: idOf[EMAILS[1]], department: 'FOCS', position: 'Lecturer' },
      { staff_id: 'S2001', user_id: idOf[EMAILS[2]], department: 'Security Department', position: 'Security Officer' },
      { staff_id: 'G3001', user_id: idOf[EMAILS[3]], department: 'Security Department', position: 'Security Guard' },
    ]);

    await queryInterface.bulkInsert('student', [
      {
        student_id: '24WMR00001',
        user_id: idOf[EMAILS[4]],
        ic_no: '040101100001',
        programme: 'Bachelor of Software Engineering (Honours)',
        faculty: 'FOCS',
        phone_no: '0123456781',
      },
      {
        student_id: '24WMR00002',
        user_id: idOf[EMAILS[5]],
        ic_no: '040202100002',
        programme: 'Bachelor of Software Engineering (Honours)',
        faculty: 'FOCS',
        phone_no: '0123456782',
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('student', { student_id: ['24WMR00001', '24WMR00002'] });
    await queryInterface.bulkDelete('staff', { staff_id: ['S1001', 'S2001', 'G3001'] });
    await queryInterface.bulkDelete('user', { email: EMAILS });
  },
};
