'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { formatPercent, directionColor } from '@/lib/format'

const TICKERS = ['AAPL', 'TSLA', 'NVDA', 'MSFT', 'AMZN', 'GOOGL']

export default function QuickPicks() {
  const [quotes, setQuotes] = useState({})

  useEffect(() => {
    let cancelled = false
    fetch(`/api/stock/quote-batch?symbols=${TICKERS.join(',')}`)
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (!cancelled && data?.quotes) setQuotes(data.quotes)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <nav aria-label="Quick picks">
      <ul className="flex gap-2 sm:gap-3 flex-wrap justify-center">
        {TICKERS.map(ticker => {
          const change = quotes[ticker]?.change_percent
          return (
            <li key={ticker}>
              <Link
                href={`/stock/${ticker}`}
                className="inline-flex hover:[border-color:var(--emerald)]! items-baseline gap-2 px-4 py-2 rounded-full text-sm"
                style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
                <span className="font-mono font-semibold" style={{ color: 'var(--text)' }}>{ticker}</span>
                <span className="font-mono text-xs" style={{ color: directionColor(change) }}>
                  {formatPercent(change)}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
