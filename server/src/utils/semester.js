// Works out the academic semester of a date, stored in OFFENCE.semester
// in the form "2026/27 S1" (Table 4.30).
// Placeholder calendar until the official TAR UMT calendar is confirmed:
// the academic year starts in July; S1 = July–December, S2 = January–June.
// Change ACADEMIC_YEAR_START_MONTH (and the client copy in
// client/src/utils/semester.js) if the calendar is different.
const ACADEMIC_YEAR_START_MONTH = 7; // July

// date: 'YYYY-MM-DD'
function semesterOf(date) {
  const [year, month] = date.split('-').map(Number);
  const startYear = month >= ACADEMIC_YEAR_START_MONTH ? year : year - 1;
  const term = month >= ACADEMIC_YEAR_START_MONTH ? 1 : 2;
  return `${startYear}/${String((startYear + 1) % 100).padStart(2, '0')} S${term}`;
}

module.exports = { semesterOf };
