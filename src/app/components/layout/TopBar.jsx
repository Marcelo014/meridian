'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { UserButton, useAuth } from '@clerk/nextjs'

export default function TopBar() {
  const [query, setQuery] = useState('')
  const [light, setLight] = useState(false)
  const router = useRouter()
  const { userId, isLoaded } = useAuth()

  useEffect(() => {
    const saved = localStorage.getItem('theme')
    if (saved === 'light') {
      document.documentElement.classList.add('light')
      setLight(true)
    }
  }, [])

  function toggleTheme() {
    const next = !light
    setLight(next)
    if (next) {
      document.documentElement.classList.add('light')
      localStorage.setItem('theme', 'light')
    } else {
      document.documentElement.classList.remove('light')
      localStorage.setItem('theme', 'dark')
    }
  }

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
        <button
          onClick={toggleTheme}
          className="btn text-sm font-semibold px-3 py-1.5 rounded-lg"
          style={{ background: 'var(--background)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
          {light ? '🌙 Dark' : '☀️ Light'}
        </button>
        <a href="/ai-settings"
          className="btn text-sm font-semibold px-3 py-1.5 rounded-lg"
          style={{ background: 'var(--background)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
          AI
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