'use client'

import Link from 'next/link'
import { useIndexQuotes, INDEX_SYMBOLS as SYMBOLS } from '@/lib/indexQuotes'
import { formatPercent, directionColor } from '@/lib/format'

const COPIES = 5

function TapeItems({ quotes, hidden = false }) {
  return (
    <ul className={`flex items-center ${hidden ? 'tape-copy' : ''}`} aria-hidden={hidden || undefined}>
      {SYMBOLS.map(symbol => {
        const q = quotes[symbol]
        return (
          <li key={symbol} className="flex items-center">
            <Link
              href={`/stock/${symbol}`}
              tabIndex={hidden ? -1 : undefined}
              className="flex items-baseline gap-2 px-5 text-xs hover:underline underline-offset-4">
              <span className="font-mono font-semibold" style={{ color: 'var(--text)' }}>{symbol}</span>
              <span className="font-mono" style={{ color: 'var(--text)' }}>
                {Number.isFinite(q?.price) ? q.price.toFixed(2) : '—'}
              </span>
              <span className="font-mono" style={{ color: directionColor(q?.change_percent) }}>
                {formatPercent(q?.change_percent)}
              </span>
            </Link>
            <span aria-hidden="true" style={{ color: 'var(--border)' }}>│</span>
          </li>
        )
      })}
    </ul>
  )
}

/** Slim strip of index ETFs under the top bar (data from IndexQuotesProvider). */
export default function TickerTape() {
  const quotes = useIndexQuotes()

  return (
    <nav
      aria-label="Market indexes"
      className="tape fixed left-0 right-0 z-40 overflow-hidden flex items-center"
      style={{
        top: 'var(--header-h)',
        height: 'var(--tape-h)',
        background: 'var(--bg)',
        borderBottom: '1px solid var(--border)',
      }}>
      {/* Two identical halves (3 sets each) so translateX(-50%) loops
          seamlessly even on wide screens. Only the first set is exposed
          to assistive tech and keyboard; the copies hide under reduced motion. */}
      <div className="tape-track">
        <TapeItems quotes={quotes} />
        {[...Array(COPIES)].map((_, i) => (
          <TapeItems key={i} quotes={quotes} hidden />
        ))}
      </div>
    </nav>
  )
}
