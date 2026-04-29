'use client'

import { useState, useEffect } from 'react'
import { useAI } from '@/lib/aiContext'
import RSIChart from './RSIChart'
import MACDChart from './MACDChart'
import { calculateRSI, calculateMACD } from '@/lib/indicators'

export default function IndicatorPanel({ name, candles, ticker, company }) {
  const { capabilities } = useAI()
  const [explanation, setExplanation] = useState(null)
  const [loading, setLoading] = useState(false)
  const hasData = candles && candles.length > 0

  const isRSI = name.startsWith('RSI')

  function getLatestValue() {
    if (!candles || candles.length === 0) return null
    const closes = candles.map(c => c.close)
    if (isRSI) {
      const values = calculateRSI(closes)
      return values[values.length - 1] ?? null
    } else {
      const values = calculateMACD(closes)
      return values[values.length - 1] ?? null
    }
  }

  useEffect(() => {
    if (!capabilities.indicators || !hasData || !ticker) return
    let cancelled = false

    async function fetchExplanation() {
      setLoading(true)
      try {
        const latestValue = getLatestValue()
        const res = await fetch('/api/ai/indicator', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ticker,
            company,
            indicator: isRSI ? 'RSI' : 'MACD',
            value: latestValue,
          })
        })
        const data = await res.json()
        if (cancelled) return
        if (data.explanation) setExplanation(data.explanation)
      } catch (err) {
        console.error('Indicator explanation error:', err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchExplanation()
    return () => { cancelled = true }
  }, [capabilities.indicators, ticker, hasData])

  return (
    <div className="rounded-xl p-4 mb-4"
      style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-semibold">{name}</p>
      </div>

      {/* Chart area */}
      <div className="rounded-lg mb-3 overflow-hidden"
        style={{ background: 'var(--background)', border: '1px solid var(--border)' }}>
        {!hasData ? (
          <div className="flex items-center justify-center h-24">
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Loading chart...</p>
          </div>
        ) : isRSI ? (
          <RSIChart candles={candles} />
        ) : (
          <MACDChart candles={candles} />
        )}
      </div>

      {/* AI explanation — only when enabled */}
      {capabilities.indicators && (
        <div className="rounded-lg p-3"
          style={{ background: 'var(--background)', border: '1px solid var(--border)' }}>
          <p className="text-xs mb-1 font-semibold" style={{ color: 'var(--accent)' }}>
            AI Explanation
          </p>
          {loading && (
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Generating explanation...</p>
          )}
          {!loading && explanation && (
            <p className="text-xs leading-relaxed">{explanation}</p>
          )}
          {!loading && !explanation && (
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Could not generate explanation.</p>
          )}
        </div>
      )}
    </div>
  )
}