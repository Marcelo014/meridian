import { formatCurrency } from '@/lib/format'

export default function CompanyStats({ stats }) {
  const items = [
    { label: '52-week high', value: formatCurrency(stats?.week_52_high) },
    { label: '52-week low', value: formatCurrency(stats?.week_52_low) },
  ]

  return (
    <section className="rounded-xl p-4 mb-6 w-full" aria-label="Price range"
      style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
      <h2 className="label-caps mb-3">Price range</h2>
      <dl className="grid grid-cols-2 gap-4">
        {items.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-xs mb-1" style={{ color: 'var(--muted)' }}>{label}</dt>
            <dd className="text-sm font-mono font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
