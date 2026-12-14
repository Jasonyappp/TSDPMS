// Display helpers shared by the pages.
const TZ = 'Asia/Kuala_Lumpur'

export function formatRM(amount) {
  return `RM ${Number(amount || 0).toFixed(2)}`
}

// 'YYYY-MM-DD' -> '14 Dec 2026'
export function formatDate(date) {
  if (!date) return '—'
  return new Date(`${date}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

// 'HH:MM:SS' -> '10:30'
export function formatTime(time) {
  return time ? time.slice(0, 5) : ''
}

export function formatDateTime(value) {
  if (!value) return '—'
  return new Date(value).toLocaleString('en-GB', { timeZone: TZ, dateStyle: 'medium', timeStyle: 'short' })
}

// Today and the current time in Malaysia, for the default offence date/time.
export function nowMY() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date())
  const get = (type) => parts.find((p) => p.type === type).value
  return { date: `${get('year')}-${get('month')}-${get('day')}`, time: `${get('hour')}:${get('minute')}` }
}

export function addDays(date, days) {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + Number(days || 0))
  return d.toISOString().slice(0, 10)
}
