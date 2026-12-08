'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import Modal from '@/app/components/ui/Modal'
import TutorNote from '@/app/components/ui/TutorNote'
import { formatCurrency, formatSignedCurrency } from '@/lib/format'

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

  const realizedPl = data?.sell?.realized_pl
  const plColor = !Number.isFinite(realizedPl)
    ? 'var(--text)'
    : realizedPl >= 0 ? 'var(--up)' : 'var(--down)'

  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-xl" align="top">
      {({ titleId }) => (
          <>
            {/* Header */}
            <div className="flex items-start justify-between mb-1">
              <div>
                <p className="label-caps mb-1">Tutor&apos;s debrief</p>
                <h2 id={titleId} className="font-serif text-3xl leading-tight">
                  <span className="font-mono text-2xl">{data?.ticker || '…'}</span>
                </h2>
              </div>
              <button type="button" onClick={onClose} aria-label="Close debrief"
                className="w-8 h-8 rounded-full flex items-center justify-center text-base"
                style={{
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  color: 'var(--muted)',
                }}>
                <span aria-hidden="true">×</span>
              </button>
            </div>

            {data && (
              <div className="mb-5 mt-3 p-3 rounded-lg"
                style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                <div className="flex items-center justify-between text-sm">
                  <span style={{ color: 'var(--muted)' }}>Trade</span>
                  <span className="font-mono">
                    {data.buy ? `${formatCurrency(data.buy.price)} → ` : ''}
                    {formatCurrency(data.sell.price)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm mt-2 pt-2"
                  style={{ borderTop: '1px solid var(--border)' }}>
                  <span style={{ color: 'var(--muted)' }}>Realized P/L</span>
                  <span className="font-mono font-semibold" style={{ color: plColor }}>
                    {formatSignedCurrency(realizedPl)}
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
                  style={{ color: 'var(--emerald-text)' }}>
                  Generating debrief…
                </motion.div>
                <p className="text-xs mt-2" style={{ color: 'var(--muted)' }}>
                  Analyzing indicators and news context
                </p>
              </div>
            )}

            {error && !loading && (
              <div className="rounded-lg p-3 mb-3"
                role="alert"
                style={{ background: 'color-mix(in srgb, var(--down) 10%, transparent)', border: '1px solid var(--down)' }}>
                <p className="text-sm" style={{ color: 'var(--down)' }}>{error}</p>
                <button type="button" onClick={fetchDebrief}
                  className="text-xs font-semibold mt-2 hover:underline"
                  style={{ color: 'var(--down)' }}>
                  Try again
                </button>
              </div>
            )}

            {!loading && !error && data && (
              <div className="space-y-5">

                {/* AT BUY MOMENT */}
                {data.indicators?.buy && (
                  <div>
                    <p className="label-caps mb-2">
                      At your buy moment
                    </p>
                    <div className="flex items-center gap-3 text-xs mb-2 font-mono"
                      style={{ color: 'var(--muted)' }}>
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
                  <p className="label-caps mb-2">
                    At your sell moment
                  </p>
                  <div className="flex items-center gap-3 text-xs mb-2 font-mono"
                    style={{ color: 'var(--muted)' }}>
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
                    <p className="label-caps mb-2">
                      What happened in between
                    </p>
                    <p className="text-xs mb-2" style={{ color: 'var(--muted)' }}>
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
                    <TutorNote label="Verdict">{data.debrief.verdict}</TutorNote>
                  </div>
                )}

                <p className="text-xs pt-3 italic"
                  style={{ color: 'var(--muted)', borderTop: '1px solid var(--border)' }}>
                  Educational only. Not financial advice.
                </p>
              </div>
            )}

            {/* Close button at bottom */}
            <div className="flex justify-end mt-5">
              <button type="button" onClick={onClose}
                className="btn-ghost px-4 py-2 rounded-lg text-sm font-semibold">
                Close
              </button>
            </div>
          </>
      )}
    </Modal>
  )
}