'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import PriceChart from '@/app/components/stock/PriceChart'
import CompanyStats from '@/app/components/stock/CompanyStats'
import NewsBar from '@/app/components/stock/NewsBar'
import BriefingCard from '@/app/components/ai/BriefingCard'
import ChatTutor from '@/app/components/ai/ChatTutor'
import IndicatorPanel from '@/app/components/stock/IndicatorPanel'

export default function StockPage() {
  const { ticker } = useParams()
  const [quote, setQuote] = useState(null)
  const [stats, setStats] = useState(null)
  const [candles, setCandles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function fetchData() {
      setLoading(true)
      setError(null)
      try {
        const [quoteRes, statsRes, historyRes] = await Promise.all([
          fetch(`/api/stock/quote?ticker=${ticker}`),
          fetch(`/api/stock/details?ticker=${ticker}`),
          fetch(`/api/stock/history?ticker=${ticker}&range=3M`),
        ])
        const quoteData = await quoteRes.json()
        const statsData = await statsRes.json()
        const historyData = await historyRes.json()
        if (cancelled) return
        if (quoteData.error) throw new Error(quoteData.error)
        setQuote(quoteData)
        setStats(statsData)
        setCandles(historyData.candles || [])
      } catch (err) {
        if (cancelled) return
        setError('Could not load stock data.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    const delay = setTimeout(fetchData, 400)
    return () => {
      cancelled = true
      clearTimeout(delay)
    }
  }, [ticker])

  if (loading) return (
    <div className="flex items-center justify-center mt-32">
      <p style={{ color: 'var(--text-muted)' }}>Loading {ticker}...</p>
    </div>
  )

  if (error) return (
    <div className="flex items-center justify-center mt-32">
      <p style={{ color: 'var(--loss)' }}>{error}</p>
    </div>
  )

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <p className="text-sm font-mono mb-1" style={{ color: 'var(--text-muted)' }}>{quote.ticker}</p>
        <h1 className="text-3xl font-bold mb-2">{quote.company}</h1>
        <p className="text-5xl font-mono font-bold" style={{ color: 'var(--accent)' }}>
          {quote.price != null ? `$${quote.price.toFixed(2)}` : 'N/A'}
        </p>
        <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
          Previous close · 15-min delayed data
        </p>
      </div>

      {/* Two column — stats left, AI briefing right */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 mb-6">
        <CompanyStats stats={stats} />
        <BriefingCard ticker={ticker} quote={quote} stats={stats} />
      </div>

      {/* Chart */}
      <PriceChart ticker={quote.ticker} candles={candles} />

      {/* Basic OHLCV stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-6">
        {[
          { label: 'Open', value: quote.open != null ? `$${quote.open.toFixed(2)}` : 'N/A' },
          { label: 'High', value: quote.high != null ? `$${quote.high.toFixed(2)}` : 'N/A' },
          { label: 'Low', value: quote.low != null ? `$${quote.low.toFixed(2)}` : 'N/A' },
          { label: 'Volume', value: quote.volume != null ? quote.volume.toLocaleString() : 'N/A' },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-xl p-4"
            style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
            <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>{label}</p>
            <p className="text-lg font-mono font-semibold">{value}</p>
          </div>
        ))}
      </div>

      {/* Indicator Panels */}
      <div className="mb-6">
        <p className="text-sm font-semibold mb-3" style={{ color: 'var(--text-muted)' }}>
          Indicators
        </p>
        <IndicatorPanel
          name="RSI (14)"
          candles={candles}
          description="Enable AI from settings to get a plain English explanation of what the RSI is telling you about this stock right now."
        />
        <IndicatorPanel
          name="MACD"
          candles={candles}
          description="Enable AI from settings to get a plain English explanation of what the MACD crossover means for this stock right now."
        />
      </div>

      {/* News */}
      <NewsBar ticker={quote.ticker} />

      {/* Chat Tutor */}
      <ChatTutor ticker={ticker} quote={quote} stats={stats} />
    </div>
  )
}