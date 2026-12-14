// Same rule as server/src/utils/semester.js (placeholder calendar: the
// academic year starts in July; S1 = July–December, S2 = January–June).
// The server works out the semester again when the offence is saved.
const ACADEMIC_YEAR_START_MONTH = 7

export function semesterOf(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return ''
  const [year, month] = date.split('-').map(Number)
  const startYear = month >= ACADEMIC_YEAR_START_MONTH ? year : year - 1
  const term = month >= ACADEMIC_YEAR_START_MONTH ? 1 : 2
  return `${startYear}/${String((startYear + 1) % 100).padStart(2, '0')} S${term}`
}
