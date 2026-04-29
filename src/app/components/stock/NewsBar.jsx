'use client'

import { useState } from 'react'

export default function NewsBar({ news = [] }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="rounded-xl mb-6"
      style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>

      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold"
        style={{ color: 'var(--text-muted)' }}>
        <div className="flex items-center gap-2">
          <span>Latest News</span>
          <span className="text-xs px-2 py-0.5 rounded-full"
            style={{ background: 'var(--background)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
            {news.length}
          </span>
        </div>
        <span>{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="px-4 pb-4 flex flex-col gap-3">
          {news.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 gap-2">
              <p className="text-2xl">📭</p>
              <p className="text-sm font-semibold">No recent news</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Nothing published recently for this ticker.
              </p>
            </div>
          ) : (
            news.map(item => (
              <a key={item.id} href={item.url} target="_blank" rel="noopener noreferrer"
                className="flex flex-col gap-1"
                style={{ borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
                <p className="text-sm hover:underline">{item.headline}</p>
                <div className="flex gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                  <span>{item.source}</span>
                  <span>·</span>
                  <span>{item.time}</span>
                </div>
              </a>
            ))
          )}
        </div>
      )}
    </div>
  )
}