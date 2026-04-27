'use client'

import { useState } from 'react'

export default function Home() {
  const [ticker, setTicker] = useState('')
  const [quote, setQuote] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function handleSearch(e) {
    e.preventDefault()
    if (!ticker) return
    setLoading(true)
    setError(null)
    setQuote(null)

    try {
      const res = await fetch(`/api/stock/quote?ticker=${ticker}`)
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setQuote(data)
    } catch (err) {
      setError('Could not fetch stock data. Try another ticker.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 p-8">
      <div className="text-center">
        <h1 className="text-4xl font-bold" style={{ color: 'var(--accent)' }}>
          Meridian
        </h1>
        <p className="mt-2" style={{ color: 'var(--text-muted)' }}>
          Search a stock to get started
        </p>
      </div>

      <form onSubmit={handleSearch} className="flex gap-2">
        <input
          type="text"
          value={ticker}
          onChange={(e) => setTicker(e.target.value.toUpperCase())}
          placeholder="AAPL"
          className="px-4 py-2 rounded-lg text-sm font-mono uppercase"
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            color: 'var(--text-primary)',
            outline: 'none',
            width: '120px'
          }}
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-lg text-sm font-semibold"
          style={{ background: 'var(--accent)', color: '#0e0e0e' }}
        >
          {loading ? 'Loading...' : 'Search'}
        </button>
      </form>

      {error && (
        <p style={{ color: 'var(--loss)' }}>{error}</p>
      )}

      {quote && (
        <div className="rounded-xl p-6 w-full max-w-sm"
          style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
          <p className="text-sm mb-1" style={{ color: 'var(--text-muted)' }}>{quote.ticker}</p>
          <p className="text-2xl font-bold mb-4">{quote.company}</p>
          <p className="text-4xl font-mono font-bold mb-6" style={{ color: 'var(--accent)' }}>
            ${quote.price.toFixed(2)}
          </p>
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <p style={{ color: 'var(--text-muted)' }}>Open</p>
              <p className="font-mono">${quote.open.toFixed(2)}</p>
            </div>
            <div>
              <p style={{ color: 'var(--text-muted)' }}>High</p>
              <p className="font-mono">${quote.high.toFixed(2)}</p>
            </div>
            <div>
              <p style={{ color: 'var(--text-muted)' }}>Low</p>
              <p className="font-mono">${quote.low.toFixed(2)}</p>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}