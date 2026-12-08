'use client'

import { useEffect, useRef, useState } from 'react'
import { animate, useReducedMotion } from 'framer-motion'

/**
 * Rolls smoothly from the previous value to the new one. While rolling
 * (and briefly after) the text takes the direction colour (--up/--down),
 * then eases back to `color`. With reduced motion the number jumps.
 */
export default function AnimatedNumber({
  value,
  format = n => n.toFixed(2),
  color = 'inherit',
  duration = 0.6,
  className = '',
  style,
  mono = true,
}) {
  const reduceMotion = useReducedMotion()
  const [display, setDisplay] = useState(value)
  const [direction, setDirection] = useState(0)
  const displayRef = useRef(value)
  const previousRef = useRef(value)

  useEffect(() => {
    const from = previousRef.current
    previousRef.current = value
    if (!Number.isFinite(value) || !Number.isFinite(from) || from === value) {
      displayRef.current = value
      const id = requestAnimationFrame(() => setDisplay(value))
      return () => cancelAnimationFrame(id)
    }

    const dirTimer = setTimeout(() => setDirection(0), duration * 1000 + 500)
    const startTimer = setTimeout(() => setDirection(value > from ? 1 : -1), 0)

    if (reduceMotion) {
      displayRef.current = value
      const id = requestAnimationFrame(() => setDisplay(value))
      return () => {
        cancelAnimationFrame(id)
        clearTimeout(dirTimer)
        clearTimeout(startTimer)
      }
    }

    // Start from what is on screen, so an interrupted roll stays smooth.
    const start = Number.isFinite(displayRef.current) ? displayRef.current : from
    const controls = animate(start, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: v => {
        displayRef.current = v
        setDisplay(v)
      },
    })
    return () => {
      controls.stop()
      clearTimeout(dirTimer)
      clearTimeout(startTimer)
    }
  }, [value, duration, reduceMotion])

  const shown = Number.isFinite(display) ? format(display) : '—'
  const tint = direction > 0 ? 'var(--up)' : direction < 0 ? 'var(--down)' : color

  return (
    <span
      className={`${mono ? 'font-mono' : ''} ${className}`}
      style={{ color: tint, transition: 'color 400ms ease', ...style }}>
      {shown}
    </span>
  )
}
