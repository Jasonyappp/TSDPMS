// One offence record. Administrators and the staff of the responsible
// department can edit it (UC04); everyone else sees it read-only (UC04 A3).
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { getErrorMessage } from '../../api/client'
import { OFFENCE_STATUS_BADGE, OFFENCE_STATUS_LABEL, PENALTY_STATUS_BADGE, PENALTY_STATUS_LABEL, PENALTY_TYPE_LABEL } from '../../constants/enums'
import { unitName } from '../../constants/organisation'
import { ROLE_LABEL } from '../../constants/roles'
import { formatDate, formatDateTime, formatRM, formatTime } from '../../utils/format'
import EditOffenceModal from './EditOffenceModal'
import OffenceHistory from './OffenceHistory'

function Row({ label, children }) {
  return (
    <div className="row py-2 border-bottom">
      <dt className="col-sm-4 text-secondary fw-normal">{label}</dt>
      <dd className="col-sm-8 mb-0">{children}</dd>
    </div>
  )
}

export default function OffenceDetailPage() {
  const { id } = useParams()
  const [result, setResult] = useState({ id: null, offence: null, error: '' })
  const [editing, setEditing] = useState(false)
  const [notice, setNotice] = useState('')

  const loading = result.id !== id
  const { offence, error } = result

  useEffect(() => {
    let ignore = false
    api
      .get(`/offences/${id}`)
      .then(({ data }) => !ignore && setResult({ id, offence: data.offence, error: '' }))
      .catch((err) => !ignore && setResult({ id, offence: null, error: getErrorMessage(err) }))
    return () => {
      ignore = true
    }
  }, [id])

  function handleSaved(updated) {
    setEditing(false)
    setResult({ id, offence: updated, error: '' })
    setNotice(updated.student ? 'Offence updated. The student has been notified.' : 'Offence updated.')
  }

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status" />
      </div>
    )
  }

  if (error) {
    return (
      <>
        <Link to="/offences" className="small">← Offence Records</Link>
        <div className="alert alert-danger mt-3">{error}</div>
      </>
    )
  }

  const o = offence
  return (
    <>
      <Link to="/offences" className="small">← Offence Records</Link>
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mt-2 mb-3">
        <div>
          <h1 className="h3 mb-1">{o.category.category_name}</h1>
          <span className={`badge ${OFFENCE_STATUS_BADGE[o.offence_status]} me-1`}>{OFFENCE_STATUS_LABEL[o.offence_status]}</span>
          <span className={`badge ${PENALTY_STATUS_BADGE[o.penalty_status]}`}>{PENALTY_STATUS_LABEL[o.penalty_status]}</span>
        </div>
        {o.can_edit ? (
          <button type="button" className="btn btn-primary" onClick={() => setEditing(true)}>Edit Offence</button>
        ) : (
          <span className="badge text-bg-light border p-2">Read-only: handled by {unitName(o.category.responsible_department)}</span>
        )}
      </div>

      {notice && (
        <div className="alert alert-success alert-dismissible">
          {notice}
          <button type="button" className="btn-close" aria-label="Close" onClick={() => setNotice('')} />
        </div>
      )}

      <div className="row g-3">
        <div className="col-lg-7">
          <div className="card h-100">
            <div className="card-body">
              <h2 className="h6 text-secondary">Offence</h2>
              <dl className="mb-0">
                <Row label="Date and time">{formatDate(o.offence_date)}, {formatTime(o.offence_time)}</Row>
                <Row label="Semester">{o.semester}</Row>
                <Row label="Location">{o.location}</Row>
                {o.course_code && <Row label="Course code">{o.course_code}</Row>}
                <Row label="Description"><span className="text-pre-wrap">{o.description}</span></Row>
                {o.vehicle_plate_no && (
                  <Row label="Vehicle">
                    {o.vehicle_plate_no}
                    {o.is_clamped && <span className="badge text-bg-danger ms-2">Clamped</span>}
                    {o.released_at && <div className="small text-secondary">Released {formatDateTime(o.released_at)}</div>}
                  </Row>
                )}
                <Row label="Responsible department">{unitName(o.category.responsible_department)}</Row>
                <Row label="Recorded by">
                  {o.reporter.full_name} <span className="text-secondary small">({ROLE_LABEL[o.reporter.role]})</span>
                  <div className="small text-secondary">{formatDateTime(o.created_at)}</div>
                </Row>
                {o.update_remarks && (
                  <Row label="Last change">
                    {o.update_remarks}
                    <div className="small text-secondary">{formatDateTime(o.updated_at)}</div>
                  </Row>
                )}
              </dl>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card mb-3">
            <div className="card-body">
              <h2 className="h6 text-secondary">Student</h2>
              {o.student ? (
                <>
                  <div className="fw-semibold">{o.student.full_name}</div>
                  <div className="small text-secondary">{o.student.student_id}</div>
                  <div className="small">{o.student.programme}</div>
                  <div className="small text-secondary">{unitName(o.student.faculty)}</div>
                </>
              ) : (
                <div className="text-secondary">
                  <span className="badge text-bg-warning mb-1">Pending identification</span>
                  <div className="small">No student is linked to this plate yet.</div>
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-body">
              <h2 className="h6 text-secondary">Penalty</h2>
              <div className="fs-5">
                {PENALTY_TYPE_LABEL[o.penalty_type]}
                {o.penalty_type === 'FINE' && ` · ${formatRM(o.penalty_amount)}`}
              </div>
              {o.due_date && <div className="small">Due {formatDate(o.due_date)}</div>}
              <span className={`badge ${PENALTY_STATUS_BADGE[o.penalty_status]} mt-2`}>{PENALTY_STATUS_LABEL[o.penalty_status]}</span>
            </div>
          </div>
        </div>
      </div>

      <OffenceHistory offenceId={id} reloadKey={o.updated_at} />

      {editing && <EditOffenceModal offence={o} onClose={() => setEditing(false)} onSaved={handleSaved} />}
    </>
  )
}
