'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@clerk/nextjs'
import Link from 'next/link'
import DebriefModal from '@/app/components/portfolio/DebriefModal'

const POLL_INTERVAL_MS = 4000
const TX_PAGE_SIZE = 50
const SUGGESTED_TICKERS = ['AAPL', 'TSLA', 'NVDA']

function formatCurrency(n) {
  if (!Number.isFinite(n)) return '—'
  return n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatShares(n) {
  if (!Number.isFinite(n)) return '—'
  return parseFloat(n.toFixed(4)).toString()
}

function formatPercent(n) {
  if (!Number.isFinite(n)) return '—'
  const sign = n >= 0 ? '+' : ''
  return `${sign}${n.toFixed(2)}%`
}

function formatDateTime(iso) {
  if (!iso) return '—'
  try {
    const d = new Date(iso)
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  } catch {
    return '—'
  }
}

export default function PortfolioPage() {
  const router = useRouter()
  const { isLoaded, userId } = useAuth()
  const [positions, setPositions] = useState([])
  const [prices, setPrices] = useState({}) // { TICKER: { price, change_percent } }
  const [cashBalance, setCashBalance] = useState(0)
  const [startingCash, setStartingCash] = useState(0)
  const [transactions, setTransactions] = useState([])
  const [txTotalCount, setTxTotalCount] = useState(0)
  const [txOffset, setTxOffset] = useState(0)
  const [txLoadingMore, setTxLoadingMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
const [debriefId, setDebriefId] = useState(null)

  // Fetch positions + cash
  const fetchPositions = useCallback(async () => {
    if (!userId) return
    try {
      const res = await fetch('/api/paper/positions')
      if (!res.ok) throw new Error('Failed to load positions')
      const data = await res.json()
      setPositions(data.positions || [])
      setCashBalance(data.cash_balance)
      setStartingCash(data.starting_cash)
      setError(null)
    } catch (err) {
      setError(err.message || 'Something went wrong')
    }
  }, [userId])

  // Fetch current prices for all position tickers (batch)
  const fetchPrices = useCallback(async (tickers) => {
    if (!tickers || tickers.length === 0) {
      setPrices({})
      return
    }
    try {
      const res = await fetch(`/api/stock/quote-batch?symbols=${tickers.join(',')}`)
      if (!res.ok) return
      const data = await res.json()
      setPrices(data.quotes || {})
    } catch (err) {
      // Silent — next poll will retry
    }
  }, [])

  // Fetch first page of transactions
  const fetchTransactions = useCallback(async (offset = 0, append = false) => {
    if (!userId) return
    try {
      const res = await fetch(`/api/paper/transactions?limit=${TX_PAGE_SIZE}&offset=${offset}`)
      if (!res.ok) throw new Error('Failed to load transactions')
      const data = await res.json()
      if (append) {
        setTransactions(prev => [...prev, ...(data.transactions || [])])
      } else {
        setTransactions(data.transactions || [])
      }
      setTxTotalCount(data.total_count || 0)
      setTxOffset(offset + (data.transactions?.length || 0))
    } catch (err) {
      setError(err.message || 'Something went wrong')
    }
  }, [userId])

  // Initial load
  useEffect(() => {
    if (!isLoaded) return
    if (!userId) {
      setLoading(false)
      return
    }
    let cancelled = false

    async function load() {
      setLoading(true)
      await Promise.all([
        fetchPositions(),
        fetchTransactions(0, false),
      ])
      if (!cancelled) setLoading(false)
    }
    load()
    return () => { cancelled = true }
  }, [isLoaded, userId, fetchPositions, fetchTransactions])

  // When positions change, fetch their prices
  useEffect(() => {
    const tickers = positions.map(p => p.ticker)
    fetchPrices(tickers)
  }, [positions, fetchPrices])

  // Polling for prices (every 4s) with tab visibility pausing
  useEffect(() => {
    if (positions.length === 0) return
    const tickers = positions.map(p => p.ticker)

    let intervalId = null
    function tick() { fetchPrices(tickers) }

    function startPolling() {
      if (intervalId) return
      intervalId = setInterval(tick, POLL_INTERVAL_MS)
    }
    function stopPolling() {
      if (intervalId) { clearInterval(intervalId); intervalId = null }
    }
    function handleVisibility() {
      if (document.hidden) stopPolling()
      else { tick(); startPolling() }
    }

    if (!document.hidden) startPolling()
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      stopPolling()
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [positions, fetchPrices])

  // Listen for paper:changed events (e.g. after a trade)
  useEffect(() => {
    function handleChanged() {
      fetchPositions()
      fetchTransactions(0, false)
    }
    window.addEventListener('paper:changed', handleChanged)
    return () => window.removeEventListener('paper:changed', handleChanged)
  }, [fetchPositions, fetchTransactions])

  // Compute portfolio metrics
  const { investedValue, totalValue, totalReturn, totalReturnPct } = useMemo(() => {
    let invested = 0
    for (const p of positions) {
      const cur = prices[p.ticker]?.price
      if (Number.isFinite(cur)) {
        invested += cur * p.shares
      } else {
        // Fallback to cost basis if no current price
        invested += p.cost_basis
      }
    }
    const total = cashBalance + invested
    const ret = total - startingCash
    const retPct = startingCash > 0 ? (ret / startingCash) * 100 : 0
    return {
      investedValue: invested,
      totalValue: total,
      totalReturn: ret,
      totalReturnPct: retPct,
    }
  }, [positions, prices, cashBalance, startingCash])

  async function handleLoadMore() {
    setTxLoadingMore(true)
    await fetchTransactions(txOffset, true)
    setTxLoadingMore(false)
  }

  function handleDebriefClick(transactionId) {
  setDebriefId(transactionId)
}

  function handleTradeClick(ticker, e) {
    e.stopPropagation()
    // Navigate to stock page, modal will open via query param... actually no,
    // simpler: just navigate to the stock page and the user clicks Buy/Sell there
    router.push(`/stock/${ticker}`)
  }

  // Signed-out state
  if (isLoaded && !userId) {
    return (
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold mb-1">Portfolio</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Track your paper trading positions and history.
          </p>
        </div>
        <div className="rounded-xl p-5"
          style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
          <p className="font-semibold mb-1">Sign in required</p>
          <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
            Sign in to view your portfolio and trade.
          </p>
          <Link href="/sign-in"
            className="inline-block px-4 py-2 rounded-lg text-sm font-semibold"
            style={{ background: 'var(--accent)', color: 'white' }}>
            Sign in
          </Link>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold mb-1">Portfolio</h1>
        </div>
        <div className="rounded-xl p-5 mb-6"
          style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-1">Portfolio</h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Track your paper trading positions and history.
        </p>
      </div>

      {/* SUMMARY */}
      <div className="rounded-xl p-6 mb-6"
        style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
        <p className="text-xs uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
          Total value
        </p>
        <p className="text-4xl font-mono font-bold mb-3">{formatCurrency(totalValue)}</p>
        <div className="flex items-center gap-2 mb-5">
          <span className="text-lg font-mono font-semibold"
            style={{ color: totalReturn >= 0 ? 'var(--accent)' : '#dc2626' }}>
            {totalReturn >= 0 ? '+' : ''}{formatCurrency(totalReturn)}
          </span>
          <span className="text-sm font-mono"
            style={{ color: totalReturn >= 0 ? 'var(--accent)' : '#dc2626' }}>
            ({formatPercent(totalReturnPct)})
          </span>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            since start
          </span>
        </div>
        <div className="grid grid-cols-3 gap-4 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
          <div>
            <p className="text-xs uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>Cash</p>
            <p className="text-base font-mono font-semibold">{formatCurrency(cashBalance)}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>Invested</p>
            <p className="text-base font-mono font-semibold">{formatCurrency(investedValue)}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>Starting cash</p>
            <p className="text-base font-mono font-semibold">{formatCurrency(startingCash)}</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg p-3 mb-4 flex items-start justify-between gap-3"
          style={{ background: 'rgba(220, 38, 38, 0.1)', border: '1px solid #dc2626' }}>
          <p className="text-sm" style={{ color: '#dc2626' }}>{error}</p>
          <button onClick={() => setError(null)}
            className="text-sm font-semibold" style={{ color: '#dc2626' }}>
            Dismiss
          </button>
        </div>
      )}

      {/* OPEN POSITIONS */}
      <h2 className="text-xs font-semibold uppercase tracking-wider mb-3"
        style={{ color: 'var(--text-muted)' }}>
        Open positions
      </h2>
      <div className="rounded-xl mb-8 overflow-hidden"
        style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
        {positions.length === 0 ? (
          <div className="p-6 text-center">
            <p className="text-sm mb-3" style={{ color: 'var(--text-muted)' }}>
              You haven't bought any stocks yet.
            </p>
            <div className="flex items-center justify-center gap-2 flex-wrap">
              {SUGGESTED_TICKERS.map(t => (
                <Link key={t} href={`/stock/${t}`}
                  className="px-3 py-1.5 rounded-lg text-sm font-mono font-semibold transition-opacity hover:opacity-80"
                  style={{
                    background: 'var(--bg)',
                    border: '1px solid var(--accent)',
                    color: 'var(--accent)',
                  }}>
                  {t}
                </Link>
              ))}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th className="text-left p-3 text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}>Ticker</th>
                  <th className="text-right p-3 text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}>Shares</th>
                  <th className="text-right p-3 text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}>Avg buy</th>
                  <th className="text-right p-3 text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}>Current</th>
                  <th className="text-right p-3 text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}>Market value</th>
                  <th className="text-right p-3 text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}>Unrealized P/L</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody>
                {positions.map((p) => {
                  const cur = prices[p.ticker]?.price
                  const hasCurrent = Number.isFinite(cur)
                  const marketValue = hasCurrent ? cur * p.shares : null
                  const unrealizedPl = hasCurrent ? (cur - p.avg_buy_price) * p.shares : null
                  const unrealizedPlPct = hasCurrent
                    ? ((cur - p.avg_buy_price) / p.avg_buy_price) * 100
                    : null
                  const plColor = unrealizedPl == null
                    ? 'var(--text)'
                    : unrealizedPl >= 0 ? 'var(--accent)' : '#dc2626'

                  return (
                    <tr key={p.ticker}
                      onClick={() => router.push(`/stock/${p.ticker}`)}
                      className="hover-lift cursor-pointer"
                      style={{ borderBottom: '1px solid var(--border)' }}>
                      <td className="p-3 font-mono font-semibold">{p.ticker}</td>
                      <td className="p-3 font-mono text-right">{formatShares(p.shares)}</td>
                      <td className="p-3 font-mono text-right">{formatCurrency(p.avg_buy_price)}</td>
                      <td className="p-3 font-mono text-right">
                        {hasCurrent ? formatCurrency(cur) : '—'}
                      </td>
                      <td className="p-3 font-mono text-right">
                        {hasCurrent ? formatCurrency(marketValue) : '—'}
                      </td>
                      <td className="p-3 font-mono text-right" style={{ color: plColor }}>
                        {unrealizedPl == null ? (
                          '—'
                        ) : (
                          <>
                            <div>{unrealizedPl >= 0 ? '+' : ''}{formatCurrency(unrealizedPl)}</div>
                            <div className="text-xs">{formatPercent(unrealizedPlPct)}</div>
                          </>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        <button onClick={(e) => handleTradeClick(p.ticker, e)}
                          className="px-3 py-1 rounded-md text-xs font-semibold transition-opacity hover:opacity-80"
                          style={{
                            background: 'var(--accent)',
                            color: 'white',
                          }}>
                          Trade
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* TRANSACTION HISTORY */}
      <h2 className="text-xs font-semibold uppercase tracking-wider mb-3"
        style={{ color: 'var(--text-muted)' }}>
        Transaction history
      </h2>
      <div className="rounded-xl mb-8 overflow-hidden"
        style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
        {transactions.length === 0 ? (
          <div className="p-6 text-center">
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              No trades yet.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    <th className="text-left p-3 text-xs font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)' }}>Date</th>
                    <th className="text-left p-3 text-xs font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)' }}>Ticker</th>
                    <th className="text-left p-3 text-xs font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)' }}>Action</th>
                    <th className="text-right p-3 text-xs font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)' }}>Shares</th>
                    <th className="text-right p-3 text-xs font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)' }}>Price</th>
                    <th className="text-right p-3 text-xs font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)' }}>Total</th>
                    <th className="text-right p-3 text-xs font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)' }}>Realized P/L</th>
                    <th className="p-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((t) => {
                    const isBuy = t.action === 'buy'
                    const actionColor = isBuy ? 'var(--accent)' : '#dc2626'
                    const plColor = t.realized_pl == null
                      ? 'var(--text)'
                      : t.realized_pl >= 0 ? 'var(--accent)' : '#dc2626'
                    return (
                      <tr key={t.id} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td className="p-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                          {formatDateTime(t.executed_at)}
                        </td>
                        <td className="p-3 font-mono font-semibold">{t.ticker}</td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded text-xs font-semibold uppercase"
                            style={{
                              background: 'transparent',
                              color: actionColor,
                              border: `1px solid ${actionColor}`,
                            }}>
                            {t.action}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-right">{formatShares(t.shares)}</td>
                        <td className="p-3 font-mono text-right">{formatCurrency(t.price)}</td>
                        <td className="p-3 font-mono text-right">{formatCurrency(t.total)}</td>
                        <td className="p-3 font-mono text-right" style={{ color: plColor }}>
                          {t.realized_pl == null
                            ? '—'
                            : `${t.realized_pl >= 0 ? '+' : ''}${formatCurrency(t.realized_pl)}`}
                        </td>
                        <td className="p-3 text-right">
                          {!isBuy && (
                            <button onClick={() => handleDebriefClick(t.id)}
  className="px-3 py-1 rounded-md text-xs font-semibold transition-opacity hover:opacity-80"
  style={{
    background: 'transparent',
    color: 'var(--accent)',
    border: '1px solid var(--accent)',
  }}>
  Debrief
</button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {txOffset < txTotalCount && (
              <div className="p-3 text-center" style={{ borderTop: '1px solid var(--border)' }}>
                <button onClick={handleLoadMore} disabled={txLoadingMore}
                  className="px-4 py-2 rounded-lg text-sm font-semibold transition-opacity"
                  style={{
                    background: 'transparent',
                    color: 'var(--accent)',
                    border: '1px solid var(--accent)',
                    opacity: txLoadingMore ? 0.4 : 1,
                    cursor: txLoadingMore ? 'not-allowed' : 'pointer',
                  }}>
                  {txLoadingMore ? 'Loading...' : `Load more (${txTotalCount - txOffset} remaining)`}
                </button>
              </div>
            )}
          </>
        )}
      </div>
      <DebriefModal
  open={debriefId !== null}
  onClose={() => setDebriefId(null)}
  transactionId={debriefId}
/>
    </div>
  )
}