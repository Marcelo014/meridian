'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@clerk/nextjs'
import Link from 'next/link'
import DebriefModal from '@/app/components/portfolio/DebriefModal'
import AnimatedNumber from '@/app/components/ui/AnimatedNumber'
import {
  formatCurrency,
  formatSignedCurrency,
  formatShares,
  formatPercent,
  directionColor,
} from '@/lib/format'

const POLL_INTERVAL_MS = 4000
const TX_PAGE_SIZE = 50
const SUGGESTED_TICKERS = ['AAPL', 'TSLA', 'NVDA']
const ALLOCATION_COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)']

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

function Th({ children, align = 'right' }) {
  return (
    <th scope="col" className={`label-caps px-3 py-2 font-semibold ${align === 'left' ? 'text-left' : 'text-right'}`}>
      {children}
    </th>
  )
}

function PageHeader({ subtitle = true }) {
  return (
    <div className="mb-6">
      <h1 className="font-serif text-4xl mb-1">Portfolio</h1>
      {subtitle && (
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          Your paper trading positions and history.
        </p>
      )}
    </div>
  )
}

/** Thin bar of each holding's share of total value, plus cash, with a text legend. */
function AllocationBar({ segments, total }) {
  if (!(total > 0)) return null
  return (
    <figure className="mt-5">
      <div
        className="flex h-2 w-full overflow-hidden rounded-full"
        role="img"
        aria-label={`Allocation: ${segments.map(s => `${s.label} ${((s.value / total) * 100).toFixed(1)}%`).join(', ')}`}
        style={{ background: 'var(--surface-2)' }}>
        {segments.map(s => (
          <span
            key={s.label}
            style={{
              width: `${(s.value / total) * 100}%`,
              background: s.color,
              boxShadow: 'inset -1px 0 0 var(--surface)',
            }}
          />
        ))}
      </div>
      <figcaption>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs" aria-hidden="true">
          {segments.map(s => (
            <li key={s.label} className="flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 rounded-full" style={{ background: s.color, border: '1px solid var(--border)' }} />
              <span className={s.isCash ? '' : 'font-mono'}>{s.label}</span>
              <span className="font-mono" style={{ color: 'var(--muted)' }}>
                {((s.value / total) * 100).toFixed(1)}%
              </span>
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  )
}

export default function PortfolioPage() {
  const router = useRouter()
  const { isLoaded, userId } = useAuth()
  const [positions, setPositions] = useState([])
  const [prices, setPrices] = useState({}) // { TICKER: { price, open, change_percent } }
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
    } catch {
      // Silent — next poll will retry
    }
  }, [])

  // Fetch a page of transactions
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

  // Polling for prices with tab visibility pausing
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

  // Portfolio metrics
  const { investedValue, totalValue, totalReturn, totalReturnPct, dayChange, dayChangePct, allocation } = useMemo(() => {
    let invested = 0
    let day = 0
    let dayBase = 0
    const holdings = []
    for (const p of positions) {
      const quote = prices[p.ticker]
      const cur = quote?.price
      // Fall back to cost basis if no current price
      const value = Number.isFinite(cur) ? cur * p.shares : p.cost_basis
      invested += value
      holdings.push({ label: p.ticker, value })
      if (Number.isFinite(cur) && Number.isFinite(quote?.open)) {
        day += (cur - quote.open) * p.shares
        dayBase += quote.open * p.shares
      }
    }
    const total = cashBalance + invested
    const ret = total - startingCash
    const retPct = startingCash > 0 ? (ret / startingCash) * 100 : 0

    holdings.sort((a, b) => b.value - a.value)
    const segments = holdings.map((h, i) => ({ ...h, color: ALLOCATION_COLORS[i % ALLOCATION_COLORS.length] }))
    if (cashBalance > 0) {
      segments.push({ label: 'Cash', value: cashBalance, color: 'var(--muted)', isCash: true })
    }

    return {
      investedValue: invested,
      totalValue: total,
      totalReturn: ret,
      totalReturnPct: retPct,
      dayChange: dayBase > 0 ? day : null,
      dayChangePct: dayBase > 0 ? (day / (total - day)) * 100 : null,
      allocation: segments,
    }
  }, [positions, prices, cashBalance, startingCash])

  async function handleLoadMore() {
    setTxLoadingMore(true)
    await fetchTransactions(txOffset, true)
    setTxLoadingMore(false)
  }

  // Signed-out state
  if (isLoaded && !userId) {
    return (
      <div className="max-w-5xl mx-auto">
        <PageHeader />
        <div className="rounded-xl p-5"
          style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
          <p className="font-semibold mb-1">Sign in required</p>
          <p className="text-sm mb-4" style={{ color: 'var(--muted)' }}>
            Sign in to view your portfolio and trade.
          </p>
          <Link href="/sign-in" className="btn-emerald inline-block px-4 py-2 rounded-lg text-sm">
            Sign in
          </Link>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto animate-pulse">
        <PageHeader subtitle={false} />
        <div className="h-40 rounded-xl mb-6" style={{ background: 'var(--surface-2)' }} />
        <div className="h-48 rounded-xl" style={{ background: 'var(--surface-2)' }} />
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto">
      <PageHeader />

      {/* SUMMARY */}
      <section aria-label="Summary" className="rounded-xl p-5 sm:p-6 mb-8"
        style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
        <p className="label-caps mb-1">Total value</p>
        <p className="font-serif text-5xl sm:text-6xl leading-none mb-3">
          <AnimatedNumber value={totalValue} mono={false} format={formatCurrency} color="var(--text)" />
        </p>
        <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
          <div className="flex items-baseline gap-2">
            <dt style={{ color: 'var(--muted)' }}>Today</dt>
            <dd className="font-mono" style={{ color: directionColor(dayChange) }}>
              {dayChange == null ? '—' : `${formatSignedCurrency(dayChange)} (${formatPercent(dayChangePct)})`}
            </dd>
          </div>
          <div className="flex items-baseline gap-2">
            <dt style={{ color: 'var(--muted)' }}>Since start</dt>
            <dd className="font-mono" style={{ color: directionColor(totalReturn) }}>
              {formatSignedCurrency(totalReturn)} ({formatPercent(totalReturnPct)})
            </dd>
          </div>
        </dl>

        <AllocationBar segments={allocation} total={totalValue} />

        <dl className="grid grid-cols-3 gap-4 pt-4 mt-5" style={{ borderTop: '1px solid var(--border)' }}>
          {[
            ['Cash', cashBalance],
            ['Invested', investedValue],
            ['Starting cash', startingCash],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="label-caps mb-1">{label}</dt>
              <dd className="text-sm sm:text-base font-mono font-semibold">{formatCurrency(value)}</dd>
            </div>
          ))}
        </dl>
      </section>

      {error && (
        <div role="alert" className="rounded-lg p-3 mb-4 flex items-start justify-between gap-3"
          style={{ background: 'color-mix(in srgb, var(--down) 10%, transparent)', border: '1px solid var(--down)' }}>
          <p className="text-sm" style={{ color: 'var(--down)' }}>{error}</p>
          <button type="button" onClick={() => setError(null)}
            className="text-sm font-semibold" style={{ color: 'var(--down)' }}>
            Dismiss
          </button>
        </div>
      )}

      {/* OPEN POSITIONS */}
      <section aria-labelledby="holdings-heading" className="mb-10">
        <h2 id="holdings-heading" className="font-serif text-2xl mb-2">Holdings</h2>
        <hr className="rule" />
        {positions.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm mb-3" style={{ color: 'var(--muted)' }}>
              You haven&apos;t bought any stocks yet.
            </p>
            <div className="flex items-center justify-center gap-2 flex-wrap">
              {SUGGESTED_TICKERS.map(t => (
                <Link key={t} href={`/stock/${t}`}
                  className="px-3 py-1.5 rounded-full text-sm font-mono font-semibold"
                  style={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    color: 'var(--emerald-text)',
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
                  <Th align="left">Ticker</Th>
                  <Th>Shares</Th>
                  <Th>Avg buy</Th>
                  <Th>Current</Th>
                  <Th>Market value</Th>
                  <Th>Unrealized P/L</Th>
                  <th scope="col" className="px-3 py-2"><span className="sr-only">Actions</span></th>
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

                  return (
                    <tr key={p.ticker}
                      // Mouse users can click anywhere on the row; keyboard
                      // users get the ticker link and the Trade link.
                      onClick={() => router.push(`/stock/${p.ticker}`)}
                      className="cursor-pointer hover:bg-[var(--surface)]"
                      style={{ borderBottom: '1px solid var(--border)' }}>
                      <th scope="row" className="px-3 py-3 text-left font-mono font-semibold">
                        <Link href={`/stock/${p.ticker}`} onClick={e => e.stopPropagation()} className="rounded-sm hover:underline underline-offset-4">
                          {p.ticker}
                        </Link>
                      </th>
                      <td className="px-3 py-3 font-mono text-right">{formatShares(p.shares)}</td>
                      <td className="px-3 py-3 font-mono text-right">{formatCurrency(p.avg_buy_price)}</td>
                      <td className="px-3 py-3 font-mono text-right">
                        {hasCurrent ? formatCurrency(cur) : '—'}
                      </td>
                      <td className="px-3 py-3 font-mono text-right">
                        {hasCurrent ? formatCurrency(marketValue) : '—'}
                      </td>
                      <td className="px-3 py-3 font-mono text-right" style={{ color: directionColor(unrealizedPl, 'var(--text)') }}>
                        {unrealizedPl == null ? (
                          '—'
                        ) : (
                          <>
                            <div>{formatSignedCurrency(unrealizedPl)}</div>
                            <div className="text-xs">{formatPercent(unrealizedPlPct)}</div>
                          </>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right">
                        <Link href={`/stock/${p.ticker}`} onClick={e => e.stopPropagation()}
                          aria-label={`Trade ${p.ticker}`}
                          className="btn-emerald inline-block px-3 py-1 rounded-md text-xs">
                          Trade
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* TRANSACTION HISTORY */}
      <section aria-labelledby="history-heading" className="mb-8">
        <h2 id="history-heading" className="font-serif text-2xl mb-2">Transaction history</h2>
        <hr className="rule" />
        {transactions.length === 0 ? (
          <p className="py-8 text-center text-sm" style={{ color: 'var(--muted)' }}>
            No trades yet.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    <Th align="left">Date</Th>
                    <Th align="left">Ticker</Th>
                    <Th align="left">Action</Th>
                    <Th>Shares</Th>
                    <Th>Price</Th>
                    <Th>Total</Th>
                    <Th>Realized P/L</Th>
                    <th scope="col" className="px-3 py-2"><span className="sr-only">Debrief</span></th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((t) => {
                    const isBuy = t.action === 'buy'
                    const actionColor = isBuy ? 'var(--up)' : 'var(--down)'
                    return (
                      <tr key={t.id} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td className="px-3 py-3 text-xs font-mono whitespace-nowrap" style={{ color: 'var(--muted)' }}>
                          {formatDateTime(t.executed_at)}
                        </td>
                        <td className="px-3 py-3 font-mono font-semibold">
                          <Link href={`/stock/${t.ticker}`} className="rounded-sm hover:underline underline-offset-4">{t.ticker}</Link>
                        </td>
                        <td className="px-3 py-3">
                          <span className="label-caps px-2 py-0.5 rounded"
                            style={{ color: actionColor, border: `1px solid ${actionColor}` }}>
                            {t.action}
                          </span>
                        </td>
                        <td className="px-3 py-3 font-mono text-right">{formatShares(t.shares)}</td>
                        <td className="px-3 py-3 font-mono text-right">{formatCurrency(t.price)}</td>
                        <td className="px-3 py-3 font-mono text-right">{formatCurrency(t.total)}</td>
                        <td className="px-3 py-3 font-mono text-right" style={{ color: directionColor(t.realized_pl, 'var(--text)') }}>
                          {t.realized_pl == null ? '—' : formatSignedCurrency(t.realized_pl)}
                        </td>
                        <td className="px-3 py-3 text-right">
                          {!isBuy && (
                            <button type="button" onClick={() => setDebriefId(t.id)}
                              aria-label={`Debrief this ${t.ticker} sale`}
                              className="px-3 py-1 rounded-md text-xs font-semibold"
                              style={{
                                background: 'transparent',
                                color: 'var(--emerald-text)',
                                border: '1px solid var(--emerald)',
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
              <div className="pt-4 text-center">
                <button type="button" onClick={handleLoadMore} disabled={txLoadingMore}
                  className="btn-ghost px-4 py-2 rounded-lg text-sm font-semibold"
                  style={{ opacity: txLoadingMore ? 0.4 : 1 }}>
                  {txLoadingMore ? 'Loading…' : `Load more (${txTotalCount - txOffset} remaining)`}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      <DebriefModal
        open={debriefId !== null}
        onClose={() => setDebriefId(null)}
        transactionId={debriefId}
      />
    </div>
  )
}
