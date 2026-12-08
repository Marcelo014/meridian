'use client'

import { useEffect, useRef, useState } from 'react'
import { createGlobeRenderer } from '@/lib/globe/renderer'
import { antisolarPoint } from '@/lib/globe/solar'
import { EXCHANGES, isExchangeOpen, openExchanges } from '@/lib/exchanges'
import { useTheme, readTokens } from '@/lib/theme'

// The home page globe: orthographic, engraved, rotating under a fixed
// meridian line, with the real night side, city lights and exchange pulses.

const TILT = 18
const STILL_LON = -75 // reduced motion: the Americas
const PERIOD_MS = 70_000
const FRAME_MS = 1000 / 30 // cap ~30fps
const PHONE_QUERY = '(max-width: 767px)'
const TOKENS = ['emerald', 'globe-sphere', 'globe-line', 'globe-land', 'globe-night', 'globe-dot', 'globe-marker']

function describeOpen() {
  const open = openExchanges()
  if (open.length === 0) return 'None of the six major stock exchanges shown on the globe are open right now.'
  return `Stock exchanges open now: ${open.map(ex => ex.name).join(', ')}.`
}

export default function HomeGlobe({ className = '' }) {
  const theme = useTheme()
  const slotRef = useRef(null)
  const canvasRef = useRef(null)
  const apiRef = useRef(null)
  const [summary, setSummary] = useState('')

  useEffect(() => {
    const slot = slotRef.current
    const renderer = createGlobeRenderer(canvasRef.current)
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')

    const st = {
      lon: STILL_LON,
      last: 0,
      raf: 0,
      size: 0,
      visible: true,
      hasLand: false,
      hasColors: false,
      reduced: reducedQuery.matches,
    }

    function drawNow(time = performance.now()) {
      if (!st.hasLand || !st.hasColors || !st.size) return
      renderer.draw({
        centerLon: st.reduced ? STILL_LON : st.lon,
        tilt: TILT,
        time,
        pulses: !st.reduced,
      })
    }

    // ── Animation loop (≈30fps; paused off-screen, hidden or reduced) ──
    const shouldRun = () => st.visible && !document.hidden && !st.reduced && st.hasLand && st.hasColors
    function tick(now) {
      st.raf = 0
      if (!shouldRun()) return
      if (now - st.last >= FRAME_MS) {
        const dt = Math.min(now - st.last, 100)
        st.lon = (st.lon + (dt * 360) / PERIOD_MS) % 360
        st.last = now
        drawNow(now)
      }
      st.raf = requestAnimationFrame(tick)
    }
    function syncLoop() {
      if (shouldRun()) {
        if (!st.raf) {
          st.last = performance.now()
          st.raf = requestAnimationFrame(tick)
        }
      } else {
        if (st.raf) cancelAnimationFrame(st.raf)
        st.raf = 0
        drawNow()
      }
    }

    // ── Data (lazy: only the home page loads it) ──
    let cancelled = false
    Promise.all([
      import('topojson-client'),
      import('world-atlas/land-110m.json'),
      fetch('/data/globe-places.json').then(res => (res.ok ? res.json() : [])).catch(() => []),
    ]).then(([topojson, atlas, places]) => {
      if (cancelled) return
      const topology = atlas.default ?? atlas
      renderer.setLand(topojson.feature(topology, topology.objects.land))
      renderer.setPlaces(places, window.matchMedia(PHONE_QUERY).matches ? 800 : 3000)
      st.hasLand = true
      syncLoop()
    })

    function minuteUpdate() {
      const now = new Date()
      renderer.setNight(antisolarPoint(now))
      renderer.setExchanges(EXCHANGES.map(ex => ({ lon: ex.lon, lat: ex.lat, open: isExchangeOpen(ex, now) })))
      setSummary(describeOpen())
      if (!st.raf) drawNow()
    }
    const firstMinute = setTimeout(minuteUpdate, 0)
    const minuteTimer = setInterval(minuteUpdate, 60_000)

    const ro = new ResizeObserver(() => {
      const size = slot.clientWidth
      if (!size || Math.abs(size - st.size) < 0.5) return
      st.size = size
      renderer.resize(size, window.devicePixelRatio)
      drawNow()
    })
    ro.observe(slot)

    const io = new IntersectionObserver(entries => {
      st.visible = entries[entries.length - 1].isIntersecting
      syncLoop()
    })
    io.observe(slot)

    const onVisibility = () => syncLoop()
    const onReduced = () => {
      st.reduced = reducedQuery.matches
      syncLoop()
    }
    document.addEventListener('visibilitychange', onVisibility)
    reducedQuery.addEventListener('change', onReduced)

    apiRef.current = {
      setColors(colors) {
        renderer.setColors(colors)
        st.hasColors = true
        syncLoop()
        drawNow()
      },
    }

    return () => {
      cancelled = true
      cancelAnimationFrame(st.raf)
      clearTimeout(firstMinute)
      clearInterval(minuteTimer)
      ro.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      reducedQuery.removeEventListener('change', onReduced)
      apiRef.current = null
    }
  }, [])

  // Theme: re-read tokens whenever it changes.
  useEffect(() => {
    const t = readTokens(TOKENS)
    apiRef.current?.setColors({
      ink: theme === 'light',
      emerald: t.emerald,
      sphere: t['globe-sphere'],
      line: t['globe-line'],
      land: t['globe-land'],
      night: t['globe-night'],
      dot: t['globe-dot'],
      marker: t['globe-marker'],
    })
  }, [theme])

  return (
    <div ref={slotRef} className={`relative ${className}`}>
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 block w-full h-full" />
      <p className="sr-only">{summary}</p>
    </div>
  )
}
