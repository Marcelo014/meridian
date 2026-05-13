'use client'

import { useEffect, useState, useCallback } from 'react'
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

function formatRSI(rsi) {
  if (!Number.isFinite(rsi)) return '—'
  let descriptor = 'neutral'
  if (rsi > 70) descriptor = 'overbought'
  else if (rsi < 30) descriptor = 'oversold'
  return `${rsi.toFixed(1)} (${descriptor})`
}

function formatMACDDescriptor(line, signal, hist) {
  if (!Number.isFinite(line) || !Number.isFinite(signal)) return '—'
  if (!Number.isFinite(hist)) return line > signal ? 'bullish' : 'bearish'
  return hist > 0 ? 'bullish' : 'bearish'
}

export default function DebriefModal({ open, onClose, transactionId }) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [data, setData] = useState(null)

  const fetchDebrief = useCallback(async () => {
    if (!transactionId) return
    setLoading(true)
    setError(null)
    setData(null)
    try {
      const res = await fetch('/api/ai/debrief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transaction_id: transactionId }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to generate debrief')
      setData(json)
    } catch (err) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }, [transactionId])

  useEffect(() => {
    if (open && transactionId) fetchDebrief()
  }, [open, transactionId, fetchDebrief])

  // Body scroll lock + ESC to close
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKey(e) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  const realizedPl = data?.sell?.realized_pl
  const plColor = !Number.isFinite(realizedPl)
    ? 'var(--text)'
    : realizedPl >= 0 ? 'var(--accent)' : '#dc2626'

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 flex items-start justify-center p-4 overflow-y-auto"
style={{ background: 'rgba(0, 0, 0, 0.6)' }}
          onClick={onClose}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.15 }}
            className="rounded-xl p-6 max-w-xl w-full mt-8 mb-8"
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
            }}
            onClick={(e) => e.stopPropagation()}>

            {/* Header */}
            <div className="flex items-start justify-between mb-1">
              <div>
                <p className="text-xs uppercase tracking-wider mb-1"
                  style={{ color: 'var(--text-muted)' }}>
                  AI Debrief
                </p>
                <h3 className="text-xl font-bold">{data?.ticker || '...'}</h3>
              </div>
              <button onClick={onClose}
                className="w-7 h-7 rounded-full flex items-center justify-center text-base transition-opacity hover:opacity-70"
                style={{
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-muted)',
                }}>
                ×
              </button>
            </div>

            {data && (
              <div className="mb-5 mt-3 p-3 rounded-lg"
                style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                <div className="flex items-center justify-between text-sm">
                  <span style={{ color: 'var(--text-muted)' }}>Trade</span>
                  <span className="font-mono">
                    {data.buy ? `${formatCurrency(data.buy.price)} → ` : ''}
                    {formatCurrency(data.sell.price)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm mt-2 pt-2"
                  style={{ borderTop: '1px solid var(--border)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Realized P/L</span>
                  <span className="font-mono font-semibold" style={{ color: plColor }}>
                    {realizedPl >= 0 ? '+' : ''}{formatCurrency(realizedPl)}
                  </span>
                </div>
              </div>
            )}

            {loading && (
              <div className="py-8 flex flex-col items-center justify-center">
                <motion.div
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  className="text-sm font-semibold"
                  style={{ color: 'var(--accent)' }}>
                  Generating debrief...
                </motion.div>
                <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
                  Analyzing indicators and news context
                </p>
              </div>
            )}

            {error && !loading && (
              <div className="rounded-lg p-3 mb-3"
                style={{ background: 'rgba(220, 38, 38, 0.1)', border: '1px solid #dc2626' }}>
                <p className="text-sm" style={{ color: '#dc2626' }}>{error}</p>
                <button onClick={fetchDebrief}
                  className="text-xs font-semibold mt-2 hover:underline"
                  style={{ color: '#dc2626' }}>
                  Try again
                </button>
              </div>
            )}

            {!loading && !error && data && (
              <div className="space-y-5">

                {/* AT BUY MOMENT */}
                {data.indicators?.buy && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider mb-2"
                      style={{ color: 'var(--text-muted)' }}>
                      At your buy moment
                    </p>
                    <div className="flex items-center gap-3 text-xs mb-2 font-mono"
                      style={{ color: 'var(--text-muted)' }}>
                      <span>RSI {formatRSI(data.indicators.buy.rsi)}</span>
                      <span>·</span>
                      <span>MACD {formatMACDDescriptor(
                        data.indicators.buy.macd_line,
                        data.indicators.buy.macd_signal,
                        data.indicators.buy.macd_histogram
                      )}</span>
                    </div>
                    {data.debrief.buy_read && (
                      <p className="text-sm leading-relaxed">{data.debrief.buy_read}</p>
                    )}
                  </div>
                )}

                {/* AT SELL MOMENT */}
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider mb-2"
                    style={{ color: 'var(--text-muted)' }}>
                    At your sell moment
                  </p>
                  <div className="flex items-center gap-3 text-xs mb-2 font-mono"
                    style={{ color: 'var(--text-muted)' }}>
                    <span>RSI {formatRSI(data.indicators.sell.rsi)}</span>
                    <span>·</span>
                    <span>MACD {formatMACDDescriptor(
                      data.indicators.sell.macd_line,
                      data.indicators.sell.macd_signal,
                      data.indicators.sell.macd_histogram
                    )}</span>
                  </div>
                  {data.debrief.sell_read && (
                    <p className="text-sm leading-relaxed">{data.debrief.sell_read}</p>
                  )}
                </div>

                {/* NEWS CONTEXT */}
                {data.debrief.news_context && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider mb-2"
                      style={{ color: 'var(--text-muted)' }}>
                      What happened in between
                    </p>
                    <p className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>
                      {data.news_count > 0
                        ? `${data.news_count} ${data.news_count === 1 ? 'article' : 'articles'} found in this window`
                        : 'No major news in this window'}
                    </p>
                    <p className="text-sm leading-relaxed">{data.debrief.news_context}</p>
                  </div>
                )}

                {/* VERDICT */}
                {data.debrief.verdict && (
                  <div className="pt-4" style={{ borderTop: '1px solid var(--border)' }}>
                    <p className="text-xs font-semibold uppercase tracking-wider mb-2"
                      style={{ color: 'var(--accent)' }}>
                      Verdict
                    </p>
                    <p className="text-sm leading-relaxed">{data.debrief.verdict}</p>
                  </div>
                )}

                <p className="text-xs pt-3 italic"
                  style={{ color: 'var(--text-muted)', borderTop: '1px solid var(--border)' }}>
                  Educational only. Not financial advice.
                </p>
              </div>
            )}

            {/* Close button at bottom */}
            <div className="flex justify-end mt-5">
              <button onClick={onClose}
                className="px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
                style={{
                  background: 'transparent',
                  color: 'var(--text)',
                  border: '1px solid var(--border)',
                }}>
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}