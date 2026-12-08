/** AI explanation styled as a margin note: thin emerald rule, serif italic. */
export default function TutorNote({ children, label = "Tutor's note", status = null, action = null }) {
  return (
    <aside className="tutor-note" aria-label={label}>
      <div className="flex items-center justify-between gap-3 mb-1">
        <p className="label-caps">{label}</p>
        {action}
      </div>
      {status ? (
        <p className="text-sm" style={{ color: 'var(--muted)' }}>{status}</p>
      ) : (
        <div className="tutor-note-body">{children}</div>
      )}
    </aside>
  )
}
