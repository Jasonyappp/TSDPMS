// UC04 Update Offence Record: change the details, penalty or status of an
// offence, with a reason that is shown to the student.
import { useEffect, useState } from 'react'
import api, { getErrorMessage, getFieldErrors } from '../../api/client'
import Modal from '../../components/Modal'
import { OFFENCE_STATUS_LABEL } from '../../constants/enums'
import { useAuth } from '../../context/AuthContext'
import { ROLES } from '../../constants/roles'
import { formatTime } from '../../utils/format'
import OffenceFields from './OffenceFields'
import { toPayload } from './offenceForm'

const EDITABLE_STATUS = ['OPEN', 'RESOLVED', 'CANCELLED']

export default function EditOffenceModal({ offence, onClose, onSaved }) {
  const { user } = useAuth()
  const paid = offence.penalty_status === 'PAID'
  const underAppeal = offence.offence_status === 'UNDER_APPEAL'
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState({
    category_id: String(offence.category_id),
    offence_date: offence.offence_date,
    offence_time: formatTime(offence.offence_time),
    location: offence.location,
    course_code: offence.course_code || '',
    description: offence.description,
    vehicle_plate_no: offence.vehicle_plate_no || '',
    is_clamped: offence.is_clamped,
    penalty_type: offence.penalty_type,
    penalty_amount: offence.penalty_type === 'FINE' ? Number(offence.penalty_amount).toFixed(2) : '',
    due_date: offence.due_date || '',
    waived: offence.penalty_status === 'WAIVED',
    offence_status: offence.offence_status,
    update_remarks: '',
  })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  // Staff can only move the offence to a category of their own department.
  useEffect(() => {
    const params = user.role === ROLES.ADMIN ? { includeInactive: true } : {}
    api
      .get('/categories', { params })
      .then(({ data }) => {
        const list = data.categories.filter(
          (c) => user.role === ROLES.ADMIN || c.responsible_department === user.department || c.category_id === offence.category_id,
        )
        // Keep the current category in the list even if it is now inactive.
        if (!list.some((c) => c.category_id === offence.category_id)) list.push({ ...offence.category, is_active: false })
        setCategories(list)
      })
      .catch((err) => setFormError(getErrorMessage(err)))
  }, [user, offence])

  async function handleSubmit(event) {
    event.preventDefault()
    setErrors({})
    setFormError('')
    setSaving(true)
    const payload = {
      ...toPayload(form),
      penalty_status: form.penalty_type === 'FINE' && !paid ? (form.waived ? 'WAIVED' : 'UNPAID') : undefined,
      offence_status: underAppeal ? undefined : form.offence_status,
      update_remarks: form.update_remarks,
    }
    try {
      const { data } = await api.put(`/offences/${offence.offence_id}`, payload)
      onSaved(data.offence)
    } catch (err) {
      setErrors(getFieldErrors(err))
      setFormError(getErrorMessage(err))
      setSaving(false)
    }
  }

  return (
    <Modal
      title="Edit Offence"
      size="lg"
      onClose={() => !saving && onClose()}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" disabled={saving} onClick={onClose}>Cancel</button>
          <button type="submit" form="offence-edit-form" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </>
      }
    >
      <form id="offence-edit-form" onSubmit={handleSubmit} noValidate>
        {formError && <div className="alert alert-danger py-2">{formError}</div>}

        <OffenceFields
          form={form}
          setForm={setForm}
          errors={errors}
          categories={categories}
          showPlate={Boolean(offence.vehicle_plate_no)}
          penaltyLocked={paid}
          idPrefix="edit"
        />

        <div className="row">
          {form.penalty_type === 'FINE' && !paid && (
            <div className="col-md-6">
              <div className="form-check form-switch mb-3">
                <input id="edit-waived" type="checkbox" className="form-check-input" checked={form.waived} onChange={(e) => setForm((f) => ({ ...f, waived: e.target.checked }))} />
                <label htmlFor="edit-waived" className="form-check-label">Waive this fine</label>
              </div>
            </div>
          )}
          <div className="col-md-6">
            <div className="mb-3">
              <label htmlFor="edit-status" className="form-label">Offence status</label>
              <select
                id="edit-status"
                className={`form-select ${errors.offence_status ? 'is-invalid' : ''}`}
                value={form.offence_status}
                disabled={underAppeal}
                onChange={(e) => setForm((f) => ({ ...f, offence_status: e.target.value }))}
              >
                {(underAppeal ? ['UNDER_APPEAL'] : EDITABLE_STATUS).map((s) => (
                  <option key={s} value={s}>{OFFENCE_STATUS_LABEL[s]}</option>
                ))}
              </select>
              {underAppeal && <div className="form-text">The status is set by the appeal decision.</div>}
              {errors.offence_status && <div className="invalid-feedback d-block">{errors.offence_status}</div>}
            </div>
          </div>
        </div>

        <div className="mb-1">
          <label htmlFor="edit-remarks" className="form-label">Reason for the change</label>
          <textarea
            id="edit-remarks"
            className={`form-control ${errors.update_remarks ? 'is-invalid' : ''}`}
            rows={2}
            maxLength={255}
            value={form.update_remarks}
            placeholder={offence.penalty_type === 'REFERRED' ? 'e.g. Decision of the Student Disciplinary Committee' : 'e.g. Wrong location recorded'}
            onChange={(e) => setForm((f) => ({ ...f, update_remarks: e.target.value }))}
          />
          {errors.update_remarks ? (
            <div className="invalid-feedback d-block">{errors.update_remarks}</div>
          ) : (
            <div className="form-text">The student is notified of the change and this reason.</div>
          )}
        </div>
      </form>
    </Modal>
  )
}
