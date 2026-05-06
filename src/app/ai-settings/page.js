'use client'

import { useAI } from '@/lib/aiContext'

const AI_CAPABILITIES = [
  {
    id: 'briefing',
    name: 'Stock Briefing',
    description: 'Plain English summary of what is happening with a ticker right now. Appears as a card on every stock page.',
  },
  {
    id: 'indicators',
    name: 'Indicator Explainers',
    description: 'Contextual explanation of what RSI and MACD are telling you about this specific stock at this moment.',
  },
  {
    id: 'news',
    name: 'News Context',
    description: 'Connects price movements to relevant headlines so you understand the why behind the numbers.',
  },
  {
    id: 'chat',
    name: 'Chat Tutor',
    description: 'A persistent chat panel on every stock page. Ask anything about what you are looking at.',
  },
  {
    id: 'glossary',
    name: 'Glossary Mode',
    description: 'Technical terms in any AI output become hoverable for instant plain English definitions.',
  },
  {
    id: 'debrief',
    name: 'Paper Trading Debrief',
    description: 'AI post-mortem after closing a paper trade, explaining what the indicators were saying at buy and sell moments.',
  },
  {
    id: 'observer',
    name: 'Silent Observer',
    description: 'Passively learns from your behavior over time to improve insights. Can be turned off at any time.',
  },
  {
    id: 'adaptive',
    name: 'Adaptive Knowledge Level',
    description: 'AI adjusts explanation depth based on your saved profile — beginner, intermediate, or advanced.',
  },
]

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

export default function AISettingsPage() {
  const { masterOn, capabilities, toggleMaster, toggleCapability, saveError, clearSaveError } = useAI()

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-1">AI Settings</h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Control how Meridian uses AI to help you understand the market.
        </p>
      </div>

      {saveError && (
        <div className="rounded-xl p-4 mb-6 flex items-center justify-between gap-4"
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--loss)',
          }}>
          <p className="text-sm" style={{ color: 'var(--loss)' }}>{saveError}</p>
          <button onClick={clearSaveError}
            className="text-xs px-3 py-1 rounded-lg flex-shrink-0"
            style={{ background: 'var(--background)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
            Dismiss
          </button>
        </div>
      )}

      {/* Master toggle */}
      <div className="hover-lift rounded-xl p-5 mb-6 flex items-center justify-between"
        style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
        <div>
          <p className="font-semibold mb-1">AI Features</p>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            {masterOn
              ? 'AI is active. Toggle individual features below.'
              : 'AI is off. The app works fully without it.'}
          </p>
        </div>
        <Toggle enabled={masterOn} onToggle={toggleMaster} />
      </div>

      {/* Individual capabilities */}
      <div className="flex flex-col gap-3">
        {AI_CAPABILITIES.map(cap => (
          <div key={cap.id}
            className="hover-lift rounded-xl p-4 flex items-center justify-between gap-4"
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              opacity: masterOn ? 1 : 0.5,
            }}>
            <div>
              <p className="text-sm font-semibold mb-0.5">{cap.name}</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{cap.description}</p>
            </div>
            <Toggle
              enabled={capabilities[cap.id]}
              onToggle={() => toggleCapability(cap.id)}
              disabled={!masterOn}
            />
          </div>
        ))}
      </div>

      <p className="text-xs mt-6 text-center" style={{ color: 'var(--text-muted)' }}>
        Your preferences sync across devices automatically.
      </p>
    </div>
  )
}