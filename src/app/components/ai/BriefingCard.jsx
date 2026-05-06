'use client'

import { useState } from 'react'
import { useAI } from '@/lib/aiContext'

export default function BriefingCard({ ticker, quote, stats }) {
  const { capabilities } = useAI()
  const [briefing, setBriefing] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  if (!capabilities.briefing) return null

  async function fetchBriefing() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/ai/briefing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticker,
          company: quote?.company,
          price: quote?.price,
          open: quote?.open,
          high: quote?.high,
          low: quote?.low,
          volume: quote?.volume,
          week_52_high: stats?.week_52_high,
          week_52_low: stats?.week_52_low,
          market_cap: stats?.market_cap,
        })
      })
      if (res.status === 401) {
        setError('Sign in to use AI features.')
        return
      }
      if (!res.ok) throw new Error(`Briefing fetch failed: ${res.status}`)
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setBriefing(data.briefing)
    } catch (err) {
      setError('Could not generate briefing.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="hover-lift rounded-xl p-4 mb-6"
      style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-semibold" style={{ color: 'var(--text-muted)' }}>
          AI Briefing
        </p>
        {!briefing && !loading && (
          <button
            onClick={fetchBriefing}
            className="text-xs px-3 py-1 rounded-full font-semibold"
            style={{ background: 'var(--accent)', color: '#0e0e0e' }}>
            Generate
          </button>
        )}
        {briefing && (
          <button
            onClick={fetchBriefing}
            className="text-xs px-3 py-1 rounded-full"
            style={{ color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
            Refresh
          </button>
        )}
      </div>

      {loading && (
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Generating briefing...</p>
      )}
      {error && (
        <p className="text-sm" style={{ color: 'var(--loss)' }}>{error}</p>
      )}
      {briefing && (
        <p className="text-sm leading-relaxed">{briefing}</p>
      )}
      {!briefing && !loading && !error && (
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Get a plain English summary of what is happening with this stock right now.
        </p>
      )}
    </div>
  )
}