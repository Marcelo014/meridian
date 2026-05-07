'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@clerk/nextjs'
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
    description: 'AI adjusts explanation depth based on your saved profile, from beginner to expert.',
  },
]

const QUESTIONS = [
  {
    id: 'vocabulary',
    text: 'How comfortable are you with terms like P/E ratio, market cap, or volume?',
    options: [
      { score: 0, label: "I'd need each one explained" },
      { score: 2, label: "I've heard of them, but couldn't define them" },
      { score: 4, label: 'I know one or two' },
      { score: 6, label: 'I know most of these' },
      { score: 8, label: 'All clear, I use them regularly' },
      { score: 10, label: 'These are obvious, I want deeper concepts' },
    ],
  },
  {
    id: 'experience',
    text: 'Have you ever bought or sold a real stock?',
    options: [
      { score: 0, label: 'Never' },
      { score: 2, label: "I've thought about it but never pulled the trigger" },
      { score: 4, label: 'Once or twice, just to try' },
      { score: 6, label: 'A handful of times, still learning' },
      { score: 8, label: 'Yes, I trade somewhat regularly' },
      { score: 10, label: 'Active trader, I follow positions daily' },
    ],
  },
  {
    id: 'rsi',
    text: 'When you see RSI hit 70 on a stock, you think:',
    options: [
      { score: 0, label: "I don't know what RSI is" },
      { score: 2, label: "I've heard of it but I'm fuzzy on what it means" },
      { score: 4, label: 'Something about overbought, I think' },
      { score: 6, label: 'Overbought zone, watch for a pullback' },
      { score: 8, label: 'Overbought, but it can stay there in a strong trend' },
      { score: 10, label: 'Depends on context — could be momentum, exhaustion, or noise' },
    ],
  },
  {
    id: 'charts',
    text: 'How do you feel about reading a candlestick chart?',
    options: [
      { score: 0, label: 'I have no idea what those colored bars mean' },
      { score: 2, label: 'I know red and green, but the wicks confuse me' },
      { score: 4, label: 'I get the basics — open, close, wicks' },
      { score: 6, label: 'I can read patterns like dojis or engulfing candles' },
      { score: 8, label: 'I read charts well and use multiple timeframes' },
      { score: 10, label: 'Charts are my primary tool for decisions' },
    ],
  },
  {
    id: 'earnings',
    text: "If a company's stock drops 8% on an earnings report, what's your first thought?",
    options: [
      { score: 0, label: "I'd need to know what 'earnings report' means" },
      { score: 2, label: "Probably bad news, the company isn't doing well" },
      { score: 4, label: 'Could be missed expectations or weak guidance' },
      { score: 6, label: 'Look at the actual numbers vs. consensus, then guidance' },
      { score: 8, label: 'Check whisper numbers, guidance, and the call transcript' },
      { score: 10, label: 'Earnings reactions are usually about expectations, not absolutes' },
    ],
  },
  {
    id: 'diversification',
    text: "What does 'diversification' mean to you?",
    options: [
      { score: 0, label: "I'm not sure" },
      { score: 2, label: "Don't put all your eggs in one basket" },
      { score: 4, label: 'Spread money across different stocks' },
      { score: 6, label: 'Spread across sectors, asset classes, and geographies' },
      { score: 8, label: 'Construct a portfolio with low correlation between holdings' },
      { score: 10, label: 'Risk-adjusted exposure across factors and uncorrelated returns' },
    ],
  },
  {
    id: 'decisionMaking',
    text: 'How do you usually decide whether a stock is a good buy?',
    options: [
      { score: 0, label: "I don't really know how to decide" },
      { score: 2, label: 'I see if a friend or video recommends it' },
      { score: 4, label: 'I check the price chart and recent news' },
      { score: 6, label: 'I look at fundamentals — revenue, margins, debt' },
      { score: 8, label: 'I combine fundamentals, technicals, and macro context' },
      { score: 10, label: 'I model it out — DCF, comps, and a thesis I can defend' },
    ],
  },
  {
    id: 'selfAssessment',
    text: 'Where would you place yourself overall?',
    options: [
      { score: 0, label: 'Total beginner — explain everything simply' },
      { score: 2, label: 'Curious learner — define jargon and walk me through it' },
      { score: 4, label: 'I know the basics — just keep things clear' },
      { score: 6, label: 'I know my way around — get to the point' },
      { score: 8, label: "I'm comfortable, talk to me like a peer" },
      { score: 10, label: 'I want sharp, opinionated analysis with no hand-holding' },
    ],
  },
]

