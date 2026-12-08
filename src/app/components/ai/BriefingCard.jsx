'use client'

import { useState } from 'react'
import { useAI } from '@/lib/aiContext'
import TutorNote from '@/app/components/ui/TutorNote'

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
    } catch {
      setError('Could not generate briefing.')
    } finally {
      setLoading(false)
    }
  }

  const button = !loading && (
    <button
      type="button"
      onClick={fetchBriefing}
      className={`text-xs px-3 py-1 rounded-full ${briefing ? 'btn-ghost' : 'btn-emerald'}`}>
      {briefing ? 'Refresh' : 'Generate'}
    </button>
  )

  return (
    <section className="rounded-xl p-4 mb-6" aria-label="AI briefing"
      style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
      <TutorNote
        label="Tutor's note · briefing"
        action={button}
        status={
          loading ? 'The tutor is writing a briefing…'
            : error ? error
            : !briefing ? 'Get a plain-English summary of what is happening with this stock right now.'
            : null
        }>
        {briefing}
      </TutorNote>
    </section>
  )
}
