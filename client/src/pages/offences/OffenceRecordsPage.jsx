// Offence Records: search and filter offences (UC04 step 1). Administrators
// and staff see every offence; security guards see the ones they recorded.
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api, { getErrorMessage } from '../../api/client'
import Pagination from '../../components/Pagination'
import { OFFENCE_STATUS_BADGE, OFFENCE_STATUS_LABEL, PENALTY_STATUS_BADGE, PENALTY_STATUS_LABEL } from '../../constants/enums'
import { ROLES } from '../../constants/roles'
import { useAuth } from '../../context/AuthContext'
import { formatDate, formatRM, formatTime } from '../../utils/format'

const PAGE_SIZE = 20
const EMPTY_FILTERS = {
  search: '',
  category_id: '',
  semester: '',
  offence_status: '',
  penalty_status: '',
  date_from: '',
  date_to: '',
  pending: false,
}

export default function OffenceRecordsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [searchInput, setSearchInput] = useState('')
  const [page, setPage] = useState(1)
  const [result, setResult] = useState({ key: null, data: { items: [], total: 0 }, error: '' })
  const [options, setOptions] = useState({ categories: [], semesters: [] })

  const requestKey = JSON.stringify({ filters, page })
  const loading = result.key !== requestKey
  const { data, error } = result

  useEffect(() => {
    const params = user.role === ROLES.ADMIN ? { includeInactive: true } : {}
    Promise.all([api.get('/categories', { params }), api.get('/offences/semesters')])
      .then(([c, s]) => setOptions({ categories: c.data.categories, semesters: s.data.semesters }))
      .catch(() => {})
  }, [user.role])

  useEffect(() => {
    let ignore = false
    api
      .get('/offences', { params: { ...filters, pending: filters.pending || undefined, page, pageSize: PAGE_SIZE } })
      .then(({ data }) => !ignore && setResult({ key: requestKey, data, error: '' }))
      .catch((err) => !ignore && setResult((r) => ({ ...r, key: requestKey, error: getErrorMessage(err) })))
    return () => {
      ignore = true
    }
  }, [filters, page, requestKey])

  function change(name, value) {
    setPage(1)
    setFilters((f) => ({ ...f, [name]: value }))
  }

  function applySearch(event) {
    event.preventDefault()
    change('search', searchInput.trim())
  }

  function clearFilters() {
    setSearchInput('')
    setPage(1)
    setFilters(EMPTY_FILTERS)
  }

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h3 mb-0">Offence Records</h1>
        {(user.role === ROLES.STAFF || user.role === ROLES.GUARD) && (
          <Link to="/offences/new" className="btn btn-primary">+ Record Offence</Link>
        )}
      </div>

      <div className="card mb-3">
        <div className="card-body">
          <form className="mb-2" onSubmit={applySearch} role="search">
            <div className="input-group">
              <input
                className="form-control"
                placeholder="Search Student ID, name, plate number or location"
                aria-label="Search offences"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              <button type="submit" className="btn btn-outline-primary">Search</button>
            </div>
          </form>
          <div className="row g-2">
            <div className="col-6 col-lg-3">
              <select className="form-select" aria-label="Category" value={filters.category_id} onChange={(e) => change('category_id', e.target.value)}>
                <option value="">All categories</option>
                {options.categories.map((c) => (
                  <option key={c.category_id} value={c.category_id}>{c.category_name}</option>
                ))}
              </select>
            </div>
            <div className="col-6 col-lg-2">
              <select className="form-select" aria-label="Semester" value={filters.semester} onChange={(e) => change('semester', e.target.value)}>
                <option value="">All semesters</option>
                {options.semesters.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="col-6 col-lg-2">
              <select className="form-select" aria-label="Offence status" value={filters.offence_status} onChange={(e) => change('offence_status', e.target.value)}>
                <option value="">All statuses</option>
                {Object.entries(OFFENCE_STATUS_LABEL).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
            <div className="col-6 col-lg-2">
              <select className="form-select" aria-label="Penalty status" value={filters.penalty_status} onChange={(e) => change('penalty_status', e.target.value)}>
                <option value="">All payments</option>
                {Object.entries(PENALTY_STATUS_LABEL).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
            <div className="col-6 col-lg-3 d-flex align-items-center">
              <div className="form-check mb-0">
                <input id="pending" type="checkbox" className="form-check-input" checked={filters.pending} onChange={(e) => change('pending', e.target.checked)} />
                <label htmlFor="pending" className="form-check-label">Pending identification only</label>
              </div>
            </div>
            <div className="col-6 col-lg-3">
              <label htmlFor="date-from" className="form-label small mb-0">From</label>
              <input id="date-from" type="date" className="form-control" value={filters.date_from} onChange={(e) => change('date_from', e.target.value)} />
            </div>
            <div className="col-6 col-lg-3">
              <label htmlFor="date-to" className="form-label small mb-0">To</label>
              <input id="date-to" type="date" className="form-control" value={filters.date_to} onChange={(e) => change('date_to', e.target.value)} />
            </div>
            <div className="col-12 col-lg-3 d-flex align-items-end">
              <button type="button" className="btn btn-link px-0" onClick={clearFilters}>Clear filters</button>
            </div>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="card">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Date</th>
                <th>Student</th>
                <th>Category</th>
                <th className="d-none d-md-table-cell">Location</th>
                <th>Penalty</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan="6" className="text-center py-4">
                    <div className="spinner-border spinner-border-sm text-primary" role="status" />
                  </td>
                </tr>
              )}
              {!loading && data.items.length === 0 && (
                <tr>
                  <td colSpan="6" className="text-center text-secondary py-4">No offence records found.</td>
                </tr>
              )}
              {!loading &&
                data.items.map((o) => (
                  <tr key={o.offence_id} className="clickable-row" onClick={() => navigate(`/offences/${o.offence_id}`)}>
                    <td className="text-nowrap">
                      <Link to={`/offences/${o.offence_id}`} onClick={(e) => e.stopPropagation()}>{formatDate(o.offence_date)}</Link>
                      <div className="small text-secondary">{formatTime(o.offence_time)} · {o.semester}</div>
                    </td>
                    <td>
                      {o.student ? (
                        <>
                          <div className="fw-semibold">{o.student.full_name}</div>
                          <small className="text-secondary">{o.student.student_id}</small>
                        </>
                      ) : (
                        <span className="badge text-bg-warning">Pending identification</span>
                      )}
                      {o.vehicle_plate_no && <div className="small">🚗 {o.vehicle_plate_no}{o.is_clamped ? ' · clamped' : ''}</div>}
                    </td>
                    <td>{o.category.category_name}</td>
                    <td className="d-none d-md-table-cell small">{o.location}</td>
                    <td className="text-nowrap">
                      {o.penalty_type === 'FINE' ? formatRM(o.penalty_amount) : o.penalty_type.charAt(0) + o.penalty_type.slice(1).toLowerCase()}
                      <div>
                        <span className={`badge ${PENALTY_STATUS_BADGE[o.penalty_status]}`}>{PENALTY_STATUS_LABEL[o.penalty_status]}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${OFFENCE_STATUS_BADGE[o.offence_status]}`}>{OFFENCE_STATUS_LABEL[o.offence_status]}</span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={setPage} />
    </>
  )
}
