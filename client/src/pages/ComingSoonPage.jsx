// Placeholder for pages that are planned for a later sprint.
export default function ComingSoonPage({ item }) {
  return (
    <>
      <h1 className="h3 mb-3">
        <span className="me-2" aria-hidden="true">{item.icon}</span>
        {item.label}
      </h1>
      <div className="alert alert-info">
        This page ({item.useCase}) is planned for Sprint {item.sprint}.
      </div>
    </>
  )
}
