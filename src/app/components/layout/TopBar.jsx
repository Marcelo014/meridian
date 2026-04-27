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
    <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 h-14"
      style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
      
      {/* Logo */}
      <span className="text-lg font-bold tracking-tight" style={{ color: 'var(--accent)' }}>
        Meridian
      </span>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value.toUpperCase())}
          placeholder="Search ticker..."
          className="px-4 py-1.5 rounded-lg text-sm font-mono"
          style={{
            background: 'var(--background)',
            border: '1px solid var(--border)',
            color: 'var(--text-primary)',
            outline: 'none',
            width: '200px'
          }}
        />
        <button
          type="submit"
          className="px-4 py-1.5 rounded-lg text-sm font-semibold"
          style={{ background: 'var(--accent)', color: '#0e0e0e' }}>
          Go
        </button>
      </form>

      {/* Right side — placeholder for profile icon later */}
      <div className="w-24" />
    </header>
  )
}