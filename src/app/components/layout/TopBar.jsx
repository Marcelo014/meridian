'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function TopBar() {
  const [query, setQuery] = useState('')
  const router = useRouter()

  function handleSearch(e) {
    e.preventDefault()
    if (!query.trim()) return
    router.push(`/stock/${query.trim().toUpperCase()}`)
    setQuery('')
  }

  return (
    <header style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }} className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 h-14">
      <span style={{ color: 'var(--accent)' }} className="text-lg font-bold tracking-tight">Meridian</span>
      <form onSubmit={handleSearch} className="flex gap-2">
        <input type="text" value={query} onChange={(e) => setQuery(e.target.value.toUpperCase())} placeholder="Search ticker..." className="px-4 py-1.5 rounded-lg text-sm font-mono" style={{ background: 'var(--background)', border: '1px solid var(--border)', color: 'var(--text-primary)', outline: 'none', width: '200px' }} />
        <button type="submit" className="px-4 py-1.5 rounded-lg text-sm font-semibold" style={{ background: 'var(--accent)', color: '#0e0e0e' }}>Go</button>
      </form>
      <div className="flex items-center gap-4">
        <a href="/ai-settings" className="text-sm font-semibold" style={{ color: 'var(--text-muted)' }}>AI</a>
      </div>
    </header>
  )
}