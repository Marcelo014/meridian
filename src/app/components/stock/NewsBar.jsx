'use client'

import { useState } from 'react'

const PLACEHOLDER_NEWS = [
  { id: 1, headline: 'Apple reports record Q1 earnings, beats analyst expectations', source: 'Reuters', time: '2h ago' },
  { id: 2, headline: 'iPhone 17 production ramps up ahead of fall launch', source: 'Bloomberg', time: '4h ago' },
  { id: 3, headline: 'Apple expands AI features to more markets globally', source: 'CNBC', time: '6h ago' },
  { id: 4, headline: 'Analyst raises AAPL price target to $220', source: 'Morgan Stanley', time: '8h ago' },
]

export default function NewsBar() {
  const [open, setOpen] = useState(false)

  return (
    <div className="rounded-xl mb-6"
      style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
      
      {/* Toggle */}
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold"
        style={{ color: 'var(--text-muted)' }}>
        <span>Latest News</span>
        <span>{open ? '▲' : '▼'}</span>
      </button>

      {/* News items */}
      {open && (
        <div className="px-4 pb-4 flex flex-col gap-3">
          {PLACEHOLDER_NEWS.map(item => (
            <div key={item.id} className="flex flex-col gap-1"
              style={{ borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
              <p className="text-sm">{item.headline}</p>
              <div className="flex gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                <span>{item.source}</span>
                <span>·</span>
                <span>{item.time}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}