const DEFAULT_LEVEL = 3
const OFFSET_KEY = 'ai_level_offset'

function computeLevel(answers) {
  const scores = QUESTIONS.map(q => answers[q.id]).filter(s => typeof s === 'number')
  if (scores.length === 0) return DEFAULT_LEVEL
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length
  return Math.max(1, Math.min(10, Math.round(avg)))
}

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

function Questionnaire({ onComplete, onCancel }) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  const question = QUESTIONS[currentIndex]
  const isLast = currentIndex === QUESTIONS.length - 1
  const isFirst = currentIndex === 0
  const selectedScore = answers[question.id]

  function selectOption(score) {
    setAnswers(prev => ({ ...prev, [question.id]: score }))
  }

  function next() {
    if (selectedScore === undefined) return
    if (!isLast) {
      setCurrentIndex(currentIndex + 1)
    } else {
      submit()
    }
  }

  function back() {
    if (!isFirst) setCurrentIndex(currentIndex - 1)
  }

  async function submit() {
    setSubmitting(true)
    setError(null)
    const level = computeLevel(answers)
    try {
      const res = await fetch('/api/profile/knowledge-level', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ knowledge_level: level, set_explicitly: true }),
      })
      if (!res.ok) {
        setError('Could not save your result. Try again.')
        setSubmitting(false)
        return
      }
      // Reset chat offset on completion (retake also goes through here)
      try {
        localStorage.setItem(OFFSET_KEY, '0')
      } catch {}
      onComplete(level)
    } catch (err) {
      setError('Could not save your result. Try again.')
      setSubmitting(false)
    }
  }

  return (
    <div className="hover-lift rounded-xl p-6 mb-6"
      style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>

      <div className="flex items-center gap-2 mb-6">
        <div className="flex-1 h-1 rounded-full" style={{ background: 'var(--border)' }}>
          <div className="h-1 rounded-full transition-all"
            style={{
              width: `${((currentIndex + 1) / QUESTIONS.length) * 100}%`,
              background: 'var(--accent)',
            }} />
        </div>
        <p className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
          {currentIndex + 1} / {QUESTIONS.length}
        </p>
      </div>

      <p className="text-base font-semibold mb-4">{question.text}</p>

      <div className="flex flex-col gap-2 mb-6">
        {question.options.map(option => {
          const isSelected = selectedScore === option.score
          return (
            <button
              key={option.score}
              onClick={() => selectOption(option.score)}
              className="text-left text-sm rounded-lg p-3 transition-all"
              style={{
                background: isSelected ? 'var(--background)' : 'transparent',
                border: `1px solid ${isSelected ? 'var(--accent)' : 'var(--border)'}`,
                color: 'var(--text-primary)',
              }}>
              {option.label}
            </button>
          )
        })}
      </div>

      {error && (
        <p className="text-sm mb-3" style={{ color: 'var(--loss)' }}>{error}</p>
      )}

      <div className="flex items-center justify-between gap-3">
        <button onClick={onCancel}
          disabled={submitting}
          className="text-xs px-3 py-1.5 rounded-lg"
          style={{
            background: 'var(--background)',
            border: '1px solid var(--border)',
            color: 'var(--text-muted)',
            opacity: submitting ? 0.5 : 1,
          }}>
          Cancel
        </button>
        <div className="flex items-center gap-2">
          <button onClick={back}
            disabled={isFirst || submitting}
            className="text-sm px-4 py-1.5 rounded-lg"
            style={{
              background: 'var(--background)',
              border: '1px solid var(--border)',
              color: 'var(--text-primary)',
              opacity: (isFirst || submitting) ? 0.4 : 1,
              cursor: (isFirst || submitting) ? 'not-allowed' : 'pointer',
            }}>
            Back
          </button>
          <button onClick={next}
            disabled={selectedScore === undefined || submitting}
            className="text-sm px-4 py-1.5 rounded-lg font-semibold"
            style={{
              background: 'var(--accent)',
              color: '#0e0e0e',
              opacity: (selectedScore === undefined || submitting) ? 0.5 : 1,
              cursor: (selectedScore === undefined || submitting) ? 'not-allowed' : 'pointer',
            }}>
            {submitting ? 'Saving...' : isLast ? 'Finish' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function AISettingsPage() {
  const { isLoaded, userId } = useAuth()
  const { masterOn, capabilities, toggleMaster, toggleCapability, saveError, clearSaveError } = useAI()

  const [setExplicitly, setSetExplicitly] = useState(false)
  const [profileLoading, setProfileLoading] = useState(true)
  const [showQuiz, setShowQuiz] = useState(false)
  const [showCompleted, setShowCompleted] = useState(false)
  const [defaultedThisSession, setDefaultedThisSession] = useState(false)

  // Load profile on mount
  useEffect(() => {
    if (!isLoaded || !userId) {
      setProfileLoading(false)
      return
    }
    let cancelled = false
    async function load() {
      try {
        const res = await fetch('/api/profile/knowledge-level')
        if (cancelled) return
        if (!res.ok) {
          setProfileLoading(false)
          return
        }
        const data = await res.json()
        if (cancelled) return
        // Default to 3 silently if level is null, then commit state in one render
        if (data.knowledge_level === null) {
          await fetch('/api/profile/knowledge-level', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ knowledge_level: DEFAULT_LEVEL, set_explicitly: false }),
          })
          if (cancelled) return
          setSetExplicitly(false)
          setDefaultedThisSession(true)
        } else {
          setSetExplicitly(data.set_explicitly)
        }

      } catch (err) {
        // soft fail
      } finally {
        if (!cancelled) setProfileLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [isLoaded, userId])

  function handleQuestionnaireComplete() {
    setSetExplicitly(true)
    setShowQuiz(false)
    setShowCompleted(true)
    setTimeout(() => setShowCompleted(false), 4000)
  }

  function handleQuestionnaireCancel() {
    setShowQuiz(false)
  }

  function handleStartQuiz() {
    setShowQuiz(true)
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-1">AI Settings</h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Control how Meridian uses AI to help you understand the market.
        </p>
      </div>

      {saveError && !showQuiz && (
        <div className="rounded-xl p-4 mb-6 flex items-center justify-between gap-4"
          style={{ background: 'var(--surface)', border: '1px solid var(--loss)' }}>
          <p className="text-sm" style={{ color: 'var(--loss)' }}>{saveError}</p>
          <button onClick={clearSaveError}
            className="text-xs px-3 py-1 rounded-lg flex-shrink-0"
            style={{ background: 'var(--background)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
            Dismiss
          </button>
        </div>
      )}

      {/* QUIZ MODE — replaces top section while active */}
      {showQuiz && (
        <Questionnaire
          onComplete={handleQuestionnaireComplete}
          onCancel={handleQuestionnaireCancel}
        />
      )}

      {/* COMPLETION TOAST */}
      {showCompleted && !showQuiz && (
        <div className="hover-lift rounded-xl p-5 mb-6 text-center"
          style={{ background: 'var(--surface)', border: '1px solid var(--accent)' }}>
          <p className="text-base font-semibold mb-1">AI is now tuned</p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            You can retake the quiz anytime to adjust.
          </p>
        </div>
      )}

      {/* TOP QUIZ BUTTON — only when quiz hasn't been taken explicitly and no quiz running */}
      {isLoaded && !profileLoading && !showQuiz && !showCompleted && !setExplicitly && userId && (
        <div className="hover-lift rounded-xl p-5 mb-6 flex items-center justify-between gap-4"
          style={{ background: 'var(--surface)', border: '1px solid var(--accent)' }}>
          <div>
            <p className="font-semibold mb-1">Tune the AI for you</p>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Take an 8-question quiz so the AI matches your level. Optional — takes about 30 seconds.
            </p>
          </div>
          <button onClick={handleStartQuiz}
            className="text-sm px-4 py-1.5 rounded-lg font-semibold flex-shrink-0"
            style={{ background: 'var(--accent)', color: '#0e0e0e' }}>
            Take quiz
          </button>
        </div>
      )}

      {/* MASTER TOGGLE */}
      {!showQuiz && (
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
      )}

      {/* INDIVIDUAL CAPABILITIES */}
      {!showQuiz && (
        <div className="flex flex-col gap-3 mb-6">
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
      )}

      {/* RETAKE CARD AT BOTTOM — only when quiz has been taken explicitly */}
      {isLoaded && !profileLoading && !showQuiz && setExplicitly && userId && (
        <div className="rounded-xl p-4 flex items-center justify-between gap-4"
          style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
          <div>
            <p className="text-sm font-semibold mb-0.5">AI Tuning</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Retake the quiz to update how the AI explains things.
            </p>
          </div>
          <button onClick={handleStartQuiz}
            className="text-xs px-3 py-1.5 rounded-lg font-semibold flex-shrink-0"
            style={{ background: 'var(--background)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}>
            Retake
          </button>
        </div>
      )}

      {!showQuiz && (
        <p className="text-xs mt-6 text-center" style={{ color: 'var(--text-muted)' }}>
          Your preferences sync across devices automatically.
        </p>
      )}
    </div>
  )
}