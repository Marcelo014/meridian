'use client'

import { useRouter } from 'next/navigation'

const PLACEHOLDER_WATCHLIST = [
  { ticker: 'AAPL', price: 271.06, change: -0.62 },
  { ticker: 'TSLA', price: 248.50, change: 1.23 },
  { ticker: 'NVDA', price: 874.15, change: 2.41 },
  { ticker: 'MSFT', price: 415.32, change: -0.18 },
]

export default function Sidebar() {
  const router = useRouter()

  return (
    <aside className="fixed left-0 top-14 bottom-0 w-56 overflow-y-auto p-4"
      style={{ background: 'var(--surface)', borderRight: '1px solid var(--border)' }}>
      
      <p className="text-xs font-semibold uppercase tracking-widest mb-3"
        style={{ color: 'var(--text-muted)' }}>
        Watchlist
      </p>

      <div className="flex flex-col gap-1">
        {PLACEHOLDER_WATCHLIST.map((stock) => (
          <button
            key={stock.ticker}
            onClick={() => router.push(`/stock/${stock.ticker}`)}
            className="flex items-center justify-between px-3 py-2 rounded-lg text-sm w-full text-left"
            style={{ background: 'transparent' }}
            onMouseEnter={e => e.currentTarget.style.background = 'var(--background)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            <span className="font-mono font-semibold">{stock.ticker}</span>
            <div className="text-right">
              <p className="font-mono text-xs">${stock.price.toFixed(2)}</p>
              <p className="text-xs" style={{ color: stock.change >= 0 ? 'var(--gain)' : 'var(--loss)' }}>
                {stock.change >= 0 ? '+' : ''}{stock.change.toFixed(2)}%
              </p>
            </div>
          </button>
        ))}
      </div>
    </aside>
  )
}