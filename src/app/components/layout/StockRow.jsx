'use client'

import Link from 'next/link'
import AnimatedNumber from '@/app/components/ui/AnimatedNumber'
import { formatPercent, directionColor } from '@/lib/format'

/** One sidebar ticker row: a link to the stock plus an add/remove button. */
export default function StockRow({ stock, action, isActive, canEdit, onAdd, onRemove, onNavigate }) {
  const isAdd = action === 'add'
  const label = isAdd ? `Add ${stock.ticker} to watchlist` : `Remove ${stock.ticker} from watchlist`

  return (
    <li
      className="group flex items-center gap-1 text-sm"
      style={{ borderBottom: '1px solid var(--border)' }}>
      <Link
        href={`/stock/${stock.ticker}`}
        onClick={onNavigate}
        aria-current={isActive ? 'page' : undefined}
        className="flex flex-1 min-w-0 items-center justify-between gap-2 py-2 pl-2 pr-1 rounded-md"
        style={{
          background: isActive ? 'var(--surface-2)' : 'transparent',
          boxShadow: isActive ? 'inset 2px 0 0 var(--emerald)' : 'none',
        }}>
        <span className="font-mono font-semibold">{stock.ticker}</span>
        <span className="text-right leading-tight">
          <span className="block text-xs">
            {stock.price != null ? (
              <AnimatedNumber value={stock.price} format={n => `$${n.toFixed(2)}`} color="var(--text)" />
            ) : (
              <span className="font-mono" style={{ color: 'var(--muted)' }}>N/A</span>
            )}
          </span>
          <span className="block font-mono text-xs" style={{ color: directionColor(stock.change) }}>
            {stock.change != null ? formatPercent(stock.change) : 'N/A'}
          </span>
        </span>
      </Link>

      {canEdit && (
        <button
          type="button"
          onClick={() => (isAdd ? onAdd(stock.ticker) : onRemove(stock.ticker))}
          aria-label={label}
          title={label}
          className="w-6 h-6 rounded flex items-center justify-center text-sm shrink-0 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100"
          style={{
            background: 'var(--surface-2)',
            color: isAdd ? 'var(--emerald-text)' : 'var(--muted)',
            border: '1px solid var(--border)',
          }}>
          <span aria-hidden="true">{isAdd ? '+' : '×'}</span>
        </button>
      )}
    </li>
  )
}
