'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useAuth } from '@clerk/nextjs'
import { useValueFlash } from '@/lib/useValueFlash'

const RECOMMENDED_TICKERS = ['AAPL', 'TSLA', 'NVDA', 'MSFT', 'GOOGL', 'AMZN', 'META', 'AMD']
const WATCHLIST_POLL_MS = 10000
const RECOMMENDED_POLL_MS = 10000

export default function Sidebar() {
  const router = useRouter()
  const pathname = usePathname()
  const { isLoaded, userId } = useAuth()
  const [watchlist, setWatchlist] = useState([])
  const [recommended, setRecommended] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchWatchlist = useCallback(async () => {
    if (!userId) {
      setWatchlist([])
      setLoading(false)
      return
    }
    try {
      const res = await fetch('/api/watchlist')
      if (!res.ok) {
        setLoading(false)
        return
      }
      const data = await res.json()
      setWatchlist(data.watchlist || [])
    } catch (err) {
      console.error('Watchlist fetch error:', err)
    } finally {
      setLoading(false)
    }
  }, [userId])

  const fetchRecommendedPrices = useCallback(async () => {
    try {
      const results = await Promise.all(
        RECOMMENDED_TICKERS.map(async (ticker) => {
          try {
            const res = await fetch(`/api/stock/quote?ticker=${ticker}`)
            if (!res.ok) return { ticker, price: null, change: null }
            const data = await res.json()
            const change = data.price && data.open
              ? parseFloat((((data.price - data.open) / data.open) * 100).toFixed(2))
              : null
            return { ticker, price: data.price ?? null, change }
          } catch {
            return { ticker, price: null, change: null }
          }
        })
      )
      setRecommended(results)
    } catch (err) {
      console.error('Recommended fetch error:', err)
    }
  }, [])

  // Watchlist polling with tab visibility
  useEffect(() => {
    if (!isLoaded) return
    fetchWatchlist()
    if (!userId) return

    let intervalId = null

    function startPolling() {
      if (intervalId) return
      intervalId = setInterval(fetchWatchlist, WATCHLIST_POLL_MS)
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
        fetchWatchlist()
        startPolling()
      }
    }

    if (!document.hidden) startPolling()
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      stopPolling()
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [isLoaded, userId, fetchWatchlist])

  // Recommended polling with tab visibility
  useEffect(() => {
    fetchRecommendedPrices()

    let intervalId = null

    function startPolling() {
      if (intervalId) return
      intervalId = setInterval(fetchRecommendedPrices, RECOMMENDED_POLL_MS)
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
        fetchRecommendedPrices()
        startPolling()
      }
    }

    if (!document.hidden) startPolling()
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      stopPolling()
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [fetchRecommendedPrices])

  useEffect(() => {
    function handleWatchlistChanged() {
      fetchWatchlist()
    }
    window.addEventListener('watchlist:changed', handleWatchlistChanged)
    return () => window.removeEventListener('watchlist:changed', handleWatchlistChanged)
  }, [fetchWatchlist])

  async function handleRemove(ticker, e) {
    e.stopPropagation()
    if (!userId) return
    setWatchlist(prev => prev.filter(s => s.ticker !== ticker))
    try {
      const res = await fetch(`/api/watchlist/${ticker}`, { method: 'DELETE' })
      if (!res.ok) {
        fetchWatchlist()
        return
      }
      window.dispatchEvent(new Event('watchlist:changed'))
    } catch (err) {
      fetchWatchlist()
    }
  }

  async function handleAdd(ticker, e) {
    e.stopPropagation()
    if (!userId) return
    const placeholder = recommended.find(s => s.ticker === ticker) || { ticker, price: null, change: null }
    setWatchlist(prev => [...prev, placeholder])
    try {
      const res = await fetch('/api/watchlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticker }),
      })
      if (!res.ok) {
        fetchWatchlist()
        return
      }
      window.dispatchEvent(new Event('watchlist:changed'))
    } catch (err) {
      fetchWatchlist()
    }
  }

  const watchlistTickers = new Set(watchlist.map(s => s.ticker))
  const visibleRecommended = recommended.filter(s => !watchlistTickers.has(s.ticker))

  function StockRow({ stock, action }) {
    const isActive = pathname === `/stock/${stock.ticker}`
    const isAdd = action === 'add'
    const flash = useValueFlash(stock.price)

    return (
      <div
        onClick={() => router.push(`/stock/${stock.ticker}`)}
        className="hover-lift flex items-center gap-2 px-3 py-2 rounded-lg text-sm w-full cursor-pointer group"
        style={{
          background: isActive ? 'var(--background)' : 'transparent',
          borderLeft: isActive ? '2px solid var(--accent)' : '2px solid transparent',
        }}
      >
        <span className="font-mono font-semibold">{stock.ticker}</span>

        {userId && (
          <button
            onClick={(e) => isAdd ? handleAdd(stock.ticker, e) : handleRemove(stock.ticker, e)}
            title={isAdd ? 'Add to watchlist' : 'Remove from watchlist'}
            className="w-5 h-5 rounded flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
            style={{
              background: 'var(--surface)',
              color: isAdd ? 'var(--accent)' : 'var(--text-muted)',
              border: '1px solid var(--border)',
            }}>
            {isAdd ? '+' : '×'}
          </button>
        )}

        <div className="text-right ml-auto">
          <p className="font-mono text-xs"
            style={{
              color: flash || 'var(--text-primary)',
              transition: 'color 200ms ease-out',
            }}>
            {stock.price != null ? `$${stock.price.toFixed(2)}` : 'N/A'}
          </p>
          <p className="text-xs" style={{
            color: stock.change == null ? 'var(--text-muted)' : stock.change >= 0 ? 'var(--gain)' : 'var(--loss)'
          }}>
            {stock.change != null ? `${stock.change >= 0 ? '+' : ''}${stock.change}%` : 'N/A'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <aside className="fixed left-0 top-14 bottom-0 w-56 overflow-y-auto p-4"
      style={{ background: 'var(--surface)', borderRight: '1px solid var(--border)' }}>

      <p className="text-xs font-semibold uppercase tracking-widest mb-3"
        style={{ color: 'var(--text-muted)' }}>
        Watchlist
      </p>

      {loading && userId && (
        <div className="flex flex-col gap-2">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="rounded-lg h-12 animate-pulse"
              style={{ background: 'var(--border)' }} />
          ))}
        </div>
      )}

      {!loading && !userId && (
        <p className="text-xs leading-relaxed mb-4" style={{ color: 'var(--text-muted)' }}>
          Sign in to build your watchlist.
        </p>
      )}

      {!loading && userId && watchlist.length === 0 && (
        <p className="text-xs leading-relaxed mb-4" style={{ color: 'var(--text-muted)' }}>
          Your watchlist is empty. Add tickers from any stock page or below.
        </p>
      )}

      <div className="flex flex-col gap-1">
        {watchlist.map((stock) => (
          <StockRow key={stock.ticker} stock={stock} action="remove" />
        ))}
      </div>

      {visibleRecommended.length > 0 && (
        <>
          <p className="text-xs font-semibold uppercase tracking-widest mt-6 mb-3"
            style={{ color: 'var(--text-muted)' }}>
            Recommended
          </p>
          <div className="flex flex-col gap-1">
            {visibleRecommended.map((stock) => (
              <StockRow key={stock.ticker} stock={stock} action="add" />
            ))}
          </div>
        </>
      )}
    </aside>
  )
}