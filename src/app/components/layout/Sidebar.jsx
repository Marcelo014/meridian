'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useAuth } from '@clerk/nextjs'

export default function Sidebar() {
  const router = useRouter()
  const pathname = usePathname()
  const { isLoaded, userId } = useAuth()
  const [watchlist, setWatchlist] = useState([])
  const [loading, setLoading] = useState(true)

  async function fetchWatchlist() {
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
  }

  useEffect(() => {
    if (!isLoaded) return
    fetchWatchlist()
    if (!userId) return
    const interval = setInterval(fetchWatchlist, 30000)
    return () => clearInterval(interval)
  }, [isLoaded, userId])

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
        <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          Sign in to build your watchlist.
        </p>
      )}

      {!loading && userId && watchlist.length === 0 && (
        <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          Your watchlist is empty. Add tickers from any stock page.
        </p>
      )}

      <div className="flex flex-col gap-1">
        {watchlist.map((stock) => {
          const isActive = pathname === `/stock/${stock.ticker}`
          return (
            <button
              key={stock.ticker}
              onClick={() => router.push(`/stock/${stock.ticker}`)}
              className="hover-lift flex items-center justify-between px-3 py-2 rounded-lg text-sm w-full text-left"
              style={{
                background: isActive ? 'var(--background)' : 'transparent',
                borderLeft: isActive ? '2px solid var(--accent)' : '2px solid transparent',
              }}
            >
              <span className="font-mono font-semibold">{stock.ticker}</span>
              <div className="text-right">
                <p className="font-mono text-xs">
                  {stock.price != null ? `$${stock.price.toFixed(2)}` : 'N/A'}
                </p>
                <p className="text-xs" style={{
                  color: stock.change == null ? 'var(--text-muted)' : stock.change >= 0 ? 'var(--gain)' : 'var(--loss)'
                }}>
                  {stock.change != null ? `${stock.change >= 0 ? '+' : ''}${stock.change}%` : 'N/A'}
                </p>
              </div>
            </button>
          )
        })}
      </div>
    </aside>
  )
}