// UC06 Record Offence (wireframe: Figure 4.44). Made for a phone: the staff
// member or guard finds the student by Student ID or vehicle plate, checks
// the profile and previous offences, then fills in the offence.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { getErrorMessage, getFieldErrors } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { unitName } from '../../constants/organisation'
import { ROLES } from '../../constants/roles'
import { formatRM, nowMY } from '../../utils/format'
import OffenceFields from './OffenceFields'
import { toPayload } from './offenceForm'

function emptyForm(plate = '') {
  const now = nowMY()
  return {
    category_id: '',
    offence_date: now.date,
    offence_time: now.time,
    location: '',
    course_code: '',
    description: '',
    vehicle_plate_no: plate,
    is_clamped: false,
    penalty_type: 'FINE',
    penalty_amount: '',
    due_date: '',
  }
}

export default function RecordOffencePage() {
  const { user } = useAuth()
  const [mode, setMode] = useState(user.role === ROLES.GUARD ? 'plate' : 'id')
  const [query, setQuery] = useState('')
  const [lookup, setLookup] = useState(null) // { student, plate_no? }
  const [lookupError, setLookupError] = useState('')
  const [searching, setSearching] = useState(false)

  const [categories, setCategories] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(null)

  // Active categories only; guards get the Department of Security ones (UC06 A4).
  useEffect(() => {
    api
      .get('/categories')
      .then(({ data }) => setCategories(data.categories))
      .catch((err) => setFormError(getErrorMessage(err)))
  }, [])

  async function findStudent(event) {
    event.preventDefault()
    const value = query.trim()
    setLookupError('')
    if (!value) {
      setLookupError(mode === 'id' ? 'Enter a Student ID.' : 'Enter a plate number.')
      return
    }
    setSearching(true)
    try {
      const { data } = await api.get('/students', { params: mode === 'id' ? { id: value } : { plate: value } })
      setLookup(data)
      setForm(emptyForm(data.plate_no || ''))
      setErrors({})
      setFormError('')
    } catch (err) {
      setLookup(null)
      setLookupError(getErrorMessage(err)) // UC06 A2
    } finally {
      setSearching(false)
    }
  }

  function startOver() {
    setLookup(null)
    setSaved(null)
    setQuery('')
    setForm(emptyForm())
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setErrors({})
    setFormError('')
    setSaving(true)
    try {
      const payload = { ...toPayload(form), student_id: lookup.student?.student_id || null }
      const { data } = await api.post('/offences', payload)
      setSaved(data.offence)
      window.scrollTo(0, 0)
    } catch (err) {
      setErrors(getFieldErrors(err))
      setFormError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  if (saved) {
    return (
      <div className="record-offence">
        <h1 className="h3 mb-3">Record Offence</h1>
        <div className="alert alert-success">
          <h2 className="h5">Offence recorded</h2>
          <p className="mb-1">
            {saved.category.category_name} · {saved.student ? `${saved.student.full_name} (${saved.student.student_id})` : `Plate ${saved.vehicle_plate_no}`}
          </p>
          <p className="mb-0">
            Penalty: {saved.penalty_type === 'FINE' ? `${formatRM(saved.penalty_amount)} fine, due ${saved.due_date}` : saved.penalty_type.toLowerCase()}
          </p>
          {saved.student ? (
            <p className="mb-0 mt-2 small">The student has been notified.</p>
          ) : (
            <p className="mb-0 mt-2 small">No student is linked yet, so nobody was notified. The offence is marked Pending Identification.</p>
          )}
        </div>
        <div className="d-flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" onClick={startOver}>Record another offence</button>
          <Link to={`/offences/${saved.offence_id}`} className="btn btn-outline-primary">View record</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="record-offence">
      <h1 className="h3 mb-3">Record Offence</h1>

      {!lookup && (
        <div className="card">
          <div className="card-body">
            <div className="btn-group w-100 mb-3" role="group" aria-label="Find the student by">
              <button type="button" className={`btn ${mode === 'id' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => { setMode('id'); setLookupError('') }}>
                Student ID
              </button>
              <button type="button" className={`btn ${mode === 'plate' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => { setMode('plate'); setLookupError('') }}>
                Vehicle plate
              </button>
            </div>
            <form onSubmit={findStudent} noValidate>
              <label htmlFor="lookup" className="form-label">{mode === 'id' ? 'Student ID' : 'Vehicle plate number'}</label>
              <div className="input-group">
                <input
                  id="lookup"
                  className={`form-control form-control-lg ${lookupError ? 'is-invalid' : ''}`}
                  value={query}
                  maxLength={mode === 'id' ? 10 : 15}
                  autoComplete="off"
                  autoFocus
                  placeholder={mode === 'id' ? 'e.g. 24WMR00001' : 'e.g. WXY 1234'}
                  onChange={(e) => setQuery(e.target.value.toUpperCase())}
                />
                <button type="submit" className="btn btn-primary" disabled={searching}>
                  {searching ? 'Searching…' : 'Search'}
                </button>
              </div>
              {lookupError && <div className="invalid-feedback d-block">{lookupError}</div>}
            </form>
          </div>
        </div>
      )}

      {lookup && (
        <>
          <div className="card mb-3">
            <div className="card-body d-flex justify-content-between align-items-start gap-2">
              {lookup.student ? (
                <div>
                  <div className="fw-semibold fs-5">{lookup.student.full_name}</div>
                  <div className="text-secondary small">
                    {lookup.student.student_id} · {lookup.student.programme} · {unitName(lookup.student.faculty)}
                  </div>
                  {lookup.plate_no && <div className="small mt-1">Registered owner of {lookup.plate_no}</div>}
                  <div className="mt-2">
                    <span className={`badge ${lookup.student.previous_offences ? 'text-bg-warning' : 'text-bg-light border'}`}>
                      {lookup.student.previous_offences} previous {lookup.student.previous_offences === 1 ? 'offence' : 'offences'}
                    </span>
                    {lookup.student.status !== 'ACTIVE' && <span className="badge text-bg-secondary ms-1">Account inactive</span>}
                  </div>
                </div>
              ) : (
                <div>
                  <div className="fw-semibold fs-5">{lookup.plate_no}</div>
                  <div className="text-secondary small">
                    No approved vehicle registration for this plate. The offence will be saved as <strong>Pending Identification</strong> and linked to the student later.
                  </div>
                </div>
              )}
              <button type="button" className="btn btn-sm btn-outline-secondary" onClick={startOver}>Change</button>
            </div>
          </div>

          <form className="card" onSubmit={handleSubmit} noValidate>
            <div className="card-body">
              {formError && <div className="alert alert-danger py-2">{formError}</div>}
              {categories.length === 0 && !formError && (
                <div className="alert alert-warning py-2">There are no offence categories you can record. Please contact the administrator.</div>
              )}
              <OffenceFields
                form={form}
                setForm={setForm}
                errors={errors}
                categories={categories}
                showPlate={Boolean(lookup.plate_no) || user.role === ROLES.GUARD}
                idPrefix="rec"
              />
              <p className="text-secondary small">Photos and other evidence can be attached in Sprint 3 (UC07).</p>
              <button type="submit" className="btn btn-primary btn-lg w-100" disabled={saving}>
                {saving ? 'Saving…' : 'Submit Offence'}
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  )
}
