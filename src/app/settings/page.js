'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@clerk/nextjs'

function Toggle({ enabled, onToggle, disabled }) {
  return (
    <button
      onClick={onToggle}
      disabled={disabled}
      className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors"
      style={{
        background: enabled ? 'var(--accent)' : 'var(--border)',
        opacity: disabled ? 0.4 : 1,
        cursor: disabled ? 'not-allowed' : 'pointer',
        flexShrink: 0,
      }}>
      <span
        className="inline-block h-4 w-4 rounded-full bg-white transition-transform"
        style={{ transform: enabled ? 'translateX(24px)' : 'translateX(4px)' }}
      />
    </button>
  )
}

export default function SettingsPage() {
  const { isLoaded, userId } = useAuth()
  const [light, setLight] = useState(false)
  const [themeLoaded, setThemeLoaded] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem('theme')
    if (saved === 'light') {
      setLight(true)
    }
    setThemeLoaded(true)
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

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-1">Settings</h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Manage your preferences and account.
        </p>
      </div>

      {/* APPEARANCE */}
      <div className="mb-8">
        <h2 className="text-xs font-semibold uppercase tracking-wider mb-3"
          style={{ color: 'var(--text-muted)' }}>
          Appearance
        </h2>
        <div className="hover-lift rounded-xl p-5 flex items-center justify-between gap-4"
          style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
          <div>
            <p className="font-semibold mb-1">Light Mode</p>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              {light
                ? 'Light theme is active.'
                : 'Dark theme is active. Toggle to switch.'}
            </p>
          </div>
          {themeLoaded && (
            <Toggle enabled={light} onToggle={toggleTheme} />
          )}
        </div>
      </div>

      {/* PAPER TRADING — placeholder */}
      <div className="mb-8">
        <h2 className="text-xs font-semibold uppercase tracking-wider mb-3"
          style={{ color: 'var(--text-muted)' }}>
          Paper Trading
        </h2>
        <div className="rounded-xl p-5"
          style={{ background: 'var(--surface)', border: '1px solid var(--border)', opacity: 0.6 }}>
          <p className="font-semibold mb-1">Coming soon</p>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Set your starting cash and reset your paper trading portfolio. Available once paper trading launches.
          </p>
        </div>
      </div>

      {/* ACCOUNT — placeholder */}
      <div className="mb-8">
        <h2 className="text-xs font-semibold uppercase tracking-wider mb-3"
          style={{ color: 'var(--text-muted)' }}>
          Account
        </h2>
        <div className="rounded-xl p-5"
          style={{ background: 'var(--surface)', border: '1px solid var(--border)', opacity: 0.6 }}>
          <p className="font-semibold mb-1">Coming soon</p>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Account management options will appear here.
          </p>
        </div>
      </div>

      {isLoaded && !userId && (
        <p className="text-xs mt-6 text-center" style={{ color: 'var(--text-muted)' }}>
          Sign in to access all settings.
        </p>
      )}
    </div>
  )
}