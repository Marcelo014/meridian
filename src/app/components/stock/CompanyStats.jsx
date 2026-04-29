export default function CompanyStats({ stats }) {
  const formatLargeNumber = (num) => {
    if (num == null) return 'N/A'
    if (num >= 1_000_000_000_000) return `$${(num / 1_000_000_000_000).toFixed(2)}T`
    if (num >= 1_000_000_000) return `$${(num / 1_000_000_000).toFixed(2)}B`
    if (num >= 1_000_000) return `$${(num / 1_000_000).toFixed(2)}M`
    return `$${num.toLocaleString()}`
  }

  const items = [
    { label: 'Market Cap', value: formatLargeNumber(stats?.market_cap) },
    { label: 'P/E Ratio', value: stats?.pe_ratio != null ? stats.pe_ratio.toFixed(2) : 'N/A' },
    { label: '52W High', value: stats?.week_52_high != null ? `$${stats.week_52_high.toFixed(2)}` : 'N/A' },
    { label: '52W Low', value: stats?.week_52_low != null ? `$${stats.week_52_low.toFixed(2)}` : 'N/A' },
    { label: 'Dividend Yield', value: stats?.dividend_yield != null ? `${stats.dividend_yield.toFixed(2)}%` : 'N/A' },
    { label: 'Beta', value: stats?.beta != null ? stats.beta.toFixed(2) : 'N/A' },
  ]

  return (
    <div className="hover-lift rounded-xl p-4 mb-6"
      style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
      <p className="text-sm font-semibold mb-4" style={{ color: 'var(--text-muted)' }}>
        Company Stats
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