export default function IndicatorPanel({ name, description }) {
  return (
    <div className="rounded-xl p-4 mb-4"
      style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-semibold">{name}</p>
        <span className="text-xs px-2 py-0.5 rounded-full"
          style={{ background: 'var(--background)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
          Customize
        </span>
      </div>

      {/* Placeholder chart area */}
      <div className="rounded-lg flex items-center justify-center mb-3"
        style={{ background: 'var(--background)', height: '100px', border: '1px solid var(--border)' }}>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          {name} chart will render here
        </p>
      </div>

      {/* AI explanation area */}
      <div className="rounded-lg p-3"
        style={{ background: 'var(--background)', border: '1px solid var(--border)' }}>
        <p className="text-xs mb-1 font-semibold" style={{ color: 'var(--accent)' }}>
          AI Explanation
        </p>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          {description}
        </p>
      </div>
    </div>
  )
}