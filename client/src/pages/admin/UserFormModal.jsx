// Add / Edit User form used on the User Accounts page (UC02).
// The profile fields change with the role: students have a Student ID, IC
// number, programme, faculty and phone; staff and guards have a Staff ID,
// department and position.
import { useState } from 'react'
import api, { getErrorMessage, getFieldErrors } from '../../api/client'
import Modal from '../../components/Modal'
import { ROLE_LABEL, ROLES } from '../../constants/roles'
import { DEPARTMENTS, FACULTIES } from '../../constants/organisation'
import { PROGRAMMES } from '../../constants/programmes'

const { ADMIN, STAFF, GUARD, STUDENT } = ROLES

const EMPTY_STUDENT = { student_id: '', ic_no: '', programme: '', faculty: '', phone_no: '' }
const FACULTY_CODES = new Set(FACULTIES.map((f) => f.code))

const EMPTY_STAFF = { staff_id: '', department: '', position: '' }

function profileType(role) {
  if (role === STUDENT) return 'student'
  if (role === STAFF || role === GUARD) return 'staff'
  return null
}

// Roles the account may be given. A new account can have any role; an
// existing one can only move between Staff and Security Guard, because the
// other roles use a different profile.
function allowedRoles(user) {
  if (!user) return [ADMIN, STAFF, GUARD, STUDENT]
  if (profileType(user.role) === 'staff') return [STAFF, GUARD]
  return [user.role]
}

function Field({ id, label, error, children, hint }) {
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label">{label}</label>
      {children}
      {hint && !error && <div className="form-text">{hint}</div>}
      {error && <div className="invalid-feedback d-block">{error}</div>}
    </div>
  )
}

