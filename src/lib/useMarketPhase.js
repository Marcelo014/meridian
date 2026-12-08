'use client'

import { useEffect, useState } from 'react'
import { getMarketPhase, formatEasternDate } from './marketHours'

/**
 * Market phase (see getMarketPhase) plus `date` (Eastern, e.g.
 * "Tuesday, December 8, 2026"), recomputed at the top of every minute. Null until mounted, so server and client markup match.
 */
export function useMarketPhase() {
  const [status, setStatus] = useState(null)

  useEffect(() => {
    const update = () => {
      const now = new Date()
      setStatus({ ...getMarketPhase(now), date: formatEasternDate(now) })
    }
    const first = setTimeout(update, 0)
    let interval
    const align = setTimeout(() => {
      update()
      interval = setInterval(update, 60_000)
    }, 60_000 - (Date.now() % 60_000))
    return () => {
      clearTimeout(first)
      clearTimeout(align)
      clearInterval(interval)
    }
  }, [])

  return status
}
