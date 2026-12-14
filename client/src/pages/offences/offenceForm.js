// Helpers for the offence form (OffenceFields.jsx).
import { addDays } from '../../utils/format'

// Default penalty values of a category for an offence on the given date.
export function categoryDefaults(category, offenceDate) {
  if (!category) return {}
  const isFine = category.default_penalty_type === 'FINE'
  return {
    penalty_type: category.default_penalty_type,
    penalty_amount: isFine ? String(Number(category.default_penalty).toFixed(2)) : '',
    due_date: isFine && offenceDate ? addDays(offenceDate, category.payment_due_days) : '',
  }
}

// Turns the form into the request body for POST/PUT /api/offences.
export function toPayload(form) {
  const isFine = form.penalty_type === 'FINE'
  return {
    category_id: form.category_id ? Number(form.category_id) : null,
    offence_date: form.offence_date,
    offence_time: form.offence_time,
    location: form.location,
    course_code: form.course_code || null,
    description: form.description,
    vehicle_plate_no: form.vehicle_plate_no || null,
    is_clamped: Boolean(form.vehicle_plate_no && form.is_clamped),
    penalty_type: form.penalty_type,
    penalty_amount: isFine ? form.penalty_amount : 0,
    due_date: isFine ? form.due_date || null : null,
  }
}
