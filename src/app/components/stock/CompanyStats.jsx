export default function CompanyStats({ stats }) {
  const items = [
    { label: '52W High', value: stats?.week_52_high != null ? `$${stats.week_52_high.toFixed(2)}` : 'N/A' },
    { label: '52W Low', value: stats?.week_52_low != null ? `$${stats.week_52_low.toFixed(2)}` : 'N/A' },
  ]

  return (
    <div className="hover-lift rounded-xl p-4 mb-6 w-full max-w-sm"
      style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
      <p className="text-sm font-semibold mb-4" style={{ color: 'var(--text-muted)' }}>
        Price Range
      </p>
      <div className="grid grid-cols-2 gap-4">
        {items.map(({ label, value }) => (
          <div key={label}>
            <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>{label}</p>
            <p className="text-sm font-mono font-semibold">{value}</p>
          </div>
        ))}
      </div>
    </div>
  )
}