'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { UserButton, useAuth } from '@clerk/nextjs'

export default function TopBar() {
  const [query, setQuery] = useState('')
  const router = useRouter()
  const { userId, isLoaded } = useAuth()

  function handleSearch(e) {
    e.preventDefault()
    if (!query.trim()) return
    router.push(`/stock/${query.trim().toUpperCase()}`)
    setQuery('')
  }

  return (
    <header style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}
      className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 h-14">
      <Link href="/" style={{ color: 'var(--accent)' }}
        className="text-lg font-bold tracking-tight hover:opacity-80 transition-opacity">
        Meridian
      </Link>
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
            width: '200px',
            transition: 'border-color 0.15s ease',
          }}
          onFocus={e => { e.currentTarget.style.borderColor = 'var(--accent)' }}
          onBlur={e => { e.currentTarget.style.borderColor = 'var(--border)' }}
        />
        <button
          type="submit"
          className="btn px-4 py-1.5 rounded-lg text-sm font-semibold"
          style={{ background: 'var(--accent)', color: '#ffffff' }}>
          Go
        </button>
      </form>
      <div className="flex items-center gap-4">
        <a href="/ai-settings"
          className="btn text-sm font-semibold px-3 py-1.5 rounded-lg"
          style={{ background: 'var(--background)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
          AI
        </a>
        <a href="/settings"
          aria-label="Settings"
          title="Settings"
          className="btn flex items-center justify-center rounded-lg"
          style={{
            background: 'var(--background)',
            border: '1px solid var(--border)',
            color: 'var(--text-muted)',
            width: '34px',
            height: '34px',
            flexShrink: 0,
            padding: 0,
          }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/>
            <circle cx="12" cy="12" r="3"/>
          </svg>
        </a>
        {isLoaded && (userId ? (
          <UserButton afterSignOutUrl="/" />
        ) : (
          <a href="/sign-in"
            className="btn text-sm font-semibold px-3 py-1.5 rounded-lg"
            style={{ background: 'var(--accent)', color: '#0e0e0e' }}>
            Sign in
          </a>
        ))}
      </div>
    </header>
  )
}