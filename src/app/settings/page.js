'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@clerk/nextjs'
import Link from 'next/link'
import ConfirmModal from '@/app/components/ConfirmModal'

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

const PRESETS = [
  { label: '$10K', value: 10000 },
  { label: '$25K', value: 25000 },
  { label: '$100K', value: 100000 },
  { label: '$1M', value: 1000000 },
]

const MIN_CASH = 1000
const MAX_CASH = 1_000_000_000

function formatCurrency(n) {
  if (!Number.isFinite(n)) return '—'
  return n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export default function SettingsPage() {
  const { isLoaded, userId } = useAuth()
  const [light, setLight] = useState(false)
  const [themeLoaded, setThemeLoaded] = useState(false)

  // Paper trading state
  const [paperLoading, setPaperLoading] = useState(true)
  const [paperError, setPaperError] = useState(null)
  const [cashBalance, setCashBalance] = useState(null)
  const [startingCash, setStartingCash] = useState(null)
  const [customInput, setCustomInput] = useState('')
  const [pendingStartingCash, setPendingStartingCash] = useState(null)
  const [saving, setSaving] = useState(false)
  const [resetting, setResetting] = useState(false)

  // Modal state — type is 'starting-cash' or 'reset' or null
  const [confirmType, setConfirmType] = useState(null)

  // Theme
  useEffect(() => {
    const saved = localStorage.getItem('theme')
    if (saved === 'light') setLight(true)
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

  // Paper trading fetch
  const loadPaperData = useCallback(async () => {
    if (!userId) {
      setPaperLoading(false)
      return
    }
    try {
      setPaperLoading(true)
      const res = await fetch('/api/paper/positions')
      if (!res.ok) throw new Error('Failed to load paper trading data')
      const data = await res.json()
      setCashBalance(data.cash_balance)
      setStartingCash(data.starting_cash)
      setPendingStartingCash(null)
      setCustomInput('')
      setPaperError(null)
    } catch (err) {
      setPaperError(err.message || 'Something went wrong')
    } finally {
      setPaperLoading(false)
    }
  }, [userId])

  useEffect(() => {
    if (isLoaded) loadPaperData()
  }, [isLoaded, loadPaperData])

  function handlePresetClick(value) {
    if (value === startingCash) {
      setPendingStartingCash(null)
    } else {
      setPendingStartingCash(value)
    }
    setCustomInput('')
  }

  function handleCustomChange(e) {
    const raw = e.target.value.replace(/[^0-9.]/g, '')
    setCustomInput(raw)
    const n = Number(raw)
    if (Number.isFinite(n) && n >= MIN_CASH && n <= MAX_CASH && n !== startingCash) {
      setPendingStartingCash(n)
    } else {
      setPendingStartingCash(null)
    }
  }

  async function confirmSaveStartingCash() {
    if (pendingStartingCash == null) return
    try {
      setSaving(true)
      const res = await fetch('/api/paper/starting-cash', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ starting_cash: pendingStartingCash }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to update starting cash')
      setStartingCash(data.starting_cash)
      setCashBalance(data.cash_balance)
      setPendingStartingCash(null)
      setCustomInput('')
      setPaperError(null)
    } catch (err) {
      setPaperError(err.message || 'Something went wrong')
    } finally {
      setSaving(false)
      setConfirmType(null)
    }
  }

  async function confirmReset() {
    try {
      setResetting(true)
      const res = await fetch('/api/paper/reset', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to reset portfolio')
      setCashBalance(data.cash_balance)
      setPaperError(null)
    } catch (err) {
      setPaperError(err.message || 'Something went wrong')
    } finally {
      setResetting(false)
      setConfirmType(null)
    }
  }

  const customInputValid =
    customInput !== '' &&
    Number.isFinite(Number(customInput)) &&
    Number(customInput) >= MIN_CASH &&
    Number(customInput) <= MAX_CASH

  const customInputInvalid = customInput !== '' && !customInputValid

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

      {/* PAPER TRADING */}
      <div className="mb-8">
        <h2 className="text-xs font-semibold uppercase tracking-wider mb-3"
          style={{ color: 'var(--text-muted)' }}>
          Paper Trading
        </h2>

        {!isLoaded || (isLoaded && !userId) ? (
          <div className="rounded-xl p-5"
            style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
            <p className="font-semibold mb-1">Sign in required</p>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Sign in to manage your starting cash and reset your portfolio.
            </p>
          </div>
        ) : paperLoading ? (
          <div className="rounded-xl p-5"
            style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Loading...</p>
          </div>
        ) : (
          <div className="rounded-xl p-5 space-y-6"
            style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>

            {/* Current state */}
            <div className="flex items-end justify-between gap-4 pb-5"
              style={{ borderBottom: '1px solid var(--border)' }}>
              <div>
                <p className="text-xs uppercase tracking-wider mb-1"
                  style={{ color: 'var(--text-muted)' }}>
                  Current cash
                </p>
                <p className="text-2xl font-bold">{formatCurrency(cashBalance)}</p>
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  Starting cash: {formatCurrency(startingCash)}
                </p>
              </div>
              <Link
                href="/portfolio"
                className="text-sm hover:underline"
                style={{ color: 'var(--accent)' }}>
                View portfolio →
              </Link>
            </div>

            {/* Starting cash selector */}
            <div>
              <p className="font-semibold mb-1">Starting cash</p>
              <p className="text-sm mb-3" style={{ color: 'var(--text-muted)' }}>
                Changing this wipes your positions and transaction history.
              </p>

              <div className="grid grid-cols-4 gap-2 mb-3">
                {PRESETS.map((preset) => {
                  const isCurrent = preset.value === startingCash && pendingStartingCash == null
                  const isPending = preset.value === pendingStartingCash
                  const active = isCurrent || isPending
                  return (
                    <button
                      key={preset.value}
                      onClick={() => handlePresetClick(preset.value)}
                      className="py-2 px-3 rounded-lg text-sm font-semibold transition-colors"
                      style={{
                        background: active ? 'var(--accent)' : 'transparent',
                        color: active ? 'white' : 'var(--text)',
                        border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                      }}>
                      {preset.label}
                    </button>
                  )
                })}
              </div>

              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm"
                  style={{ color: 'var(--text-muted)' }}>
                  $
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={customInput}
                  onChange={handleCustomChange}
                  placeholder="Custom amount"
                  className="w-full py-2 pl-7 pr-3 rounded-lg text-sm outline-none transition-colors"
                  style={{
                    background: 'var(--bg)',
                    border: `1px solid ${customInputInvalid ? '#dc2626' : 'var(--border)'}`,
                    color: 'var(--text)',
                  }}
                />
              </div>
              {customInputInvalid && (
                <p className="text-xs mt-2" style={{ color: '#dc2626' }}>
                  Must be between {formatCurrency(MIN_CASH)} and {formatCurrency(MAX_CASH)}
                </p>
              )}

              <button
                onClick={() => setConfirmType('starting-cash')}
                disabled={pendingStartingCash == null || saving}
                className="mt-4 px-4 py-2 rounded-lg text-sm font-semibold transition-opacity"
                style={{
                  background: 'var(--accent)',
                  color: 'white',
                  opacity: pendingStartingCash == null || saving ? 0.4 : 1,
                  cursor: pendingStartingCash == null || saving ? 'not-allowed' : 'pointer',
                }}>
                {saving ? 'Saving...' : 'Save starting cash'}
              </button>
            </div>

            {/* Reset portfolio */}
            <div className="pt-5" style={{ borderTop: '1px solid var(--border)' }}>
              <p className="font-semibold mb-1">Reset portfolio</p>
              <p className="text-sm mb-3" style={{ color: 'var(--text-muted)' }}>
                Wipe all positions and transaction history. Cash resets to your starting amount.
              </p>
              <button
                onClick={() => setConfirmType('reset')}
                disabled={resetting}
                className="px-4 py-2 rounded-lg text-sm font-semibold transition-opacity"
                style={{
                  background: 'transparent',
                  color: '#dc2626',
                  border: '1px solid #dc2626',
                  opacity: resetting ? 0.4 : 1,
                  cursor: resetting ? 'not-allowed' : 'pointer',
                }}>
                {resetting ? 'Resetting...' : 'Reset portfolio'}
              </button>
            </div>

            {paperError && (
              <div className="rounded-lg p-3 flex items-start justify-between gap-3"
                style={{ background: 'rgba(220, 38, 38, 0.1)', border: '1px solid #dc2626' }}>
                <p className="text-sm" style={{ color: '#dc2626' }}>{paperError}</p>
                <button
                  onClick={() => setPaperError(null)}
                  className="text-sm font-semibold"
                  style={{ color: '#dc2626' }}>
                  Dismiss
                </button>
              </div>
            )}
          </div>
        )}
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

      {/* CONFIRM MODALS */}
      <ConfirmModal
        open={confirmType === 'starting-cash'}
        title="Change starting cash?"
        message={
          <>
            This will set your starting cash to <strong>{formatCurrency(pendingStartingCash)}</strong>
            {' '}and <strong>wipe all positions and transaction history</strong>. This cannot be undone.
          </>
        }
        confirmLabel={saving ? 'Saving...' : 'Yes, change it'}
        confirmDisabled={saving}
        destructive
        onConfirm={confirmSaveStartingCash}
        onCancel={() => setConfirmType(null)}
      />
      <ConfirmModal
        open={confirmType === 'reset'}
        title="Reset portfolio?"
        message={
          <>
            This will <strong>delete all positions and transaction history</strong> and restore your cash to{' '}
            <strong>{formatCurrency(startingCash)}</strong>. This cannot be undone.
          </>
        }
        confirmLabel={resetting ? 'Resetting...' : 'Yes, reset'}
        confirmDisabled={resetting}
        destructive
        onConfirm={confirmReset}
        onCancel={() => setConfirmType(null)}
      />
    </div>
  )
}