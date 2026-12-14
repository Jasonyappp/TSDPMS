// Date helpers in Malaysia time (UTC+8), the time zone of the database.
const TZ = 'Asia/Kuala_Lumpur';

// 'YYYY-MM-DD' of today in Malaysia.
function todayMY() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
}

// 'YYYY-MM-DD' plus a number of days.
function addDays(date, days) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

module.exports = { todayMY, addDays };
