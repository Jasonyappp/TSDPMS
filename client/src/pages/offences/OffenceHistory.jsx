// Change history of one offence (audit_log): who recorded it, and every
// change after that, with the old and new values and the reason given.
import { useEffect, useState } from 'react'
import api, { getErrorMessage } from '../../api/client'
import { OFFENCE_STATUS_LABEL, PENALTY_STATUS_LABEL, PENALTY_TYPE_LABEL } from '../../constants/enums'
import { ROLE_LABEL } from '../../constants/roles'
import { formatDate, formatDateTime, formatRM, formatTime } from '../../utils/format'

const FIELD_LABEL = {
  student_id: 'Student ID',
  category_id: 'Category',
  offence_date: 'Date',
  offence_time: 'Time',
  semester: 'Semester',
  location: 'Location',
  course_code: 'Course code',
  description: 'Description',
  vehicle_plate_no: 'Plate number',
  is_clamped: 'Clamped',
  penalty_type: 'Penalty',
  penalty_amount: 'Fine amount',
  due_date: 'Due date',
  penalty_status: 'Penalty status',
  offence_status: 'Status',
}

function formatValue(field, value, categoryNames) {
  if (value === null || value === undefined || value === '') return '—'
  switch (field) {
    case 'category_id':
      return categoryNames[value] || `#${value}`
    case 'offence_date':
    case 'due_date':
      return formatDate(value)
    case 'offence_time':
      return formatTime(value)
    case 'is_clamped':
      return value ? 'Yes' : 'No'
    case 'penalty_type':
      return PENALTY_TYPE_LABEL[value] || value
    case 'penalty_amount':
      return formatRM(value)
    case 'penalty_status':
      return PENALTY_STATUS_LABEL[value] || value
    case 'offence_status':
      return OFFENCE_STATUS_LABEL[value] || value
    default:
      return String(value)
  }
}

function Changes({ changes, categoryNames }) {
  const fields = Object.keys(FIELD_LABEL).filter((f) => changes[f])
  if (!fields.length) return <div className="small text-secondary">No details changed.</div>
  return (
    <ul className="list-unstyled small mb-0">
      {fields.map((f) => (
        <li key={f}>
          <span className="text-secondary">{FIELD_LABEL[f]}:</span>{' '}
          <del className="text-secondary">{formatValue(f, changes[f].from, categoryNames)}</del>
          {' → '}
          <span className="fw-semibold">{formatValue(f, changes[f].to, categoryNames)}</span>
        </li>
      ))}
    </ul>
  )
}

// reloadKey changes whenever the offence is saved, so the history is fetched again.
export default function OffenceHistory({ offenceId, reloadKey }) {
  const requestKey = `${offenceId}|${reloadKey}`
  const [result, setResult] = useState({ key: null, history: [], categoryNames: {}, error: '' })

  useEffect(() => {
    let ignore = false
    api
      .get(`/offences/${offenceId}/history`)
      .then(({ data }) => !ignore && setResult({ key: requestKey, history: data.history, categoryNames: data.category_names, error: '' }))
      .catch((err) => !ignore && setResult({ key: requestKey, history: [], categoryNames: {}, error: getErrorMessage(err) }))
    return () => {
      ignore = true
    }
  }, [offenceId, requestKey])

  const loading = result.key !== requestKey
  const { history, categoryNames, error } = result

  return (
    <div className="card mt-3">
      <div className="card-body">
        <h2 className="h6 text-secondary">Change history</h2>
        {loading && history.length === 0 ? (
          <div className="spinner-border spinner-border-sm text-primary" role="status" />
        ) : error ? (
          <div className="alert alert-danger mb-0">{error}</div>
        ) : history.length === 0 ? (
          <div className="small text-secondary">No history recorded.</div>
        ) : (
          <ol className="history-timeline list-unstyled mb-0">
            {[...history].reverse().map((h) => (
              <li key={h.audit_id} className="history-entry">
                <div className="d-flex flex-wrap justify-content-between gap-2">
                  <div>
                    <span className={`badge ${h.action === 'CREATE' ? 'text-bg-primary' : 'text-bg-secondary'} me-2`}>
                      {h.action === 'CREATE' ? 'Recorded' : 'Updated'}
                    </span>
                    {h.changed_by ? (
                      <>
                        {h.changed_by.full_name}{' '}
                        <span className="text-secondary small">({ROLE_LABEL[h.changed_by.role]})</span>
                      </>
                    ) : (
                      <span className="text-secondary">System</span>
                    )}
                  </div>
                  <span className="small text-secondary">{formatDateTime(h.created_at)}</span>
                </div>
                {h.action !== 'CREATE' && (
                  <div className="mt-1">
                    {h.remarks && <div className="small mb-1">Reason: {h.remarks}</div>}
                    <Changes changes={h.changes || {}} categoryNames={categoryNames} />
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}
