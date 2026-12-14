// UC03 Manage Offence: the administrator maintains the offence categories,
// each with its responsible department, default penalty, payment period,
// appeal settings and repeat-offence alert threshold.
import { useEffect, useState } from 'react'
import api, { getErrorMessage } from '../../api/client'
import Modal from '../../components/Modal'
import { PENALTY_TYPE_LABEL } from '../../constants/enums'
import { unitName } from '../../constants/organisation'
import CategoryFormModal from './CategoryFormModal'

function formatRM(amount) {
  return `RM ${Number(amount).toFixed(2)}`
}

function penaltySummary(c) {
  if (c.default_penalty_type !== 'FINE') return PENALTY_TYPE_LABEL[c.default_penalty_type]
  return `${formatRM(c.default_penalty)} fine, due in ${c.payment_due_days} days`
}

export default function OffenceCategoriesPage() {
  const [showInactive, setShowInactive] = useState(false)
  const [reloadCount, setReloadCount] = useState(0)
  // The last finished request; while its key is not the current one, a newer
  // request is still running and the table shows a spinner.
  const [result, setResult] = useState({ key: null, categories: [], error: '' })
  const [notice, setNotice] = useState(null)
  const [editing, setEditing] = useState(null) // null | 'new' | category
  const [confirm, setConfirm] = useState(null) // category to activate/deactivate
  const [busy, setBusy] = useState(false)

  const requestKey = `${showInactive}-${reloadCount}`
  const loading = result.key !== requestKey
  const { categories, error } = result

  useEffect(() => {
    let ignore = false
    api
      .get('/categories', { params: { includeInactive: showInactive } })
      .then(({ data }) => !ignore && setResult({ key: requestKey, categories: data.categories, error: '' }))
      .catch((err) => !ignore && setResult((r) => ({ ...r, key: requestKey, error: getErrorMessage(err) })))
    return () => {
      ignore = true
    }
  }, [showInactive, requestKey])

  const load = () => setReloadCount((n) => n + 1)

  function handleSaved(category, isNew) {
    setEditing(null)
    setNotice({ type: 'success', text: `Category "${category.category_name}" ${isNew ? 'added' : 'updated'}.` })
    load()
  }

  async function toggleActive() {
    setBusy(true)
    try {
      const { data } = await api.patch(`/categories/${confirm.category_id}/status`, { is_active: !confirm.is_active })
      setNotice({
        type: 'success',
        text: `Category "${data.category.category_name}" is now ${data.category.is_active ? 'active' : 'inactive'}.`,
      })
      load()
    } catch (err) {
      setNotice({ type: 'danger', text: getErrorMessage(err) })
    } finally {
      setConfirm(null)
      setBusy(false)
    }
  }

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h3 mb-0">Offence Categories</h1>
        <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
          + Add Category
        </button>
      </div>

      {notice && (
        <div className={`alert alert-${notice.type} alert-dismissible`} role="status">
          {notice.text}
          <button type="button" className="btn-close" aria-label="Close" onClick={() => setNotice(null)} />
        </div>
      )}

      <div className="form-check form-switch mb-3">
        <input
          id="show-inactive"
          type="checkbox"
          className="form-check-input"
          checked={showInactive}
          onChange={(e) => setShowInactive(e.target.checked)}
        />
        <label htmlFor="show-inactive" className="form-check-label">Show inactive categories</label>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="card">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Category</th>
                <th>Department</th>
                <th>Default penalty</th>
                <th className="d-none d-md-table-cell">Appeal</th>
                <th className="d-none d-md-table-cell">Alert after</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan="7" className="text-center py-4">
                    <div className="spinner-border spinner-border-sm text-primary" role="status" />
                  </td>
                </tr>
              )}
              {!loading && categories.length === 0 && (
                <tr>
                  <td colSpan="7" className="text-center text-secondary py-4">No offence categories yet.</td>
                </tr>
              )}
              {!loading &&
                categories.map((c) => (
                  <tr key={c.category_id} className={c.is_active ? '' : 'text-secondary'}>
                    <td>
                      <div className="fw-semibold">{c.category_name}</div>
                      <small className="text-secondary d-block text-truncate category-description">{c.description}</small>
                    </td>
                    <td>
                      <span title={unitName(c.responsible_department)}>{c.responsible_department}</span>
                    </td>
                    <td>{penaltySummary(c)}</td>
                    <td className="d-none d-md-table-cell">
                      {c.allow_appeal ? `Within ${c.appeal_period_days} days` : 'Not allowed'}
                    </td>
                    <td className="d-none d-md-table-cell">
                      {c.repeat_alert_threshold} {c.repeat_alert_threshold === 1 ? 'offence' : 'offences'}
                    </td>
                    <td>
                      <span className={`badge ${c.is_active ? 'text-bg-success' : 'text-bg-secondary'}`}>
                        {c.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="text-end text-nowrap">
                      <button type="button" className="btn btn-sm btn-outline-primary me-1" onClick={() => setEditing(c)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${c.is_active ? 'btn-outline-danger' : 'btn-outline-success'}`}
                        onClick={() => setConfirm(c)}
                      >
                        {c.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <CategoryFormModal
          category={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={handleSaved}
        />
      )}

      {confirm && (
        <Modal
          title={confirm.is_active ? 'Deactivate category' : 'Activate category'}
          onClose={() => !busy && setConfirm(null)}
          footer={
            <>
              <button type="button" className="btn btn-outline-secondary" disabled={busy} onClick={() => setConfirm(null)}>
                Cancel
              </button>
              <button
                type="button"
                className={`btn ${confirm.is_active ? 'btn-danger' : 'btn-primary'}`}
                disabled={busy}
                onClick={toggleActive}
              >
                {busy ? 'Please wait…' : 'Confirm'}
              </button>
            </>
          }
        >
          {confirm.is_active ? (
            <p className="mb-0">
              <strong>{confirm.category_name}</strong> will be hidden from the Record Offence form. Offences already recorded under it are kept.
            </p>
          ) : (
            <p className="mb-0">
              <strong>{confirm.category_name}</strong> will be available in the Record Offence form again.
            </p>
          )}
        </Modal>
      )}
    </>
  )
}
