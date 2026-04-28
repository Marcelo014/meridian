export default function BriefingCard() {
  return (
    <div className="rounded-xl p-4 mb-6"
      style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-semibold" style={{ color: 'var(--text-muted)' }}>
          AI Briefing
        </p>
        <span className="text-xs px-2 py-0.5 rounded-full"
          style={{ background: 'var(--background)', color: 'var(--accent)', border: '1px solid var(--border)' }}>
          AI Off
        </span>
      </div>
      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
        Enable AI from the settings page to get a plain English summary of this stock.
      </p>
    </div>
  )
}