'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Returns a CSS color string ('var(--gain)', 'var(--loss)', or null) representing
 * a brief flash when the tracked value changes. Resets to null after `duration` ms.
 *
 * Usage:
 *   const flash = useValueFlash(price)
 *   <p style={{ color: flash || 'var(--accent)', transition: 'color 200ms' }}>
 *
 * Direction is detected by comparing to the previous value.
 */
export function useValueFlash(value, duration = 600) {
  const [flash, setFlash] = useState(null)
  const previousRef = useRef(value)
  const timerRef = useRef(null)

  useEffect(() => {
    const previous = previousRef.current

    // Skip flash on initial mount (when previous === value because we just set it)
    // and on null/undefined transitions
    if (
      previous != null &&
      value != null &&
      previous !== value &&
      typeof value === 'number' &&
      typeof previous === 'number'
    ) {
      const direction = value > previous ? 'gain' : 'loss'
      setFlash(direction === 'gain' ? 'var(--gain)' : 'var(--loss)')

      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => setFlash(null), duration)
    }

    previousRef.current = value

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [value, duration])

  return flash
}