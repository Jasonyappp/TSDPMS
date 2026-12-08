'use strict';
// Sample offence categories for development. Names, departments and amounts
// are placeholders until they are confirmed with the Security Department and
// the faculty; the administrator can change them in the system later (UC03).

const CATEGORIES = [
  {
    category_name: 'Parking Violation',
    description: 'Parking without a valid sticker, in a restricted area, in a reserved bay, or outside a marked bay.',
    responsible_department: 'Security Department',
    default_penalty_type: 'FINE',
    default_penalty: 50.0,
    payment_due_days: 14,
    allow_appeal: true,
    appeal_period_days: 7,
    repeat_alert_threshold: 3,
  },
  {
    category_name: 'Dress Code Violation',
    description: 'Attire that does not follow the University dress code.',
    responsible_department: 'Department of Student Affairs',
    default_penalty_type: 'FINE',
    default_penalty: 20.0,
    payment_due_days: 14,
    allow_appeal: true,
    appeal_period_days: 7,
    repeat_alert_threshold: 3,
  },
  {
    category_name: 'Attendance Violation',
    description: 'Unexplained absence from classes below the required attendance.',
    responsible_department: 'FOCS',
    default_penalty_type: 'BARRED',
    default_penalty: 0.0,
    payment_due_days: 0,
    allow_appeal: true,
    appeal_period_days: 7,
    repeat_alert_threshold: 2,
  },
  {
    category_name: 'Free-Rider',
    description: 'Not contributing to group assignment work.',
    responsible_department: 'FOCS',
    default_penalty_type: 'REPRIMAND',
    default_penalty: 0.0,
    payment_due_days: 0,
    allow_appeal: true,
    appeal_period_days: 7,
    repeat_alert_threshold: 2,
  },
  {
    category_name: 'Document Forgery',
    description: 'Submitting a forged medical certificate, police report or other document.',
    responsible_department: 'FOCS',
    default_penalty_type: 'REFERRED',
    default_penalty: 0.0,
    payment_due_days: 0,
    allow_appeal: false,
    appeal_period_days: 0,
    repeat_alert_threshold: 1,
  },
];

module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkInsert(
      'offence_category',
      CATEGORIES.map((c) => ({ ...c, is_active: true }))
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('offence_category', {
      category_name: CATEGORIES.map((c) => c.category_name),
    });
  },
};
