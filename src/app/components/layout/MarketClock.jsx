'use client'

import { useMarketPhase } from '@/lib/useMarketPhase'

// Arc geometry (viewBox 28×16): a half-ellipse from (3,13) to (25,13).
const CX = 14
const CY = 13
const RX = 11
const RY = 10

function sunPosition({ phase, progress }) {
  if (phase === 'closed') return { x: CX, y: CY + 3.5 } // below the horizon
  const t = phase === 'pre' ? 0.05 : phase === 'after' ? 0.95 : progress
  const angle = Math.PI * (1 - t)
  return { x: CX + RX * Math.cos(angle), y: CY - RY * Math.sin(angle) }
}

const TINT = {
  pre: 'var(--dawn)',
  open: 'var(--emerald)',
  after: 'var(--dusk)',
  closed: 'var(--muted)',
}

/** Sun-arc market clock pill. Recomputes every minute (Eastern Time). */
export default function MarketClock({ compact = false }) {
  const status = useMarketPhase()

  if (!status) {
    return <span className="inline-block h-7 w-7 sm:w-44 rounded-full" style={{ background: 'var(--surface-2)' }} aria-hidden="true" />
  }

  const sun = sunPosition(status)
  const tint = TINT[status.phase]
  const dim = status.phase === 'closed'

  return (
    <span
      role="status"
      aria-label={status.ariaLabel}
      title={status.label}
      className="inline-flex items-center gap-2 h-7 rounded-full px-2 sm:pl-2 sm:pr-3 text-xs whitespace-nowrap"
      style={{
        background: `color-mix(in srgb, ${tint} ${dim ? 6 : 14}%, var(--surface))`,
        border: `1px solid color-mix(in srgb, ${tint} 35%, var(--border))`,
        color: 'var(--text)',
      }}>
      <svg width="28" height="16" viewBox="0 0 28 16" aria-hidden="true" focusable="false" style={{ overflow: 'visible' }}>
        <path d={`M3 ${CY} A${RX} ${RY} 0 0 1 25 ${CY}`} fill="none" stroke="var(--muted)" strokeWidth="1.2" strokeDasharray="2 2" opacity="0.7" />
        <line x1="1" y1={CY} x2="27" y2={CY} stroke="var(--muted)" strokeWidth="1" />
        <circle cx={sun.x} cy={sun.y} r="2.6" fill={tint} opacity={dim ? 0.45 : 1} />
      </svg>
      <span className={compact ? 'sr-only' : 'hidden sm:inline'} aria-hidden="true">{status.label}</span>
    </span>
  )
}
