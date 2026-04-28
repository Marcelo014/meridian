'use client'

import RSIChart from './RSIChart'
import MACDChart from './MACDChart'

export default function IndicatorPanel({ name, description, candles }) {
  const hasData = candles && candles.length > 0

  return (
    <div className="rounded-xl p-4 mb-4"
      style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-semibold">{name}</p>
      </div>

      {/* Chart area */}
      <div className="rounded-lg mb-3 overflow-hidden"
        style={{ background: 'var(--background)', border: '1px solid var(--border)' }}>
        {!hasData ? (
          <div className="flex items-center justify-center h-24">
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Loading chart...</p>
          </div>
        ) : name.startsWith('RSI') ? (
          <RSIChart candles={candles} />
        ) : (
          <MACDChart candles={candles} />
        )}
      </div>

      {/* AI explanation area */}
      <div className="rounded-lg p-3"
        style={{ background: 'var(--background)', border: '1px solid var(--border)' }}>
        <p className="text-xs mb-1 font-semibold" style={{ color: 'var(--accent)' }}>
          AI Explanation
        </p>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          {description}
        </p>
      </div>
    </div>
  )
}