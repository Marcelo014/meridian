'use client'

import { useState, useEffect } from 'react'

export default function NewsBar({ ticker }) {
  const [open, setOpen] = useState(false)
  const [articles, setArticles] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open || !ticker) return
    let cancelled = false

    async function fetchNews() {
      setLoading(true)
      try {
        const res = await fetch(`/api/stock/news?ticker=${ticker}`)
        const data = await res.json()
        if (cancelled) return
        setArticles(data.articles || [])
      } catch (err) {
        console.error('News fetch error:', err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchNews()
    return () => { cancelled = true }
  }, [open, ticker])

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
          {loading && (
            <p className="text-xs py-2" style={{ color: 'var(--text-muted)' }}>Loading news...</p>
          )}
          {!loading && articles.length === 0 && (
            <p className="text-xs py-2" style={{ color: 'var(--text-muted)' }}>No news found.</p>
          )}
          {!loading && articles.map(item => (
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
          ))}
        </div>
      )}
    </div>
  )
}