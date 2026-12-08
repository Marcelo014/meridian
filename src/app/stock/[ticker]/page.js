'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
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
import TradeModal from '@/app/components/stock/TradeModal'
import AnimatedNumber from '@/app/components/ui/AnimatedNumber'
import { formatSignedCurrency, formatPercent, directionColor } from '@/lib/format'

const POLL_INTERVAL_MS = 1500

/** JSON body, or null if the request failed in any way. */
async function fetchJson(url) {
  try {
    const res = await fetch(url)
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export default function StockPage() {
  const { ticker } = useParams()
  const { userId } = useAuth()
  const [quote, setQuote] = useState(null)
  const [stats, setStats] = useState(null)
  const [candles, setCandles] = useState([])
  const [news, setNews] = useState([])
  const [newsFailed, setNewsFailed] = useState(false)
  const [latestRSI, setLatestRSI] = useState(null)
  const [latestMACD, setLatestMACD] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [inWatchlist, setInWatchlist] = useState(false)
  const [watchlistBusy, setWatchlistBusy] = useState(false)
  const [tradeOpen, setTradeOpen] = useState(false)
  const { capabilities } = useAI()

  // Initial data fetch
  useEffect(() => {
    let cancelled = false

    async function fetchData() {
      setLoading(true)
      setError(null)
      try {
        // Only the quote is essential; details, history and news may fail
        // on their own and the page still renders around them.
        const [quoteData, statsData, historyData, newsData] = await Promise.all([
          fetchJson(`/api/stock/quote?ticker=${ticker}`),
          fetchJson(`/api/stock/details?ticker=${ticker}`),
          fetchJson(`/api/stock/history?ticker=${ticker}&range=3M`),
          fetchJson(`/api/stock/news?ticker=${ticker}`),
        ])
        if (cancelled) return
        if (!quoteData || quoteData.error) throw new Error('Quote unavailable')
        setQuote(quoteData)
        setStats(statsData)
        setNews(newsData?.articles || [])
        setNewsFailed(!newsData || !!newsData.error)

        const candleData = historyData?.candles || []
        setCandles(candleData)

        const closes = candleData.map(c => c.close)
        const rsiValues = calculateRSI(closes)
        const macdValues = calculateMACD(closes)
        setLatestRSI(rsiValues[rsiValues.length - 1] ?? null)
        setLatestMACD(macdValues[macdValues.length - 1] ?? null)
      } catch {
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
        <div className="h-4 w-16 rounded mb-2" style={{ background: 'var(--surface-2)' }} />
        <div className="h-8 w-48 rounded mb-2" style={{ background: 'var(--surface-2)' }} />
        <div className="h-12 w-36 rounded" style={{ background: 'var(--surface-2)' }} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 mb-6">
        <div className="h-40 rounded-xl" style={{ background: 'var(--surface-2)' }} />
        <div className="h-40 rounded-xl" style={{ background: 'var(--surface-2)' }} />
      </div>

      <div className="h-64 rounded-xl mb-6" style={{ background: 'var(--surface-2)' }} />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-20 rounded-xl" style={{ background: 'var(--surface-2)' }} />
        ))}
      </div>
    </div>
  )

  if (error) return (
    <div className="flex flex-col items-center justify-center mt-24 gap-3 text-center">
      <p className="font-serif text-3xl">Couldn&apos;t load {ticker}</p>
      <p className="text-sm" style={{ color: 'var(--muted)' }}>
        This ticker may not exist or data is temporarily unavailable.
      </p>
      <Link href="/" className="btn-emerald mt-2 px-4 py-2 rounded-lg text-sm">
        Go home
      </Link>
    </div>
  )

  const change = Number.isFinite(quote.price) && Number.isFinite(quote.previous_close)
    ? quote.price - quote.previous_close
    : null
  const changePct = change != null && quote.previous_close ? (change / quote.previous_close) * 100 : null

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <header className="mb-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="label-caps mb-1">
              <span className="font-mono">{quote.ticker}</span>
              {stats?.exchange && <span> · {stats.exchange}</span>}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl leading-tight">{quote.company || quote.ticker}</h1>
          </div>
          {userId && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleWatchlist}
                disabled={watchlistBusy}
                aria-pressed={inWatchlist}
                className="btn-ghost px-3 py-1.5 rounded-lg text-sm"
                style={{ opacity: watchlistBusy ? 0.5 : 1, cursor: watchlistBusy ? 'wait' : 'pointer' }}>
                {inWatchlist ? '✓ Watching' : '+ Watchlist'}
              </button>
              <button
                type="button"
                onClick={() => setTradeOpen(true)}
                className="btn-emerald px-4 py-1.5 rounded-lg text-sm">
                Buy / Sell
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 mt-4">
          <p className="font-serif text-6xl sm:text-7xl leading-none">
            {Number.isFinite(quote.price) ? (
              <AnimatedNumber value={quote.price} mono={false} format={n => `$${n.toFixed(2)}`} color="var(--text)" />
            ) : 'N/A'}
          </p>
          {change != null && (
            <p className="font-mono text-lg" style={{ color: directionColor(change) }}>
              {formatSignedCurrency(change)} <span className="text-base">({formatPercent(changePct)})</span>
              <span className="sr-only"> since the previous close</span>
            </p>
          )}
        </div>
        <p className="text-xs mt-3" style={{ color: 'var(--muted)' }}>
          <DataStatus />
        </p>
      </header>

      <div className={`grid grid-cols-1 gap-4 ${capabilities.briefing ? 'sm:grid-cols-2' : ''}`}>
        <CompanyStats stats={stats} />
        <BriefingCard ticker={ticker} quote={quote} stats={stats} />
      </div>

      <PriceChart ticker={quote.ticker} candles={candles} />

      <section aria-label="Today" className="grid grid-cols-2 sm:grid-cols-4 mb-8 rounded-xl overflow-hidden"
        style={{ border: '1px solid var(--border)', background: 'var(--surface)' }}>
        {[
          { label: 'Open', value: quote.open != null ? `$${quote.open.toFixed(2)}` : 'N/A' },
          { label: 'High', value: quote.high != null ? `$${quote.high.toFixed(2)}` : 'N/A' },
          { label: 'Low', value: quote.low != null ? `$${quote.low.toFixed(2)}` : 'N/A' },
          { label: 'Volume', value: quote.volume != null ? quote.volume.toLocaleString() : 'N/A' },
        ].map(({ label, value }, i) => (
          <div key={label} className="p-4"
            style={{
              borderLeft: i % 2 ? '1px solid var(--border)' : 'none',
              borderTop: i >= 2 ? '1px solid var(--border)' : 'none',
            }}>
            <p className="label-caps mb-1">{label}</p>
            <p className="text-lg font-mono font-semibold">{value}</p>
          </div>
        ))}
      </section>

      <section className="mb-6" aria-labelledby="indicators-heading">
        <h2 id="indicators-heading" className="label-caps mb-3">Indicators</h2>
        <IndicatorPanel name="RSI (14)" candles={candles} ticker={ticker} company={quote.company} />
        <IndicatorPanel name="MACD" candles={candles} ticker={ticker} company={quote.company} />
      </section>

      <NewsBar news={news} failed={newsFailed} />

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
