// Add / Edit Offence Category form (UC03). The fine amount and payment period
// only apply to a fine, and the appeal period only when an appeal is allowed.
import { useState } from 'react'
import api, { getErrorMessage, getFieldErrors } from '../../api/client'
import Modal from '../../components/Modal'
import { PENALTY_TYPE_LABEL } from '../../constants/enums'
import { DEPARTMENTS, FACULTIES } from '../../constants/organisation'

const FACULTY_CODES = new Set(FACULTIES.map((f) => f.code))

const EMPTY = {
  category_name: '',
  description: '',
  responsible_department: '',
  default_penalty_type: 'FINE',
  default_penalty: '',
  payment_due_days: 14,
  allow_appeal: true,
  appeal_period_days: 7,
  repeat_alert_threshold: 3,
}

function Field({ id, label, error, hint, children }) {
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label">{label}</label>
      {children}
      {hint && !error && <div className="form-text">{hint}</div>}
      {error && <div className="invalid-feedback d-block">{error}</div>}
    </div>
  )
}

export default function CategoryFormModal({ category, onClose, onSaved }) {
  const isNew = !category
  const [form, setForm] = useState(() => {
    if (!category) return EMPTY
    const values = { ...EMPTY }
    for (const key of Object.keys(EMPTY)) values[key] = category[key]
    // Show sensible defaults if the type or appeal setting is switched on later.
    if (category.default_penalty_type !== 'FINE') {
      values.default_penalty = ''
      values.payment_due_days = 14
    }
    if (!category.allow_appeal) values.appeal_period_days = 7
    return values
  })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const isFine = form.default_penalty_type === 'FINE'

  function set(name, value) {
    setForm((f) => ({ ...f, [name]: value }))
  }

  const cls = (name, base = 'form-control') => `${base} ${errors[name] ? 'is-invalid' : ''}`

  async function handleSubmit(event) {
    event.preventDefault()
    setErrors({})
    setFormError('')
    setSaving(true)

    const payload = {
      ...form,
      payment_due_days: form.payment_due_days === '' ? null : Number(form.payment_due_days),
      appeal_period_days: form.appeal_period_days === '' ? null : Number(form.appeal_period_days),
      repeat_alert_threshold: form.repeat_alert_threshold === '' ? null : Number(form.repeat_alert_threshold),
    }

    try {
      const { data } = isNew
        ? await api.post('/categories', payload)
        : await api.put(`/categories/${category.category_id}`, payload)
      onSaved(data.category, isNew)
    } catch (err) {
      setErrors(getFieldErrors(err))
      setFormError(getErrorMessage(err))
      setSaving(false)
    }
  }

  return (
    <Modal
      title={isNew ? 'Add Offence Category' : `Edit Category: ${category.category_name}`}
      onClose={() => !saving && onClose()}
      size="lg"
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" disabled={saving} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="category-form" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : isNew ? 'Add Category' : 'Save Changes'}
          </button>
        </>
      }
    >
      <form id="category-form" onSubmit={handleSubmit} noValidate>
        {formError && <div className="alert alert-danger py-2">{formError}</div>}
        {!isNew && (
          <div className="alert alert-info py-2 small">
            Changes apply to new offences only. Offences already recorded keep their penalty.
          </div>
        )}

        <div className="row">
          <div className="col-md-6">
            <Field id="cat-name" label="Category name" error={errors.category_name}>
              <input
                id="cat-name"
                className={cls('category_name')}
                maxLength={50}
                autoFocus
                value={form.category_name}
                onChange={(e) => set('category_name', e.target.value)}
              />
            </Field>
          </div>
          <div className="col-md-6">
            <Field
              id="cat-dept"
              label="Responsible department"
              error={errors.responsible_department}
              hint="Staff of this department handle these offences and their appeals."
            >
              <select
                id="cat-dept"
                className={cls('responsible_department', 'form-select')}
                value={form.responsible_department}
                onChange={(e) => set('responsible_department', e.target.value)}
              >
                <option value="">Select a department</option>
                <optgroup label="Faculties and centres">
                  {FACULTIES.map((d) => (
                    <option key={d.code} value={d.code}>{d.code} – {d.name}</option>
                  ))}
                </optgroup>
                <optgroup label="Departments and offices">
                  {DEPARTMENTS.filter((d) => !FACULTY_CODES.has(d.code)).map((d) => (
                    <option key={d.code} value={d.code}>{d.code} – {d.name}</option>
                  ))}
                </optgroup>
              </select>
            </Field>
          </div>
        </div>

        <Field id="cat-desc" label="Description" error={errors.description}>
          <textarea
            id="cat-desc"
            className={cls('description')}
            rows={2}
            maxLength={1000}
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
          />
        </Field>

        <div className="row">
          <div className="col-md-4">
            <Field id="cat-type" label="Default penalty type" error={errors.default_penalty_type}>
              <select
                id="cat-type"
                className={cls('default_penalty_type', 'form-select')}
                value={form.default_penalty_type}
                onChange={(e) => set('default_penalty_type', e.target.value)}
              >
                {Object.entries(PENALTY_TYPE_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </Field>
          </div>
          {isFine && (
            <>
              <div className="col-md-4">
                <Field id="cat-amount" label="Default fine (RM)" error={errors.default_penalty}>
                  <input
                    id="cat-amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    inputMode="decimal"
                    className={cls('default_penalty')}
                    value={form.default_penalty}
                    onChange={(e) => set('default_penalty', e.target.value)}
                  />
                </Field>
              </div>
              <div className="col-md-4">
                <Field id="cat-due" label="Payment due (days)" error={errors.payment_due_days}>
                  <input
                    id="cat-due"
                    type="number"
                    min="1"
                    max="365"
                    className={cls('payment_due_days')}
                    value={form.payment_due_days}
                    onChange={(e) => set('payment_due_days', e.target.value)}
                  />
                </Field>
              </div>
            </>
          )}
        </div>

        <div className="row">
          <div className="col-md-4">
            <div className="mb-3">
              <span className="form-label d-block">Appeal</span>
              <div className="form-check form-switch mt-2">
                <input
                  id="cat-appeal"
                  type="checkbox"
                  className="form-check-input"
                  checked={form.allow_appeal}
                  onChange={(e) => set('allow_appeal', e.target.checked)}
                />
                <label htmlFor="cat-appeal" className="form-check-label">Students may appeal</label>
              </div>
            </div>
          </div>
          {form.allow_appeal && (
            <div className="col-md-4">
              <Field id="cat-appeal-days" label="Appeal period (days)" error={errors.appeal_period_days}>
                <input
                  id="cat-appeal-days"
                  type="number"
                  min="1"
                  max="90"
                  className={cls('appeal_period_days')}
                  value={form.appeal_period_days}
                  onChange={(e) => set('appeal_period_days', e.target.value)}
                />
              </Field>
            </div>
          )}
          <div className="col-md-4">
            <Field
              id="cat-threshold"
              label="Repeat alert after"
              error={errors.repeat_alert_threshold}
              hint="Number of offences in this category before the department is alerted."
            >
              <input
                id="cat-threshold"
                type="number"
                min="1"
                max="99"
                className={cls('repeat_alert_threshold')}
                value={form.repeat_alert_threshold}
                onChange={(e) => set('repeat_alert_threshold', e.target.value)}
              />
            </Field>
          </div>
        </div>
      </form>
    </Modal>
  )
}
