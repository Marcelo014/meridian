'use client'

import { useState, useEffect, useMemo } from 'react'
import { useAI } from '@/lib/aiContext'
import RSIChart from './RSIChart'
import MACDChart from './MACDChart'
import TutorNote from '@/app/components/ui/TutorNote'
import { calculateRSI, calculateMACD } from '@/lib/indicators'
import { rsiStatus, macdStatus } from '@/lib/indicatorStatus'

const TONE_COLOR = { up: 'var(--up)', down: 'var(--down)', neutral: 'var(--muted)' }

export default function IndicatorPanel({ name, candles, ticker, company }) {
  const { capabilities } = useAI()
  const [explanation, setExplanation] = useState(null)
  const [requestState, setRequestState] = useState('idle') // idle | loading | done | failed
  const hasData = candles && candles.length > 0
  const isRSI = name.startsWith('RSI')

  const latestValue = useMemo(() => {
    if (!hasData) return null
    const closes = candles.map(c => c.close)
    const values = isRSI ? calculateRSI(closes) : calculateMACD(closes)
    return values[values.length - 1] ?? null
  }, [candles, hasData, isRSI])

  const status = isRSI ? rsiStatus(latestValue) : macdStatus(latestValue)

  useEffect(() => {
    if (!capabilities.indicators || !hasData || !ticker) return
    let cancelled = false

    async function fetchExplanation() {
      setRequestState('loading')
      try {
        const res = await fetch('/api/ai/indicator', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ticker,
            company,
            indicator: isRSI ? 'RSI' : 'MACD',
            value: latestValue,
          }),
        })
        if (cancelled) return
        const data = res.ok ? await res.json() : null
        if (cancelled) return
        if (data?.explanation) {
          setExplanation(data.explanation)
          setRequestState('done')
        } else {
          setRequestState('failed')
        }
      } catch (err) {
        console.error('Indicator explanation error:', err)
        if (!cancelled) setRequestState('failed')
      }
    }

    fetchExplanation()
    return () => { cancelled = true }
    // latestValue/company/isRSI are derived from the same inputs; refetch per ticker.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [capabilities.indicators, ticker, hasData])

  const valueText = isRSI
    ? Number.isFinite(latestValue) ? latestValue.toFixed(1) : null
    : Number.isFinite(latestValue?.histogram) ? `${latestValue.histogram >= 0 ? '+' : '−'}${Math.abs(latestValue.histogram).toFixed(2)}` : null

  return (
    <section className="rounded-xl p-4 mb-4" aria-label={name}
      style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 mb-1">
        <h3 className="text-sm font-semibold">
          {name}
          {valueText && <span className="font-mono font-normal ml-2" style={{ color: 'var(--muted)' }}>{valueText}</span>}
        </h3>
        {status && (
          <span className="label-caps rounded-full px-2 py-0.5"
            style={{ color: TONE_COLOR[status.tone], border: `1px solid ${TONE_COLOR[status.tone]}` }}>
            {status.label}
          </span>
        )}
      </div>
      {status && (
        <p className="text-sm mb-3" style={{ color: 'var(--text)' }}>{status.sentence}</p>
      )}

      <div className="rounded-lg mb-3 overflow-hidden"
        style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
        {!hasData ? (
          <div className="flex items-center justify-center h-24">
            <p className="text-xs" style={{ color: 'var(--muted)' }}>Chart unavailable</p>
          </div>
        ) : isRSI ? (
          <RSIChart candles={candles} />
        ) : (
          <MACDChart candles={candles} />
        )}
      </div>

      {capabilities.indicators && (
        <TutorNote
          status={
            requestState === 'done' ? null
              : requestState === 'failed' ? 'The tutor could not write a note this time.'
              : 'The tutor is writing a note…'
          }>
          {explanation}
        </TutorNote>
      )}
    </section>
  )
}
