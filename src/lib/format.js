// Shared number formatters. Render their output in a mono (tabular) font.

export function formatCurrency(n) {
  if (!Number.isFinite(n)) return '—'
  return n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

/** "+$12.30" / "−$4.10" */
export function formatSignedCurrency(n) {
  if (!Number.isFinite(n)) return '—'
  return `${n >= 0 ? '+' : '−'}${formatCurrency(Math.abs(n))}`
}

export function formatPercent(n, digits = 2) {
  if (!Number.isFinite(n)) return '—'
  return `${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(digits)}%`
}

export function formatShares(n) {
  if (!Number.isFinite(n)) return '—'
  return parseFloat(n.toFixed(4)).toString()
}

export function formatPrice(n) {
  if (!Number.isFinite(n)) return '—'
  return n.toFixed(2)
}

/** CSS color for a signed value. */
export function directionColor(n, neutral = 'var(--muted)') {
  if (!Number.isFinite(n) || n === 0) return neutral
  return n > 0 ? 'var(--up)' : 'var(--down)'
}
