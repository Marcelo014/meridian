'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { UserButton, useAuth } from '@clerk/nextjs'
import LogoMark from '@/app/components/ui/LogoMark'
import MarketClock from './MarketClock'

function GearIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"
      fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

const iconButton = 'flex items-center justify-center rounded-lg h-[34px] w-[34px] shrink-0'
const iconButtonStyle = { background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--muted)' }

export default function TopBar({ sampleData, drawerOpen, onToggleDrawer }) {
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
    <header
      style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)', height: 'var(--header-h)' }}
      className="fixed top-0 left-0 right-0 z-50 flex items-center gap-2 sm:gap-4 px-3 sm:px-6">
      <button
        type="button"
        onClick={onToggleDrawer}
        aria-label={drawerOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={drawerOpen}
        aria-controls="sidebar"
        className={`${iconButton} md:hidden`}
        style={iconButtonStyle}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>

      <Link href="/" aria-label="Meridian home" className="flex items-center gap-2 shrink-0 rounded-md">
        <LogoMark size={26} />
        <span className="hidden sm:inline font-serif text-2xl leading-none" style={{ color: 'var(--text)' }}>
          Meridian
        </span>
      </Link>

      <form onSubmit={handleSearch} role="search" className="flex gap-2 min-w-0 flex-1 sm:flex-none">
        <label htmlFor="ticker-search" className="sr-only">Search ticker</label>
        <input
          id="ticker-search"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value.toUpperCase())}
          placeholder="Search ticker…"
          autoComplete="off"
          className="px-3 py-1.5 rounded-lg text-sm font-mono min-w-0 w-full sm:w-48"
          style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)' }}
        />
        <button type="submit" className="btn-emerald hidden sm:block px-4 py-1.5 rounded-lg text-sm">
          Go
        </button>
      </form>

      <div className="flex items-center gap-2 sm:gap-3 ml-auto shrink-0">
        {sampleData && (
          <span
            className="label-caps rounded-full px-2 py-0.5 whitespace-nowrap"
            title="Alpaca keys are not set, so market data is generated locally."
            style={{ border: '1px dashed var(--muted)', fontSize: '0.75rem' }}>
            <span className="sm:hidden">Sample</span>
            <span className="hidden sm:inline">Sample data</span>
          </span>
        )}
        <MarketClock />
        <Link href="/ai-settings"
          className="hidden md:inline-flex items-center text-sm font-semibold px-3 h-[34px] rounded-lg"
          style={iconButtonStyle}>
          AI
        </Link>
        <Link href="/settings" aria-label="Settings" title="Settings"
          className={`${iconButton} hidden md:flex`}
          style={iconButtonStyle}>
          <GearIcon />
        </Link>
        {isLoaded && (userId ? (
          <UserButton afterSignOutUrl="/" />
        ) : (
          <Link href="/sign-in" className="btn-emerald text-sm px-3 py-1.5 rounded-lg whitespace-nowrap">
            Sign in
          </Link>
        ))}
      </div>
    </header>
  )
}
