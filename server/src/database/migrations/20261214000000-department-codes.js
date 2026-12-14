'use strict';
// Sprint 2: departments and faculties are now chosen from the official TAR UMT
// list (src/constants/organisation.js) and stored by code. This changes the
// full names used by the first demo data into their codes.

const RENAMES = [
  ['Security Department', 'DOS'],
  ['Department of Security', 'DOS'],
  ['Department of Student Affairs', 'DSA'],
];

async function rename(queryInterface, pairs) {
  for (const [from, to] of pairs) {
    await queryInterface.bulkUpdate('staff', { department: to }, { department: from });
    await queryInterface.bulkUpdate('offence_category', { responsible_department: to }, { responsible_department: from });
  }
}

module.exports = {
  async up(queryInterface) {
    await rename(queryInterface, RENAMES);
  },

  async down(queryInterface) {
    await rename(queryInterface, [
      ['DOS', 'Security Department'],
      ['DSA', 'Department of Student Affairs'],
    ]);
  },
};
