'use client'

import { useState, useEffect, useCallback } from 'react'
import Modal from '@/app/components/ui/Modal'
import { formatCurrency, formatShares } from '@/lib/format'

export default function TradeModal({
  open,
  onClose,
  ticker,
  company,
  price,
  rsi,
  macd, // object: { MACD, signal, histogram } or null
}) {
  const [tab, setTab] = useState('buy') // 'buy' or 'sell'
  const [sharesInput, setSharesInput] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [successMessage, setSuccessMessage] = useState(null)
  const [paperLoading, setPaperLoading] = useState(true)
  const [cashBalance, setCashBalance] = useState(0)
  const [position, setPosition] = useState(null) // { shares, avg_buy_price } or null

  const tickerUpper = ticker?.toString().toUpperCase()

  // Load paper data when modal opens
  const loadPaperData = useCallback(async () => {
    if (!open || !tickerUpper) return
    try {
      setPaperLoading(true)
      const res = await fetch('/api/paper/positions')
      if (!res.ok) throw new Error('Failed to load paper data')
      const data = await res.json()
      setCashBalance(data.cash_balance)
      const found = (data.positions || []).find(p => p.ticker === tickerUpper)
      setPosition(found || null)
    } catch (err) {
      setError(err.message || 'Could not load paper data')
    } finally {
      setPaperLoading(false)
    }
  }, [open, tickerUpper])

  useEffect(() => {
    loadPaperData()
  }, [loadPaperData])

  // Reset form when modal opens
  useEffect(() => {
    if (open) {
      setTab('buy')
      setSharesInput('')
      setError(null)
      setSuccessMessage(null)
    }
  }, [open])

  function handleSharesChange(e) {
    const raw = e.target.value.replace(/[^0-9.]/g, '')
    // Only allow one decimal point
    const parts = raw.split('.')
    const clean = parts.length > 1 ? `${parts[0]}.${parts.slice(1).join('')}` : raw
    setSharesInput(clean)
    setError(null)
  }

  function handleMax() {
    if (!Number.isFinite(price) || price <= 0) return
    if (tab === 'buy') {
      const max = Math.floor((cashBalance / price) * 10000) / 10000
      setSharesInput(formatShares(max))
    } else if (position) {
      setSharesInput(formatShares(position.shares))
    }
  }

  function handleTabSwitch(next) {
    setTab(next)
    setSharesInput('')
    setError(null)
  }

  const sharesNum = Number(sharesInput)
  const sharesValid = Number.isFinite(sharesNum) && sharesNum > 0
  const estimatedTotal = sharesValid && Number.isFinite(price) ? sharesNum * price : 0

  // Validation per tab
  let canSubmit = false
  let validationMessage = null
  if (!sharesValid) {
    validationMessage = sharesInput === '' ? null : 'Enter a valid share amount'
  } else if (!Number.isFinite(price) || price <= 0) {
    validationMessage = 'Price unavailable'
  } else if (tab === 'buy') {
    if (estimatedTotal > cashBalance) {
      validationMessage = 'Insufficient cash'
    } else {
      canSubmit = true
    }
  } else {
    if (!position || position.shares <= 0) {
      validationMessage = 'You don\'t own any shares of this stock'
    } else if (sharesNum > position.shares + 0.000001) {
      validationMessage = 'Exceeds your position size'
    } else {
      canSubmit = true
    }
  }

  async function handleSubmit() {
    if (!canSubmit || submitting) return
    setSubmitting(true)
    setError(null)
    try {
      const indicators = {
        rsi: Number.isFinite(rsi) ? rsi : null,
        macd_line: macd?.MACD != null ? macd.MACD : null,
        macd_signal: macd?.signal != null ? macd.signal : null,
        macd_histogram: macd?.histogram != null ? macd.histogram : null,
      }
      const res = await fetch('/api/paper/trade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticker: tickerUpper,
          action: tab,
          shares: sharesNum,
          price: price,
          indicators,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Trade failed')

      const verb = tab === 'buy' ? 'Bought' : 'Sold'
      setSuccessMessage(`${verb} ${formatShares(sharesNum)} ${tickerUpper} at ${formatCurrency(price)}`)

      // Notify the rest of the app to refresh paper data
      window.dispatchEvent(new Event('paper:changed'))

      // Close after a brief delay so user sees confirmation
      setTimeout(() => {
        onClose()
      }, 1200)
    } catch (err) {
      setError(err.message || 'Trade failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} locked={submitting}>
      {({ titleId }) => (
          <>
            {/* Header */}
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2 id={titleId} className="font-serif text-2xl leading-tight">
                  Trade <span className="font-mono text-xl">{tickerUpper}</span>
                </h2>
                <p className="text-xs" style={{ color: 'var(--muted)' }}>
                  {company || 'Paper trade'}
                </p>
              </div>
              <p className="text-2xl font-mono font-semibold">
                {Number.isFinite(price) ? formatCurrency(price) : '—'}
              </p>
            </div>

            {/* Buy/Sell tabs */}
            <div className="grid grid-cols-2 gap-2 mb-5 p-1 rounded-lg" role="group" aria-label="Order side"
              style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
              {['buy', 'sell'].map((t) => {
                const active = tab === t
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => handleTabSwitch(t)}
                    disabled={submitting}
                    aria-pressed={active}
                    className="py-2 rounded-md text-sm font-semibold"
                    style={{
                      background: active ? 'var(--emerald)' : 'transparent',
                      color: active ? 'var(--on-emerald)' : 'var(--muted)',
                    }}>
                    {t === 'buy' ? 'Buy' : 'Sell'}
                  </button>
                )
              })}
            </div>

            {paperLoading ? (
              <p className="text-sm py-4" style={{ color: 'var(--muted)' }}>
                Loading…
              </p>
            ) : (
              <>
                {/* Position context (always shown) */}
                <div className="mb-4 p-3 rounded-lg"
                  style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                  {position ? (
                    <>
                      <p className="label-caps mb-1">Your position</p>
                      <p className="text-sm">
                        <span className="font-mono font-semibold">{formatShares(position.shares)}</span>
                        {' '}shares @{' '}
                        <span className="font-mono">{formatCurrency(position.avg_buy_price)}</span> avg
                      </p>
                    </>
                  ) : (
                    <p className="text-sm" style={{ color: 'var(--muted)' }}>
                      You don&apos;t own any shares of {tickerUpper} yet.
                    </p>
                  )}
                </div>

                {/* Shares input */}
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <label htmlFor="trade-shares" className="text-sm font-semibold">Shares</label>
                    <button
                      type="button"
                      onClick={handleMax}
                      disabled={submitting}
                      className="text-xs font-semibold hover:underline"
                      style={{ color: 'var(--emerald-text)' }}>
                      Max
                    </button>
                  </div>
                  <input
                    id="trade-shares"
                    type="text"
                    inputMode="decimal"
                    value={sharesInput}
                    onChange={handleSharesChange}
                    disabled={submitting}
                    placeholder="0"
                    autoFocus
                    className="w-full py-2 px-3 rounded-lg font-mono"
                    style={{
                      background: 'var(--bg)',
                      border: '1px solid var(--border)',
                      color: 'var(--text)',
                    }}
                  />
                </div>

                {/* Summary */}
                <div className="mb-5 space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span style={{ color: 'var(--muted)' }}>
                      {tab === 'buy' ? 'Estimated cost' : 'Estimated proceeds'}
                    </span>
                    <span className="font-mono font-semibold">
                      {sharesValid ? formatCurrency(estimatedTotal) : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span style={{ color: 'var(--muted)' }}>
                      {tab === 'buy' ? 'Cash available' : 'Cash balance'}
                    </span>
                    <span className="font-mono">{formatCurrency(cashBalance)}</span>
                  </div>
                  {tab === 'buy' && sharesValid && estimatedTotal <= cashBalance && (
                    <div className="flex items-center justify-between text-sm pt-2"
                      style={{ borderTop: '1px solid var(--border)' }}>
                      <span style={{ color: 'var(--muted)' }}>Cash after</span>
                      <span className="font-mono">{formatCurrency(cashBalance - estimatedTotal)}</span>
                    </div>
                  )}
                  {tab === 'sell' && sharesValid && position && sharesNum <= position.shares + 0.000001 && (
                    <div className="flex items-center justify-between text-sm pt-2"
                      style={{ borderTop: '1px solid var(--border)' }}>
                      <span style={{ color: 'var(--muted)' }}>Realized P/L</span>
                      <span className="font-mono font-semibold"
                        style={{
                          color: (price - position.avg_buy_price) >= 0 ? 'var(--up)' : 'var(--down)',
                        }}>
                        {formatCurrency((price - position.avg_buy_price) * sharesNum)}
                      </span>
                    </div>
                  )}
                </div>

                {validationMessage && (
                  <p className="text-xs mb-3" role="alert" style={{ color: 'var(--down)' }}>
                    {validationMessage}
                  </p>
                )}

                {error && (
                  <div className="rounded-lg p-3 mb-3"
                    role="alert"
                    style={{ background: 'color-mix(in srgb, var(--down) 10%, transparent)', border: '1px solid var(--down)' }}>
                    <p className="text-sm" style={{ color: 'var(--down)' }}>{error}</p>
                  </div>
                )}

                {successMessage && (
                  <div className="rounded-lg p-3 mb-3"
                    role="status"
                    style={{ background: 'color-mix(in srgb, var(--emerald) 10%, transparent)', border: '1px solid var(--emerald)' }}>
                    <p className="text-sm" style={{ color: 'var(--emerald-text)' }}>{successMessage}</p>
                  </div>
                )}

                {/* Action buttons */}
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={submitting}
                    className="btn-ghost px-4 py-2 rounded-lg text-sm font-semibold"
                    style={{ opacity: submitting ? 0.4 : 1 }}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={!canSubmit || submitting}
                    className="btn-emerald px-4 py-2 rounded-lg text-sm"
                    style={{ opacity: (!canSubmit || submitting) ? 0.4 : 1 }}>
                    {submitting
                      ? 'Processing…'
                      : tab === 'buy' ? 'Buy' : 'Sell'}
                  </button>
                </div>
              </>
            )}
          </>
      )}
    </Modal>
  )
}