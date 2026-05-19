import Link from 'next/link'
import DataStatus from '@/app/components/DataStatus'

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-8 text-center px-6">
      <div>
        <h1 className="text-6xl font-bold mb-4" style={{ color: 'var(--accent)' }}>
          Meridian
        </h1>
        <p className="text-xl mb-2">A calmer way to understand the market.</p>
        <p className="text-sm max-w-md mx-auto leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          Real stock data, plain English explanations, and an AI tutor that helps you understand what you're looking at, not just what to do about it.
        </p>
      </div>

      <div>
        <p className="text-xs mb-3 uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
          Quick picks
        </p>
        <div className="flex gap-3 flex-wrap justify-center">
          {['AAPL', 'TSLA', 'NVDA', 'MSFT', 'AMZN', 'GOOGL'].map(ticker => (
            <Link key={ticker} href={`/stock/${ticker}`}
              className="hover-lift px-4 py-2 rounded-lg text-sm font-mono font-semibold"
              style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}>
              {ticker}
            </Link>
          ))}
        </div>
      </div>

      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
        <DataStatus /> · © 2026 Meridian
      </p>
    </div>
  )
}