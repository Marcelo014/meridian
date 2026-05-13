'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

function formatCurrency(n) {
  if (!Number.isFinite(n)) return '—'
  return n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatShares(n) {
  if (!Number.isFinite(n)) return '0'
  // Show up to 4 decimals, trim trailing zeros
  return parseFloat(n.toFixed(4)).toString()
}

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

  // Body scroll lock + ESC to close
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKey(e) {
      if (e.key === 'Escape' && !submitting) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, submitting, onClose])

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
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0, 0, 0, 0.6)' }}
          onClick={() => {
            if (!submitting) onClose()
          }}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.15 }}
            className="rounded-xl p-6 max-w-md w-full"
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
            }}
            onClick={(e) => e.stopPropagation()}>

            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold">{tickerUpper}</h3>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {company || 'Trade'}
                </p>
              </div>
              <p className="text-2xl font-mono font-bold" style={{ color: 'var(--accent)' }}>
                {Number.isFinite(price) ? formatCurrency(price) : '—'}
              </p>
            </div>

            {/* Buy/Sell tabs */}
            <div className="grid grid-cols-2 gap-2 mb-5 p-1 rounded-lg"
              style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
              {['buy', 'sell'].map((t) => {
                const active = tab === t
                return (
                  <button
                    key={t}
                    onClick={() => handleTabSwitch(t)}
                    disabled={submitting}
                    className="py-2 rounded-md text-sm font-semibold transition-colors"
                    style={{
                      background: active ? 'var(--accent)' : 'transparent',
                      color: active ? 'white' : 'var(--text-muted)',
                      cursor: submitting ? 'not-allowed' : 'pointer',
                    }}>
                    {t === 'buy' ? 'Buy' : 'Sell'}
                  </button>
                )
              })}
            </div>

            {paperLoading ? (
              <p className="text-sm py-4" style={{ color: 'var(--text-muted)' }}>
                Loading...
              </p>
            ) : (
              <>
                {/* Position context (always shown) */}
                <div className="mb-4 p-3 rounded-lg"
                  style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                  {position ? (
                    <>
                      <p className="text-xs uppercase tracking-wider mb-1"
                        style={{ color: 'var(--text-muted)' }}>
                        Your position
                      </p>
                      <p className="text-sm">
                        <span className="font-mono font-semibold">{formatShares(position.shares)}</span>
                        {' '}shares @{' '}
                        <span className="font-mono">{formatCurrency(position.avg_buy_price)}</span> avg
                      </p>
                    </>
                  ) : (
                    <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                      You don't own any shares of {tickerUpper} yet.
                    </p>
                  )}
                </div>

                {/* Shares input */}
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-semibold">Shares</label>
                    <button
                      onClick={handleMax}
                      disabled={submitting}
                      className="text-xs font-semibold hover:underline"
                      style={{ color: 'var(--accent)' }}>
                      Max
                    </button>
                  </div>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={sharesInput}
                    onChange={handleSharesChange}
                    disabled={submitting}
                    placeholder="0"
                    autoFocus
                    className="w-full py-2 px-3 rounded-lg font-mono outline-none transition-colors"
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
                    <span style={{ color: 'var(--text-muted)' }}>
                      {tab === 'buy' ? 'Estimated cost' : 'Estimated proceeds'}
                    </span>
                    <span className="font-mono font-semibold">
                      {sharesValid ? formatCurrency(estimatedTotal) : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span style={{ color: 'var(--text-muted)' }}>
                      {tab === 'buy' ? 'Cash available' : 'Cash balance'}
                    </span>
                    <span className="font-mono">{formatCurrency(cashBalance)}</span>
                  </div>
                  {tab === 'buy' && sharesValid && estimatedTotal <= cashBalance && (
                    <div className="flex items-center justify-between text-sm pt-2"
                      style={{ borderTop: '1px solid var(--border)' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Cash after</span>
                      <span className="font-mono">{formatCurrency(cashBalance - estimatedTotal)}</span>
                    </div>
                  )}
                  {tab === 'sell' && sharesValid && position && sharesNum <= position.shares + 0.000001 && (
                    <div className="flex items-center justify-between text-sm pt-2"
                      style={{ borderTop: '1px solid var(--border)' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Realized P/L</span>
                      <span className="font-mono font-semibold"
                        style={{
                          color: (price - position.avg_buy_price) >= 0 ? 'var(--accent)' : '#dc2626',
                        }}>
                        {formatCurrency((price - position.avg_buy_price) * sharesNum)}
                      </span>
                    </div>
                  )}
                </div>

                {validationMessage && (
                  <p className="text-xs mb-3" style={{ color: '#dc2626' }}>
                    {validationMessage}
                  </p>
                )}

                {error && (
                  <div className="rounded-lg p-3 mb-3"
                    style={{ background: 'rgba(220, 38, 38, 0.1)', border: '1px solid #dc2626' }}>
                    <p className="text-sm" style={{ color: '#dc2626' }}>{error}</p>
                  </div>
                )}

                {successMessage && (
                  <div className="rounded-lg p-3 mb-3"
                    style={{ background: 'rgba(34, 197, 94, 0.1)', border: '1px solid var(--accent)' }}>
                    <p className="text-sm" style={{ color: 'var(--accent)' }}>{successMessage}</p>
                  </div>
                )}

                {/* Action buttons */}
                <div className="flex items-center justify-end gap-2">
                  <button
                    onClick={onClose}
                    disabled={submitting}
                    className="px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
                    style={{
                      background: 'transparent',
                      color: 'var(--text)',
                      border: '1px solid var(--border)',
                      opacity: submitting ? 0.4 : 1,
                      cursor: submitting ? 'not-allowed' : 'pointer',
                    }}>
                    Cancel
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={!canSubmit || submitting}
                    className="px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
                    style={{
                      background: 'var(--accent)',
                      color: 'white',
                      opacity: (!canSubmit || submitting) ? 0.4 : 1,
                      cursor: (!canSubmit || submitting) ? 'not-allowed' : 'pointer',
                    }}>
                    {submitting
                      ? 'Processing...'
                      : tab === 'buy' ? 'Buy' : 'Sell'}
                  </button>
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}