'use client'

import { useEffect, useId, useRef } from 'react'

// Decorative "calm market" line at the bottom of every page. Never real
// data and no requests: a seeded random walk that drifts left, with a new
// point appended every STEP_MS. The group moves by transform each frame;
// the path is rebuilt only when a step completes.

const STEP_MS = 2500
const SPACING = 18 // px between points
const FRAME_MS = 1000 / 30
const PAD = 8 // px kept clear at top and bottom of the band
const DRAW_IN_MS = 1400

function mulberry32(seed) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Gentle mean-reverting walk in [0.15, 0.85]. */
function createWalk(seed) {
  const rand = mulberry32(seed)
  let v = 0.5
  return () => {
    const noise = (rand() + rand() + rand() - 1.5) * 0.09
    v = Math.min(0.85, Math.max(0.15, v + (0.5 - v) * 0.05 + noise))
    return v
  }
}

/** Smooth path through points (Catmull-Rom as cubic Béziers). */
function buildPaths(values, height) {
  const y = v => (PAD + (1 - v) * (height - 2 * PAD)).toFixed(1)
  const n = values.length
  let d = `M0 ${y(values[0])}`
  for (let i = 0; i < n - 1; i++) {
    const v0 = values[Math.max(0, i - 1)]
    const v1 = values[i]
    const v2 = values[i + 1]
    const v3 = values[Math.min(n - 1, i + 2)]
    const x1 = i * SPACING
    const x2 = x1 + SPACING
    d +=
      `C${(x1 + SPACING / 3).toFixed(1)} ${y(v1 + (v2 - v0) / 6)} ` +
      `${(x2 - SPACING / 3).toFixed(1)} ${y(v2 - (v3 - v1) / 6)} ` +
      `${x2} ${y(v2)}`
  }
  const area = `${d}L${(n - 1) * SPACING} ${height}L0 ${height}Z`
  return { line: d, area }
}

export default function BottomChart() {
  const gradientId = useId()
  const wrapRef = useRef(null)
  const groupRef = useRef(null)
  const lineRef = useRef(null)
  const areaRef = useRef(null)

  useEffect(() => {
    const wrap = wrapRef.current
    const group = groupRef.current
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const next = createWalk(20261208)
    const values = []

    const st = { width: 0, height: 0, raf: 0, last: 0, stepStart: 0, visible: false, drawn: reduced }

    function rebuild() {
      const needed = Math.ceil(st.width / SPACING) + 3
      while (values.length < needed) values.push(next())
      const { line, area } = buildPaths(values, st.height)
      lineRef.current.setAttribute('d', line)
      areaRef.current.setAttribute('d', area)
    }

    function tick(now) {
      st.raf = 0
      if (!shouldRun()) return
      if (now - st.last >= FRAME_MS) {
        st.last = now
        let progress = (now - st.stepStart) / STEP_MS
        if (progress >= 1) {
          const steps = Math.floor(progress)
          for (let i = 0; i < steps; i++) {
            values.shift()
            values.push(next())
          }
          st.stepStart += steps * STEP_MS
          progress -= steps
          rebuild()
        }
        group.style.transform = `translateX(${(-progress * SPACING).toFixed(2)}px)`
      }
      st.raf = requestAnimationFrame(tick)
    }

    const shouldRun = () => !reduced && st.visible && !document.hidden && st.width > 0
    function syncLoop() {
      if (shouldRun()) {
        if (!st.raf) {
          // Resume where we paused, without jumping several steps.
          const now = performance.now()
          const progress = st.pausedProgress ?? 0
          st.stepStart = now - progress * STEP_MS
          st.last = 0
          st.raf = requestAnimationFrame(tick)
        }
      } else if (st.raf) {
        cancelAnimationFrame(st.raf)
        st.raf = 0
        st.pausedProgress = Math.min(0.999, (performance.now() - st.stepStart) / STEP_MS)
      }
    }

    const ro = new ResizeObserver(() => {
      st.width = wrap.clientWidth
      st.height = wrap.clientHeight
      rebuild()
      syncLoop()
    })
    ro.observe(wrap)

    let drawInTimer
    const io = new IntersectionObserver(entries => {
      st.visible = entries[entries.length - 1].isIntersecting
      if (st.visible && !st.drawn) {
        // First time in view: draw the line in once.
        st.drawn = true
        wrap.classList.remove('is-waiting')
        wrap.classList.add('is-drawing')
        drawInTimer = setTimeout(() => wrap.classList.remove('is-drawing'), DRAW_IN_MS + 100)
      }
      syncLoop()
    })
    io.observe(wrap)

    const onVisibility = () => syncLoop()
    document.addEventListener('visibilitychange', onVisibility)
    if (reduced) wrap.classList.remove('is-waiting')

    return () => {
      cancelAnimationFrame(st.raf)
      clearTimeout(drawInTimer)
      ro.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return (
    <div ref={wrapRef} className="bottom-chart is-waiting" aria-hidden="true">
      <svg width="100%" height="100%" focusable="false">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--bottom-chart-fill)" />
            <stop offset="1" stopColor="var(--bottom-chart-fill)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g ref={groupRef}>
          <path ref={areaRef} className="bottom-chart-area" fill={`url(#${gradientId})`} />
          <path
            ref={lineRef}
            className="bottom-chart-line"
            pathLength="1"
            fill="none"
            stroke="var(--bottom-chart-line)"
            strokeWidth="1.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  )
}
