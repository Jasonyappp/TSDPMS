// The offence details used by Record Offence (UC06) and Edit Offence (UC04):
// category, date, time, location, course code, description, plate/clamp and
// penalty. Choosing a category fills in its default penalty and due date.
import { PENALTY_TYPE_LABEL } from '../../constants/enums'
import { unitName } from '../../constants/organisation'
import { addDays } from '../../utils/format'
import { categoryDefaults } from './offenceForm'
import { semesterOf } from '../../utils/semester'

function Field({ id, label, error, hint, children, className = 'mb-3' }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="form-label">{label}</label>
      {children}
      {hint && !error && <div className="form-text">{hint}</div>}
      {error && <div className="invalid-feedback d-block">{error}</div>}
    </div>
  )
}

export default function OffenceFields({ form, setForm, errors, categories, showPlate, penaltyLocked, idPrefix = 'off' }) {
  const category = categories.find((c) => String(c.category_id) === String(form.category_id))
  const isFine = form.penalty_type === 'FINE'
  const cls = (name, base = 'form-control') => `${base} ${errors[name] ? 'is-invalid' : ''}`
  const id = (name) => `${idPrefix}-${name}`

  function set(name, value) {
    setForm((f) => ({ ...f, [name]: value }))
  }

  function chooseCategory(value) {
    const chosen = categories.find((c) => String(c.category_id) === value)
    setForm((f) => ({ ...f, category_id: value, ...(penaltyLocked ? {} : categoryDefaults(chosen, f.offence_date)) }))
  }

  function chooseDate(value) {
    setForm((f) => ({
      ...f,
      offence_date: value,
      // Move the due date with the offence date, keeping the category's period.
      ...(f.penalty_type === 'FINE' && category && value && !penaltyLocked && { due_date: addDays(value, category.payment_due_days) }),
    }))
  }

  return (
    <>
      <Field
        id={id('category')}
        label="Offence category"
        error={errors.category_id}
        hint={category ? `Handled by ${unitName(category.responsible_department)}` : undefined}
      >
        <select
          id={id('category')}
          className={cls('category_id', 'form-select')}
          value={form.category_id}
          onChange={(e) => chooseCategory(e.target.value)}
        >
          <option value="">Select a category</option>
          {categories.map((c) => (
            <option key={c.category_id} value={c.category_id} disabled={!c.is_active}>
              {c.category_name}
              {!c.is_active ? ' (inactive)' : ''}
            </option>
          ))}
        </select>
      </Field>

      <div className="row">
        <div className="col-6 col-md-4">
          <Field id={id('date')} label="Date" error={errors.offence_date}>
            <input id={id('date')} type="date" className={cls('offence_date')} value={form.offence_date} onChange={(e) => chooseDate(e.target.value)} />
          </Field>
        </div>
        <div className="col-6 col-md-4">
          <Field id={id('time')} label="Time" error={errors.offence_time}>
            <input id={id('time')} type="time" className={cls('offence_time')} value={form.offence_time} onChange={(e) => set('offence_time', e.target.value)} />
          </Field>
        </div>
        <div className="col-md-4">
          <Field id={id('semester')} label="Semester" hint="Filled in from the date">
            <input id={id('semester')} className="form-control" value={semesterOf(form.offence_date)} readOnly disabled />
          </Field>
        </div>
      </div>

      <div className="row">
        <div className="col-md-8">
          <Field id={id('location')} label="Location" error={errors.location}>
            <input id={id('location')} className={cls('location')} maxLength={100} value={form.location} onChange={(e) => set('location', e.target.value)} placeholder="e.g. Block D car park" />
          </Field>
        </div>
        <div className="col-md-4">
          <Field id={id('course')} label="Course code (optional)" error={errors.course_code}>
            <input id={id('course')} className={cls('course_code')} maxLength={10} value={form.course_code} onChange={(e) => set('course_code', e.target.value.toUpperCase())} placeholder="e.g. BACS3403" />
          </Field>
        </div>
      </div>

      <Field id={id('description')} label="Description" error={errors.description}>
        <textarea id={id('description')} className={cls('description')} rows={3} maxLength={2000} value={form.description} onChange={(e) => set('description', e.target.value)} />
      </Field>

      {showPlate && (
        <div className="row align-items-end">
          <div className="col-md-6">
            <Field id={id('plate')} label="Vehicle plate number" error={errors.vehicle_plate_no}>
              <input id={id('plate')} className={cls('vehicle_plate_no')} maxLength={15} value={form.vehicle_plate_no} onChange={(e) => set('vehicle_plate_no', e.target.value.toUpperCase())} />
            </Field>
          </div>
          <div className="col-md-6">
            <div className="form-check form-switch mb-3">
              <input id={id('clamped')} type="checkbox" className="form-check-input" checked={form.is_clamped} disabled={!form.vehicle_plate_no} onChange={(e) => set('is_clamped', e.target.checked)} />
              <label htmlFor={id('clamped')} className="form-check-label">Vehicle has been clamped</label>
            </div>
          </div>
        </div>
      )}

      <fieldset className="border rounded p-3 mb-3">
        <legend className="float-none w-auto px-2 fs-6 mb-0">Penalty</legend>
        {penaltyLocked && <div className="alert alert-info py-2 small">This penalty has been paid and cannot be changed.</div>}
        <div className="row">
          <div className="col-md-4">
            <Field id={id('ptype')} label="Penalty type" error={errors.penalty_type}>
              <select id={id('ptype')} className={cls('penalty_type', 'form-select')} value={form.penalty_type} disabled={penaltyLocked} onChange={(e) => set('penalty_type', e.target.value)}>
                {Object.entries(PENALTY_TYPE_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </Field>
          </div>
          {isFine && (
            <>
              <div className="col-6 col-md-4">
                <Field id={id('amount')} label="Fine (RM)" error={errors.penalty_amount}>
                  <input id={id('amount')} type="number" min="0.01" step="0.01" inputMode="decimal" className={cls('penalty_amount')} value={form.penalty_amount} disabled={penaltyLocked} onChange={(e) => set('penalty_amount', e.target.value)} />
                </Field>
              </div>
              <div className="col-6 col-md-4">
                <Field id={id('due')} label="Due date" error={errors.due_date}>
                  <input id={id('due')} type="date" className={cls('due_date')} value={form.due_date} disabled={penaltyLocked} onChange={(e) => set('due_date', e.target.value)} />
                </Field>
              </div>
            </>
          )}
          {!isFine && (
            <div className="col-md-8 d-flex align-items-center">
              <p className="text-secondary small mb-3">No payment is needed for this penalty type.</p>
            </div>
          )}
        </div>
      </fieldset>
    </>
  )
}
