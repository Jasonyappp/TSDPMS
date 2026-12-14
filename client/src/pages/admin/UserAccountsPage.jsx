// UC02 Manage User Accounts & Roles (wireframe: Figure 4.43).
// The administrator searches, adds and edits accounts, activates or
// deactivates them, and resets passwords.
import { useEffect, useState } from 'react'
import api, { getErrorMessage } from '../../api/client'
import Modal from '../../components/Modal'
import Pagination from '../../components/Pagination'
import { ROLE_LABEL, ROLES } from '../../constants/roles'
import { USER_STATUS_LABEL } from '../../constants/enums'
import { unitName } from '../../constants/organisation'
import { useAuth } from '../../context/AuthContext'
import UserFormModal from './UserFormModal'

const PAGE_SIZE = 20

function profileId(user) {
  return user.student?.student_id || user.staff?.staff_id || '—'
}

function profileDetail(user) {
  if (user.student) return `${user.student.programme} · ${user.student.faculty}`
  if (user.staff) return `${unitName(user.staff.department)} · ${user.staff.position}`
  return ''
}

export default function UserAccountsPage() {
  const { user: currentUser } = useAuth()
  const [filters, setFilters] = useState({ search: '', role: '', status: '' })
  const [searchInput, setSearchInput] = useState('')
  const [page, setPage] = useState(1)
  const [reloadCount, setReloadCount] = useState(0)
  // The last finished request. While its key differs from the current
  // filters, a newer request is still running, so the table shows a spinner.
  const [result, setResult] = useState({ key: null, data: { items: [], total: 0 }, error: '' })
  const [notice, setNotice] = useState(null) // { type, text, password? }
  const [editing, setEditing] = useState(null) // null | 'new' | user
  const [confirm, setConfirm] = useState(null) // { kind: 'status' | 'reset', user }
  const [busy, setBusy] = useState(false)

  const requestKey = JSON.stringify({ filters, page, reloadCount })
  const loading = result.key !== requestKey
  const { data, error } = result

  useEffect(() => {
    let ignore = false // a slower, older request must not overwrite a newer one
    api
      .get('/users', { params: { ...filters, page, pageSize: PAGE_SIZE } })
      .then(({ data }) => !ignore && setResult({ key: requestKey, data, error: '' }))
      .catch((err) => !ignore && setResult((r) => ({ key: requestKey, data: r.data, error: getErrorMessage(err) })))
    return () => {
      ignore = true
    }
  }, [filters, page, requestKey])

  const load = () => setReloadCount((n) => n + 1)

  function applySearch(event) {
    event.preventDefault()
    setPage(1)
    setFilters((f) => ({ ...f, search: searchInput.trim() }))
  }

  function changeFilter(name, value) {
    setPage(1)
    setFilters((f) => ({ ...f, [name]: value }))
  }

  // After a create or a password reset: say whether the email went out.
  function passwordNotice(result, action) {
    if (result.temp_password) {
      return {
        type: 'warning',
        text: `${action} No email server is set up, so no email was sent. Give this temporary password to ${result.email}:`,
        password: result.temp_password,
      }
    }
    if (result.email_error) {
      return { type: 'warning', text: `${action} But the email to ${result.email} could not be sent. Please reset the password to try again.` }
    }
    return { type: 'success', text: `${action} A temporary password has been emailed to ${result.email}.` }
  }

  function handleSaved(result, isNew) {
    setEditing(null)
    setNotice(isNew ? passwordNotice(result, 'Account created.') : { type: 'success', text: `Account of ${result.full_name} updated.` })
    load()
  }

  async function runConfirmed() {
    const { kind, user } = confirm
    setBusy(true)
    try {
      if (kind === 'status') {
        const status = user.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
        await api.patch(`/users/${user.user_id}/status`, { status })
        setNotice({ type: 'success', text: `${user.full_name} is now ${USER_STATUS_LABEL[status].toLowerCase()}.` })
      } else {
        const { data } = await api.post(`/users/${user.user_id}/reset-password`)
        setNotice(passwordNotice(data, 'Password reset.'))
      }
      setConfirm(null)
      load()
    } catch (err) {
      setConfirm(null)
      setNotice({ type: 'danger', text: getErrorMessage(err) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h3 mb-0">User Accounts</h1>
        <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
          + Add User
        </button>
      </div>

      {notice && (
        <div className={`alert alert-${notice.type} alert-dismissible`} role="status">
          {notice.text}
          {notice.password && (
            <div className="mt-2">
              <code className="fs-5 user-select-all">{notice.password}</code>
            </div>
          )}
          <button type="button" className="btn-close" aria-label="Close" onClick={() => setNotice(null)} />
        </div>
      )}

      <div className="card mb-3">
        <div className="card-body">
          <div className="row g-2">
            <form className="col-12 col-md-6" onSubmit={applySearch} role="search">
              <div className="input-group">
                <input
                  className="form-control"
                  placeholder="Search name, email, Student/Staff ID or IC"
                  aria-label="Search users"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
                <button type="submit" className="btn btn-outline-primary">Search</button>
              </div>
            </form>
            <div className="col-6 col-md-3">
              <select className="form-select" aria-label="Filter by role" value={filters.role} onChange={(e) => changeFilter('role', e.target.value)}>
                <option value="">All roles</option>
                {Object.values(ROLES).map((r) => (
                  <option key={r} value={r}>{ROLE_LABEL[r]}</option>
                ))}
              </select>
            </div>
            <div className="col-6 col-md-3">
              <select className="form-select" aria-label="Filter by status" value={filters.status} onChange={(e) => changeFilter('status', e.target.value)}>
                <option value="">All statuses</option>
                {Object.entries(USER_STATUS_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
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
                <th>Name</th>
                <th>ID</th>
                <th>Role</th>
                <th className="d-none d-lg-table-cell">Programme / Department</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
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
                  <td colSpan="6" className="text-center text-secondary py-4">No users found.</td>
                </tr>
              )}
              {!loading &&
                data.items.map((u) => {
                  const isSelf = u.user_id === currentUser.user_id
                  return (
                    <tr key={u.user_id}>
                      <td>
                        <div className="fw-semibold">{u.full_name}</div>
                        <small className="text-secondary">{u.email}</small>
                      </td>
                      <td>{profileId(u)}</td>
                      <td>{ROLE_LABEL[u.role]}</td>
                      <td className="d-none d-lg-table-cell small">{profileDetail(u)}</td>
                      <td>
                        <span className={`badge ${u.status === 'ACTIVE' ? 'text-bg-success' : 'text-bg-secondary'}`}>
                          {USER_STATUS_LABEL[u.status]}
                        </span>
                      </td>
                      <td className="text-end text-nowrap">
                        <button type="button" className="btn btn-sm btn-outline-primary me-1" onClick={() => setEditing(u)}>
                          Edit
                        </button>
                        <button type="button" className="btn btn-sm btn-outline-secondary me-1" onClick={() => setConfirm({ kind: 'reset', user: u })}>
                          Reset Password
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${u.status === 'ACTIVE' ? 'btn-outline-danger' : 'btn-outline-success'}`}
                          disabled={isSelf}
                          title={isSelf ? 'You cannot deactivate your own account' : undefined}
                          onClick={() => setConfirm({ kind: 'status', user: u })}
                        >
                          {u.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={setPage} />

      {editing && (
        <UserFormModal
          user={editing === 'new' ? null : editing}
          isSelf={editing !== 'new' && editing.user_id === currentUser.user_id}
          onClose={() => setEditing(null)}
          onSaved={handleSaved}
        />
      )}

      {confirm && (
        <Modal
          title={confirm.kind === 'reset' ? 'Reset password' : confirm.user.status === 'ACTIVE' ? 'Deactivate account' : 'Activate account'}
          onClose={() => !busy && setConfirm(null)}
          footer={
            <>
              <button type="button" className="btn btn-outline-secondary" disabled={busy} onClick={() => setConfirm(null)}>
                Cancel
              </button>
              <button
                type="button"
                className={`btn ${confirm.kind === 'status' && confirm.user.status === 'ACTIVE' ? 'btn-danger' : 'btn-primary'}`}
                disabled={busy}
                onClick={runConfirmed}
              >
                {busy ? 'Please wait…' : 'Confirm'}
              </button>
            </>
          }
        >
          {confirm.kind === 'reset' && (
            <p className="mb-0">
              A new temporary password will be sent to <strong>{confirm.user.email}</strong>. The old password will stop working.
            </p>
          )}
          {confirm.kind === 'status' && confirm.user.status === 'ACTIVE' && (
            <p className="mb-0">
              <strong>{confirm.user.full_name}</strong> will no longer be able to log in. Their records are kept and the account can be activated again later.
            </p>
          )}
          {confirm.kind === 'status' && confirm.user.status !== 'ACTIVE' && (
            <p className="mb-0">
              <strong>{confirm.user.full_name}</strong> will be able to log in again.
            </p>
          )}
        </Modal>
      )}
    </>
  )
}
