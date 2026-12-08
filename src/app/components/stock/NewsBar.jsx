'use client'

import { useId, useState } from 'react'

export default function NewsBar({ news = [], failed = false }) {
  const [open, setOpen] = useState(false)
  const panelId = useId()

  return (
    <section className="rounded-xl mb-6" aria-label="Latest news"
      style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>

      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={panelId}
        className="w-full flex items-center justify-between px-4 py-3 rounded-xl">
        <span className="flex items-center gap-2">
          <span className="label-caps">Latest news</span>
          {!failed && (
            <span className="font-mono text-xs px-2 py-0.5 rounded-full"
              style={{ background: 'var(--bg)', color: 'var(--muted)', border: '1px solid var(--border)' }}>
              {news.length}
            </span>
          )}
        </span>
        <span aria-hidden="true" style={{ color: 'var(--muted)' }}>{open ? '▴' : '▾'}</span>
      </button>

      {open && (
        <div id={panelId} className="px-4 pb-4">
          {failed ? (
            <p className="text-sm py-4" style={{ color: 'var(--muted)' }}>
              News is unavailable right now. The rest of the page is up to date.
            </p>
          ) : news.length === 0 ? (
            <p className="text-sm py-4" style={{ color: 'var(--muted)' }}>
              Nothing published recently for this ticker.
            </p>
          ) : (
            <ul>
              {news.map(item => {
                const meta = (
                  <span className="flex gap-2 text-xs mt-1" style={{ color: 'var(--muted)' }}>
                    <span>{item.source}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.time}</span>
                  </span>
                )
                return (
                  <li key={item.id} className="py-3" style={{ borderTop: '1px solid var(--border)' }}>
                    {item.url ? (
                      <a href={item.url} target="_blank" rel="noopener noreferrer" className="block rounded-md">
                        <span className="block text-sm hover:underline underline-offset-4">{item.headline}</span>
                        {meta}
                      </a>
                    ) : (
                      <div>
                        <span className="block text-sm">{item.headline}</span>
                        {meta}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}