export default function UserFormModal({ user, isSelf, onClose, onSaved }) {
  const isNew = !user
  const [form, setForm] = useState(() => ({
    full_name: user?.full_name ?? '',
    email: user?.email ?? '',
    role: user?.role ?? STUDENT,
    student: { ...EMPTY_STUDENT, ...user?.student },
    staff: { ...EMPTY_STAFF, ...user?.staff },
  }))
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const type = profileType(form.role)

  function set(name, value) {
    setForm((f) => ({ ...f, [name]: value }))
  }

  function setProfile(group, name, value) {
    setForm((f) => {
      const profile = { ...f[group], [name]: value }
      // A programme belongs to one faculty, so choosing another faculty clears it.
      if (group === 'student' && name === 'faculty') profile.programme = ''
      return { ...f, [group]: profile }
    })
  }

  // A <select> for a profile field, e.g. the faculty or department.
  function select(name, group, children, disabled = false) {
    const key = `${group}.${name}`
    return (
      <select
        id={`user-${key}`}
        className={`form-select ${errors[key] ? 'is-invalid' : ''}`}
        disabled={disabled}
        value={form[group][name]}
        onChange={(e) => setProfile(group, name, e.target.value)}
      >
        {children}
      </select>
    )
  }

  function input(name, { group, ...props } = {}) {
    const key = group ? `${group}.${name}` : name
    const value = group ? form[group][name] : form[name]
    return (
      <input
        id={`user-${key}`}
        className={`form-control ${errors[key] ? 'is-invalid' : ''}`}
        value={value}
        onChange={(e) => (group ? setProfile(group, name, e.target.value) : set(name, e.target.value))}
        {...props}
      />
    )
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setErrors({})
    setFormError('')
    setSaving(true)

    const payload = { full_name: form.full_name, email: form.email, role: form.role }
    if (type === 'student') payload.student = form.student
    if (type === 'staff') payload.staff = form.staff

    try {
      const { data } = isNew ? await api.post('/users', payload) : await api.put(`/users/${user.user_id}`, payload)
      onSaved(isNew ? data : data.user, isNew)
    } catch (err) {
      const fieldErrors = getFieldErrors(err)
      setErrors(fieldErrors)
      setFormError(getErrorMessage(err))
      setSaving(false)
    }
  }

  return (
    <Modal
      title={isNew ? 'Add User' : `Edit User: ${user.full_name}`}
      onClose={() => !saving && onClose()}
      size="lg"
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" disabled={saving} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="user-form" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : isNew ? 'Create Account' : 'Save Changes'}
          </button>
        </>
      }
    >
      <form id="user-form" onSubmit={handleSubmit} noValidate>
        {formError && <div className="alert alert-danger py-2">{formError}</div>}

        <div className="row">
          <div className="col-md-6">
            <Field id="user-full_name" label="Full name" error={errors.full_name}>
              {input('full_name', { autoFocus: true, maxLength: 100 })}
            </Field>
          </div>
          <div className="col-md-6">
            <Field id="user-email" label="Email" error={errors.email}>
              {input('email', { type: 'email', maxLength: 100 })}
            </Field>
          </div>
        </div>

        <Field
          id="user-role"
          label="Role"
          error={errors.role}
          hint={!isNew && allowedRoles(user).length === 1 ? 'The role of this account cannot be changed.' : undefined}
        >
          <select
            id="user-role"
            className={`form-select ${errors.role ? 'is-invalid' : ''}`}
            value={form.role}
            disabled={isSelf || allowedRoles(user).length === 1}
            onChange={(e) => set('role', e.target.value)}
          >
            {allowedRoles(user).map((r) => (
              <option key={r} value={r}>{ROLE_LABEL[r]}</option>
            ))}
          </select>
        </Field>

        {type === 'student' && (
          <fieldset>
            <legend className="h6 text-secondary mt-2">Student details</legend>
            <div className="row">
              <div className="col-md-6">
                <Field
                  id="user-student.student_id"
                  label="Student ID"
                  error={errors['student.student_id']}
                  hint={isNew ? 'Cannot be changed after the account is created.' : undefined}
                >
                  {input('student_id', { group: 'student', disabled: !isNew, maxLength: 10, placeholder: 'e.g. 24WMR00001' })}
                </Field>
              </div>
              <div className="col-md-6">
                <Field id="user-student.ic_no" label="IC number" error={errors['student.ic_no']} hint="12 digits, without dashes">
                  {input('ic_no', { group: 'student', inputMode: 'numeric', maxLength: 12 })}
                </Field>
              </div>
              <div className="col-md-6">
                <Field id="user-student.faculty" label="Faculty" error={errors['student.faculty']}>
                  {select(
                    'faculty',
                    'student',
                    <>
                      <option value="">Select a faculty</option>
                      {FACULTIES.map((f) => (
                        <option key={f.code} value={f.code}>{f.code} – {f.name}</option>
                      ))}
                    </>,
                  )}
                </Field>
              </div>
              <div className="col-md-6">
                <Field id="user-student.programme" label="Programme" error={errors['student.programme']}>
                  {select(
                    'programme',
                    'student',
                    <>
                      <option value="">{form.student.faculty ? 'Select a programme' : 'Select a faculty first'}</option>
                      {Object.entries(PROGRAMMES[form.student.faculty] || {}).map(([level, names]) => (
                        <optgroup key={level} label={level}>
                          {names.map((name) => (
                            <option key={name} value={name}>{name}</option>
                          ))}
                        </optgroup>
                      ))}
                    </>,
                    !form.student.faculty,
                  )}
                </Field>
              </div>
              <div className="col-md-6">
                <Field id="user-student.phone_no" label="Phone number" error={errors['student.phone_no']}>
                  {input('phone_no', { group: 'student', type: 'tel', maxLength: 15 })}
                </Field>
              </div>
            </div>
          </fieldset>
        )}

        {type === 'staff' && (
          <fieldset>
            <legend className="h6 text-secondary mt-2">Staff details</legend>
            <div className="row">
              <div className="col-md-3">
                <Field
                  id="user-staff.staff_id"
                  label="Staff ID"
                  error={errors['staff.staff_id']}
                  hint={isNew ? 'Cannot be changed after the account is created.' : undefined}
                >
                  {input('staff_id', { group: 'staff', disabled: !isNew, maxLength: 10 })}
                </Field>
              </div>
              <div className="col-md-6">
                <Field
                  id="user-staff.department"
                  label="Department"
                  error={errors['staff.department']}
                  hint="Must match the responsible department of the offence categories this person handles."
                >
                  {select(
                    'department',
                    'staff',
                    <>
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
                    </>,
                  )}
                </Field>
              </div>
              <div className="col-md-3">
                <Field id="user-staff.position" label="Position" error={errors['staff.position']}>
                  {input('position', { group: 'staff', maxLength: 50 })}
                </Field>
              </div>
            </div>
          </fieldset>
        )}

        {isNew && (
          <p className="text-secondary small mb-0">
            A temporary password will be generated and emailed to the user.
          </p>
        )}
      </form>
    </Modal>
  )
}
