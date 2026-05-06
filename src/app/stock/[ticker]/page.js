'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import PriceChart from '@/app/components/stock/PriceChart'
import CompanyStats from '@/app/components/stock/CompanyStats'
import NewsBar from '@/app/components/stock/NewsBar'
import BriefingCard from '@/app/components/ai/BriefingCard'
import ChatTutor from '@/app/components/ai/ChatTutor'
import IndicatorPanel from '@/app/components/stock/IndicatorPanel'
import { calculateRSI, calculateMACD } from '@/lib/indicators'
import { useAI } from '@/lib/aiContext'

export default function StockPage() {
  const { ticker } = useParams()
  const [quote, setQuote] = useState(null)
  const [stats, setStats] = useState(null)
  const [candles, setCandles] = useState([])
  const [news, setNews] = useState([])
  const [latestRSI, setLatestRSI] = useState(null)
  const [latestMACD, setLatestMACD] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const { capabilities } = useAI()

  // Initial data fetch
  useEffect(() => {
    let cancelled = false

    async function fetchData() {
      setLoading(true)
      setError(null)
      try {
        const [quoteRes, statsRes, historyRes, newsRes] = await Promise.all([
          fetch(`/api/stock/quote?ticker=${ticker}`),
          fetch(`/api/stock/details?ticker=${ticker}`),
          fetch(`/api/stock/history?ticker=${ticker}&range=3M`),
          fetch(`/api/stock/news?ticker=${ticker}`),
        ])

        if (!quoteRes.ok) throw new Error(`Quote fetch failed: ${quoteRes.status}`)
        if (!statsRes.ok) throw new Error(`Stats fetch failed: ${statsRes.status}`)
        if (!historyRes.ok) throw new Error(`History fetch failed: ${historyRes.status}`)
        if (!newsRes.ok) throw new Error(`News fetch failed: ${newsRes.status}`)

        const quoteData = await quoteRes.json()
        const statsData = await statsRes.json()
        const historyData = await historyRes.json()
        const newsData = await newsRes.json()
        if (cancelled) return
        if (quoteData.error) throw new Error(quoteData.error)
        setQuote(quoteData)
        setStats(statsData)
        setNews(newsData.articles || [])

        const candleData = historyData.candles || []
        setCandles(candleData)

        const closes = candleData.map(c => c.close)
        const rsiValues = calculateRSI(closes)
        const macdValues = calculateMACD(closes)
        setLatestRSI(rsiValues[rsiValues.length - 1] ?? null)
        setLatestMACD(macdValues[macdValues.length - 1] ?? null)
      } catch (err) {
        if (cancelled) return
        setError('Could not load stock data.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchData()
    return () => { cancelled = true }
  }, [ticker])

  // Poll for fresh quote every 30 seconds
  useEffect(() => {
    if (!quote) return

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/stock/quote?ticker=${ticker}`)
        if (!res.ok) return
        const data = await res.json()
        if (data.error) return
        setQuote(data)
      } catch (err) {
        console.error('Poll error:', err)
      }
    }, 10000)

    return () => clearInterval(interval)
  }, [ticker, quote])

  if (loading) return (
    <div className="max-w-4xl mx-auto animate-pulse">
      {/* Header skeleton */}
      <div className="mb-8">
        <div className="h-4 w-16 rounded mb-2" style={{ background: 'var(--border)' }} />
        <div className="h-8 w-48 rounded mb-2" style={{ background: 'var(--border)' }} />
        <div className="h-12 w-36 rounded" style={{ background: 'var(--border)' }} />
      </div>

      {/* Two column skeleton */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 mb-6">
        <div className="h-40 rounded-xl" style={{ background: 'var(--border)' }} />
        <div className="h-40 rounded-xl" style={{ background: 'var(--border)' }} />
      </div>

      {/* Chart skeleton */}
      <div className="h-64 rounded-xl mb-6" style={{ background: 'var(--border)' }} />

      {/* Stats skeleton */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-20 rounded-xl" style={{ background: 'var(--border)' }} />
        ))}
      </div>
    </div>
  )

  if (error) return (
    <div className="flex flex-col items-center justify-center mt-32 gap-3">
      <p className="text-4xl">📉</p>
      <p className="text-lg font-semibold">Couldn't load {ticker}</p>
      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
        This ticker may not exist or data is temporarily unavailable.
      </p>
      <a href="/"
        className="mt-2 px-4 py-2 rounded-lg text-sm font-semibold"
        style={{ background: 'var(--accent)', color: '#0e0e0e' }}>
        Go home
      </a>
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
      <div className={`grid grid-cols-1 gap-4 mb-6 ${capabilities.briefing ? 'sm:grid-cols-2' : ''}`}>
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
          <div key={label} className="hover-lift rounded-xl p-4"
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
        <IndicatorPanel name="RSI (14)" candles={candles} ticker={ticker} company={quote.company} />
        <IndicatorPanel name="MACD" candles={candles} ticker={ticker} company={quote.company} />
      </div>

      {/* News */}
      <NewsBar news={news} />

      {/* Chat Tutor */}
      <ChatTutor ticker={ticker} quote={quote} stats={stats} news={news} rsi={latestRSI} macd={latestMACD} />
    </div>
  )
}