'use client'

import { useState, useCallback, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { useAuth } from '@clerk/nextjs'
import Link from 'next/link'
import StockRow from './StockRow'
import AnimatedNumber from '@/app/components/ui/AnimatedNumber'
import { usePolling } from '@/lib/usePolling'
import { useMediaQuery } from '@/lib/useMediaQuery'
import { useFocusTrap } from '@/lib/useFocusTrap'
import { useWindowEvent } from '@/lib/useWindowEvent'
import { formatCurrency, formatSignedCurrency, formatPercent, directionColor } from '@/lib/format'

const RECOMMENDED_TICKERS = ['AAPL', 'TSLA', 'NVDA', 'MSFT', 'GOOGL', 'AMZN', 'META', 'AMD']
const WATCHLIST_POLL_MS = 10000
const RECOMMENDED_POLL_MS = 10000
const PORTFOLIO_POLL_MS = 4000

function SectionLabel({ children, className = '' }) {
  return <h2 className={`label-caps mb-2 ${className}`}>{children}</h2>
}

function PortfolioSummary({ userId, isActive, onNavigate }) {
  const [data, setData] = useState(null) // { cash, invested, total, ret, retPct, hasPositions }

  const fetchSummary = useCallback(async () => {
    try {
      const posRes = await fetch('/api/paper/positions')
      if (!posRes.ok) return
      const posData = await posRes.json()
      const positions = posData.positions || []
      const cash = posData.cash_balance
      const startingCash = posData.starting_cash

      let invested = 0
      if (positions.length > 0) {
        const tickers = positions.map(p => p.ticker).join(',')
        const priceRes = await fetch(`/api/stock/quote-batch?symbols=${tickers}`)
        const quotes = priceRes.ok ? (await priceRes.json()).quotes || {} : {}
        for (const p of positions) {
          const cur = quotes[p.ticker]?.price
          // Fall back to cost basis if no current price
          invested += Number.isFinite(cur) ? cur * p.shares : p.cost_basis
        }
      }

      const total = cash + invested
      const ret = total - startingCash
      const retPct = startingCash > 0 ? (ret / startingCash) * 100 : 0
      setData({ cash, invested, total, ret, retPct, hasPositions: positions.length > 0 })
    } catch {
      // Silent — next poll will retry
    }
  }, [])

  usePolling(fetchSummary, PORTFOLIO_POLL_MS, !!userId)

  // Refresh right after a trade
  useWindowEvent('paper:changed', fetchSummary)

  if (!userId) return null

  return (
    <section className="pt-5 mt-5" style={{ borderTop: '1px solid var(--border)' }}>
      <SectionLabel>Portfolio</SectionLabel>
      {!data ? (
        <div className="rounded-lg h-24 animate-pulse" style={{ background: 'var(--surface-2)' }} />
      ) : (
        <Link
          href="/portfolio"
          onClick={onNavigate}
          aria-current={isActive ? 'page' : undefined}
          className="block rounded-lg p-3"
          style={{
            background: isActive ? 'var(--surface-2)' : 'transparent',
            border: '1px solid var(--border)',
            boxShadow: isActive ? 'inset 2px 0 0 var(--emerald)' : 'none',
          }}>
          <span className="block text-xs mb-0.5" style={{ color: 'var(--muted)' }}>Total value</span>
          <span className="block text-base font-semibold">
            <AnimatedNumber value={data.total} format={formatCurrency} color="var(--text)" />
          </span>
          {data.hasPositions && (
            <span className="block font-mono text-xs mt-0.5" style={{ color: directionColor(data.ret) }}>
              {formatSignedCurrency(data.ret)} ({formatPercent(data.retPct)})
            </span>
          )}
          <span className="flex items-center justify-between mt-2 pt-2 text-xs" style={{ borderTop: '1px solid var(--border)' }}>
            <span style={{ color: 'var(--muted)' }}>Cash</span>
            <span className="font-mono">{formatCurrency(data.cash)}</span>
          </span>
          <span className="block text-xs mt-2" style={{ color: 'var(--emerald-text)' }}>
            View portfolio →
          </span>
        </Link>
      )}
    </section>
  )
}

export default function Sidebar({ drawerOpen, onCloseDrawer }) {
  const pathname = usePathname()
  const { userId } = useAuth()
  const [watchlist, setWatchlist] = useState([])
  const [watchlistLoaded, setWatchlistLoaded] = useState(false)
  const [recommended, setRecommended] = useState([])
  const isDesktop = useMediaQuery('(min-width: 768px)', true)
  const asideRef = useRef(null)

  const drawerActive = !isDesktop && drawerOpen
  useFocusTrap(asideRef, drawerActive, onCloseDrawer)

  const fetchWatchlist = useCallback(async () => {
    try {
      const res = await fetch('/api/watchlist')
      if (!res.ok) return
      const data = await res.json()
      setWatchlist(data.watchlist || [])
    } catch (err) {
      console.error('Watchlist fetch error:', err)
    } finally {
      setWatchlistLoaded(true)
    }
  }, [])

  // One batched request for all recommended tickers.
  const fetchRecommendedPrices = useCallback(async () => {
    try {
      const res = await fetch(`/api/stock/quote-batch?symbols=${RECOMMENDED_TICKERS.join(',')}`)
      if (!res.ok) return
      const quotes = (await res.json()).quotes || {}
      setRecommended(
        RECOMMENDED_TICKERS.map(ticker => ({
          ticker,
          price: quotes[ticker]?.price ?? null,
          change: quotes[ticker]?.change_percent ?? null,
        }))
      )
    } catch (err) {
      console.error('Recommended fetch error:', err)
    }
  }, [])

  usePolling(fetchWatchlist, WATCHLIST_POLL_MS, !!userId)
  usePolling(fetchRecommendedPrices, RECOMMENDED_POLL_MS)
  useWindowEvent('watchlist:changed', () => {
    if (userId) fetchWatchlist()
  })

  async function handleRemove(ticker) {
    if (!userId) return
    setWatchlist(prev => prev.filter(s => s.ticker !== ticker))
    try {
      const res = await fetch(`/api/watchlist/${ticker}`, { method: 'DELETE' })
      if (!res.ok) {
        fetchWatchlist()
        return
      }
      window.dispatchEvent(new Event('watchlist:changed'))
    } catch {
      fetchWatchlist()
    }
  }

  async function handleAdd(ticker) {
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
    } catch {
      fetchWatchlist()
    }
  }

  const visibleWatchlist = userId ? watchlist : []
  const watchlistTickers = new Set(visibleWatchlist.map(s => s.ticker))
  const visibleRecommended = recommended.filter(s => !watchlistTickers.has(s.ticker))
  const navigate = drawerActive ? onCloseDrawer : undefined

  const rowProps = {
    canEdit: !!userId,
    onAdd: handleAdd,
    onRemove: handleRemove,
    onNavigate: navigate,
  }

  return (
    <>
      {/* Mobile backdrop */}
      {drawerActive && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 md:hidden"
          style={{ top: 'var(--chrome-h)', background: 'var(--overlay)' }}
          onClick={onCloseDrawer}
        />
      )}

      <aside
        id="sidebar"
        ref={asideRef}
        aria-label="Watchlist and portfolio"
        inert={!isDesktop && !drawerOpen}
        className={`fixed left-0 bottom-0 z-40 w-64 md:w-56 overflow-y-auto px-4 py-5 transition-transform duration-200 md:translate-x-0 ${drawerOpen ? 'translate-x-0' : '-translate-x-full'}`}
        style={{
          top: 'var(--chrome-h)',
          background: 'var(--surface)',
          borderRight: '1px solid var(--border)',
          boxShadow: drawerActive ? '8px 0 24px var(--shadow)' : 'none',
        }}>

        {/* Secondary nav lives here on phones (the top bar hides it). */}
        <nav aria-label="Secondary" className="md:hidden mb-5 pb-4 flex flex-col gap-1" style={{ borderBottom: '1px solid var(--border)' }}>
          <SectionLabel>Menu</SectionLabel>
          <Link href="/ai-settings" onClick={navigate} className="py-1.5 text-sm rounded-md">AI settings</Link>
          <Link href="/settings" onClick={navigate} className="py-1.5 text-sm rounded-md">Settings</Link>
        </nav>

        <section>
          <SectionLabel>Watchlist</SectionLabel>

          {userId && !watchlistLoaded && (
            <div className="flex flex-col gap-2">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="rounded-md h-10 animate-pulse" style={{ background: 'var(--surface-2)' }} />
              ))}
            </div>
          )}

          {!userId && (
            <p className="text-xs leading-relaxed mb-2" style={{ color: 'var(--muted)' }}>
              Sign in to build your watchlist.
            </p>
          )}

          {userId && watchlistLoaded && visibleWatchlist.length === 0 && (
            <p className="text-xs leading-relaxed mb-2" style={{ color: 'var(--muted)' }}>
              Your watchlist is empty. Add tickers from any stock page or below.
            </p>
          )}

          <ul style={{ borderTop: visibleWatchlist.length ? '1px solid var(--border)' : 'none' }}>
            {visibleWatchlist.map(stock => (
              <StockRow
                key={stock.ticker}
                stock={stock}
                action="remove"
                isActive={pathname === `/stock/${stock.ticker}`}
                {...rowProps}
              />
            ))}
          </ul>
        </section>

        <PortfolioSummary userId={userId} isActive={pathname === '/portfolio'} onNavigate={navigate} />

        {visibleRecommended.length > 0 && (
          <section className="pt-5 mt-5" style={{ borderTop: '1px solid var(--border)' }}>
            <SectionLabel>Recommended</SectionLabel>
            <ul style={{ borderTop: '1px solid var(--border)' }}>
              {visibleRecommended.map(stock => (
                <StockRow
                  key={stock.ticker}
                  stock={stock}
                  action="add"
                  isActive={pathname === `/stock/${stock.ticker}`}
                  {...rowProps}
                />
              ))}
            </ul>
          </section>
        )}
      </aside>
    </>
  )
}
