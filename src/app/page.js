import Link from 'next/link'

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-6 text-center px-6">
      <div>
        <h1 className="text-5xl font-bold mb-3" style={{ color: 'var(--accent)' }}>
          Meridian
        </h1>
        <p className="text-lg mb-1">A calmer way to understand the market.</p>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Search a ticker above or pick one from your watchlist to get started.
        </p>
      </div>

      <div className="flex gap-3 flex-wrap justify-center">
        {['AAPL', 'TSLA', 'NVDA', 'MSFT'].map(ticker => (
          <Link key={ticker} href={`/stock/${ticker}`}
            className="hover-lift px-4 py-2 rounded-lg text-sm font-mono font-semibold"
            style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}>
            {ticker}
          </Link>
        ))}
      </div>

      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
        15-minute delayed data · Powered by Polygon.io
      </p>
    </div>
  )
}