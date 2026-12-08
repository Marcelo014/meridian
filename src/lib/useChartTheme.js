'use client'

import { useMemo } from 'react'
import { useTheme, readTokens } from './theme'

const TOKENS = ['emerald', 'up', 'down', 'border', 'muted', 'text']

/**
 * Resolved token colours for lightweight-charts (which draws to canvas
 * and can't read CSS variables). Recomputed when the theme changes.
 */
export function useChartTheme() {
  const theme = useTheme()
  return useMemo(() => {
    if (typeof document === 'undefined') return null
    const t = readTokens(TOKENS)
    return {
      theme,
      line: t.emerald,
      up: t.up,
      down: t.down,
      grid: t.border,
      text: t.muted,
      layout: {
        background: { color: 'transparent' },
        textColor: t.muted,
        fontFamily: getComputedStyle(document.body).getPropertyValue('--font-plex-mono') || 'monospace',
      },
      grid_: { vertLines: { color: t.border }, horzLines: { color: t.border } },
      crosshair: { vertLine: { color: t.emerald, labelBackgroundColor: t.emerald }, horzLine: { color: t.emerald, labelBackgroundColor: t.emerald } },
    }
  }, [theme])
}

/** Chart-level options for a resolved chart theme. */
export function chartOptions(c) {
  return {
    layout: c.layout,
    grid: c.grid_,
    crosshair: c.crosshair,
    rightPriceScale: { borderColor: c.grid },
    timeScale: { borderColor: c.grid },
  }
}
