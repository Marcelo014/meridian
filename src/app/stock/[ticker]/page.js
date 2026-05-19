'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams } from 'next/navigation'
import { useAuth } from '@clerk/nextjs'
import PriceChart from '@/app/components/stock/PriceChart'
import CompanyStats from '@/app/components/stock/CompanyStats'
import NewsBar from '@/app/components/stock/NewsBar'
import BriefingCard from '@/app/components/ai/BriefingCard'
import ChatTutor from '@/app/components/ai/ChatTutor'
import IndicatorPanel from '@/app/components/stock/IndicatorPanel'
import DataStatus from '@/app/components/DataStatus'
import { calculateRSI, calculateMACD } from '@/lib/indicators'
import { useAI } from '@/lib/aiContext'
import { useValueFlash } from '@/lib/useValueFlash'
import TradeModal from '@/app/components/stock/TradeModal'

const POLL_INTERVAL_MS = 1500

export default function StockPage() {
  const { ticker } = useParams()
  const { userId } = useAuth()
  const [quote, setQuote] = useState(null)
  const [stats, setStats] = useState(null)
  const [candles, setCandles] = useState([])
  const [news, setNews] = useState([])
  const [latestRSI, setLatestRSI] = useState(null)
  const [latestMACD, setLatestMACD] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [inWatchlist, setInWatchlist] = useState(false)
  const [watchlistBusy, setWatchlistBusy] = useState(false)
  const [tradeOpen, setTradeOpen] = useState(false)
  const { capabilities } = useAI()

  const priceFlash = useValueFlash(quote?.price)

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

  // Poll for fresh quote (paused when tab is hidden)
  useEffect(() => {
    if (!quote) return

    let intervalId = null

    async function pollOnce() {
      try {
        const res = await fetch(`/api/stock/quote?ticker=${ticker}`)
        if (!res.ok) return
        const data = await res.json()
        if (data.error) return
        setQuote(data)
      } catch (err) {
        // Silent fail — next poll will retry
      }
    }

    function startPolling() {
      if (intervalId) return
      intervalId = setInterval(pollOnce, POLL_INTERVAL_MS)
    }

    function stopPolling() {
      if (intervalId) {
        clearInterval(intervalId)
        intervalId = null
      }
    }

    function handleVisibilityChange() {
      if (document.hidden) {
        stopPolling()
      } else {
        // Immediate poll on return so the user sees fresh data right away,
        // then resume the interval
        pollOnce()
        startPolling()
      }
    }

    // Start polling immediately if tab is visible
    if (!document.hidden) startPolling()
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      stopPolling()
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [ticker, quote])

  // Check whether this ticker is in the user's watchlist
  const refreshWatchlistStatus = useCallback(async () => {
    if (!userId || !ticker) {
      setInWatchlist(false)
      return
    }
    try {
      const res = await fetch('/api/watchlist')
      if (!res.ok) {
        setInWatchlist(false)
        return
      }
      const data = await res.json()
      const tickers = (data.watchlist || []).map(s => s.ticker)
      setInWatchlist(tickers.includes(ticker.toString().toUpperCase()))
    } catch {
      setInWatchlist(false)
    }
  }, [userId, ticker])

  useEffect(() => {
    refreshWatchlistStatus()
  }, [refreshWatchlistStatus])

  // Listen for changes from sidebar (or anywhere else)
  useEffect(() => {
    function handleChanged() {
      refreshWatchlistStatus()
    }
    window.addEventListener('watchlist:changed', handleChanged)
    return () => window.removeEventListener('watchlist:changed', handleChanged)
  }, [refreshWatchlistStatus])

  async function toggleWatchlist() {
    if (!userId || watchlistBusy) return
    const upperTicker = ticker.toString().toUpperCase()
    setWatchlistBusy(true)
    const previousState = inWatchlist
    setInWatchlist(!previousState)
    try {
      let res
      if (previousState) {
        res = await fetch(`/api/watchlist/${upperTicker}`, { method: 'DELETE' })
      } else {
        res = await fetch('/api/watchlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ticker: upperTicker }),
        })
      }
      if (!res.ok) {
        setInWatchlist(previousState)
        return
      }
      window.dispatchEvent(new Event('watchlist:changed'))
    } catch {
      setInWatchlist(previousState)
    } finally {
      setWatchlistBusy(false)
    }
  }

  if (loading) return (
    <div className="max-w-4xl mx-auto animate-pulse">
      <div className="mb-8">
        <div className="h-4 w-16 rounded mb-2" style={{ background: 'var(--border)' }} />
        <div className="h-8 w-48 rounded mb-2" style={{ background: 'var(--border)' }} />
        <div className="h-12 w-36 rounded" style={{ background: 'var(--border)' }} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 mb-6">
        <div className="h-40 rounded-xl" style={{ background: 'var(--border)' }} />
        <div className="h-40 rounded-xl" style={{ background: 'var(--border)' }} />
      </div>

      <div className="h-64 rounded-xl mb-6" style={{ background: 'var(--border)' }} />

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
        <div className="flex items-center gap-3 mb-2">
  <h1 className="text-3xl font-bold">{quote.company}</h1>
  {userId && (
    <>
      <button
        onClick={toggleWatchlist}
        disabled={watchlistBusy}
        title={inWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
        className="w-7 h-7 rounded-full flex items-center justify-center text-base font-semibold transition-opacity hover:opacity-80"
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          color: inWatchlist ? 'var(--loss)' : 'var(--accent)',
          opacity: watchlistBusy ? 0.5 : 1,
          cursor: watchlistBusy ? 'wait' : 'pointer',
        }}>
        {inWatchlist ? '×' : '+'}
      </button>
      <button
        onClick={() => setTradeOpen(true)}
        className="ml-auto px-4 py-1.5 rounded-lg text-sm font-semibold transition-opacity hover:opacity-90"
        style={{
          background: 'var(--accent)',
          color: 'white',
        }}>
        Buy / Sell
      </button>
    </>
  )}
</div>
        <p className="text-5xl font-mono font-bold"
          style={{
            color: priceFlash || 'var(--accent)',
            transition: 'color 200ms ease-out',
          }}>
          {quote.price != null ? `$${quote.price.toFixed(2)}` : 'N/A'}
        </p>
        <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
          <DataStatus />
        </p>
      </div>

      <div className={`grid grid-cols-1 gap-4 mb-6 ${capabilities.briefing ? 'sm:grid-cols-2' : ''}`}>
        <CompanyStats stats={stats} />
        <BriefingCard ticker={ticker} quote={quote} stats={stats} />
      </div>

      <PriceChart ticker={quote.ticker} candles={candles} />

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

      <div className="mb-6">
        <p className="text-sm font-semibold mb-3" style={{ color: 'var(--text-muted)' }}>
          Indicators
        </p>
        <IndicatorPanel name="RSI (14)" candles={candles} ticker={ticker} company={quote.company} />
        <IndicatorPanel name="MACD" candles={candles} ticker={ticker} company={quote.company} />
      </div>

      <NewsBar news={news} />

      <ChatTutor ticker={ticker} quote={quote} stats={stats} news={news} rsi={latestRSI} macd={latestMACD} />
   <TradeModal
  open={tradeOpen}
  onClose={() => setTradeOpen(false)}
  ticker={ticker}
  company={quote.company}
  price={quote.price}
  rsi={latestRSI}
  macd={latestMACD}
/>
    </div>
  )
}