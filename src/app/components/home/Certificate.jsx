'use client'

import { useEffect, useState } from 'react'
import { useIndexQuotes } from '@/lib/indexQuotes'
import { useMarketPhase } from '@/lib/useMarketPhase'
import { formatPercent, directionColor } from '@/lib/format'

const SESSION_KEY = 'meridian:certificate-intro'
const INTRO_MS = 1400

/**
 * Stock-certificate wordmark for the home page. The page's real <h1> is
 * visually hidden next to it; the big letters here are aria-hidden.
 *
 * Intro: once per browser session, after fonts load, never with reduced
 * motion. The frame traces in, then the name and masthead fade up.
 */
export default function Certificate() {
  const quotes = useIndexQuotes()
  const status = useMarketPhase()
  const [intro, setIntro] = useState('pending') // pending | playing | done

  useEffect(() => {
    let cancelled = false
    let doneTimer
    const finish = state => {
      if (!cancelled) setIntro(state)
    }

    let play = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (play) {
      try {
        if (sessionStorage.getItem(SESSION_KEY)) play = false
        else sessionStorage.setItem(SESSION_KEY, '1')
      } catch {
        play = false // storage blocked: skip the flourish rather than repeat it
      }
    }

    if (!play) {
      Promise.resolve().then(() => finish('done'))
    } else {
      const fontsReady = document.fonts?.ready ?? Promise.resolve()
      fontsReady.then(() => {
        finish('playing')
        doneTimer = setTimeout(() => finish('done'), INTRO_MS + 100)
      })
    }
    return () => {
      cancelled = true
      clearTimeout(doneTimer)
    }
  }, [])

  const spy = quotes.SPY?.change_percent

  return (
    <section
      className={`certificate ${intro === 'pending' ? 'is-pending' : ''} ${intro === 'playing' ? 'is-intro' : ''}`}
      aria-label="Market masthead">
      <svg className="certificate-trace" aria-hidden="true" focusable="false">
        <rect x="0" y="0" width="100%" height="100%" rx="6" ry="6" pathLength="1" />
      </svg>
      <div className="certificate-hairline" aria-hidden="true" />

      <div className="certificate-inner">
        <p className="certificate-kicker">Established for beginners · No. 2026</p>
        <p className="certificate-title" aria-hidden="true">Meridian</p>

        <hr className="rule certificate-rule" />
        <ul className="certificate-strip">
          <li>{status?.date ?? ' '}</li>
          <li>
            S&amp;P 500{' '}
            <span style={{ color: directionColor(spy) }}>{formatPercent(spy, 1)}</span>
          </li>
          <li>{status?.strip ?? ' '}</li>
        </ul>
      </div>
    </section>
  )
}
