'use client'

import { useEffect, useRef, useState } from 'react'
import { createChart, CandlestickSeries } from 'lightweight-charts'
import { useChartTheme, chartOptions } from '@/lib/useChartTheme'

const RANGES = ['1W', '1M', '3M', '1Y']
const DEFAULT_RANGE = '3M' // the page preloads this range

function seriesColors(c) {
  return {
    upColor: c.up,
    downColor: c.down,
    borderUpColor: c.up,
    borderDownColor: c.down,
    wickUpColor: c.up,
    wickDownColor: c.down,
  }
}

export default function PriceChart({ ticker, candles: initialCandles }) {
  const chartContainerRef = useRef(null)
  const chartRef = useRef(null)
  const seriesRef = useRef(null)
  const [range, setRange] = useState(DEFAULT_RANGE)
  const [loading, setLoading] = useState(false)
  const colors = useChartTheme()

  // Initialize chart once
  useEffect(() => {
    if (!chartContainerRef.current) return

    const chart = createChart(chartContainerRef.current, {
      width: chartContainerRef.current.clientWidth,
      height: 360,
      timeScale: { timeVisible: true },
    })
    const series = chart.addSeries(CandlestickSeries, {})

    chartRef.current = chart
    seriesRef.current = series

    const observer = new ResizeObserver(() => {
      if (chartContainerRef.current) {
        chart.applyOptions({ width: chartContainerRef.current.clientWidth })
      }
    })
    observer.observe(chartContainerRef.current)

    return () => {
      observer.disconnect()
      chart.remove()
      chartRef.current = null
      seriesRef.current = null
    }
  }, [])

  // Follow the theme
  useEffect(() => {
    if (!colors || !chartRef.current) return
    chartRef.current.applyOptions(chartOptions(colors))
    seriesRef.current.applyOptions(seriesColors(colors))
  }, [colors])

  // Show the preloaded candles for the default range; fetch any other range.
  // (Previously 3M returned early, so switching back to it never refetched.)
  useEffect(() => {
    if (!seriesRef.current) return

    if (range === DEFAULT_RANGE && initialCandles?.length) {
      seriesRef.current.setData(initialCandles)
      chartRef.current.timeScale().fitContent()
      return
    }

    let cancelled = false
    async function fetchHistory() {
      setLoading(true)
      try {
        const res = await fetch(`/api/stock/history?ticker=${ticker}&range=${range}`)
        const data = await res.json()
        if (cancelled || !seriesRef.current) return
        if (data.candles?.length) {
          seriesRef.current.setData(data.candles)
          chartRef.current.timeScale().fitContent()
        }
      } catch (err) {
        console.error('Chart fetch error:', err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    const delay = setTimeout(fetchHistory, 250)
    return () => {
      cancelled = true
      clearTimeout(delay)
    }
  }, [ticker, range, initialCandles])

  return (
    <section className="rounded-xl p-4 mb-6" aria-label="Price chart"
      style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>

      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="label-caps">Price chart</h2>
        <div className="flex gap-1" role="group" aria-label="Chart range">
          {RANGES.map(r => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              aria-pressed={range === r}
              className="px-3 py-1 rounded-md text-xs font-mono font-semibold"
              style={{
                background: range === r ? 'var(--emerald)' : 'var(--bg)',
                color: range === r ? 'var(--on-emerald)' : 'var(--muted)',
                border: '1px solid var(--border)',
              }}>
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center z-10 rounded-lg"
            style={{ background: 'var(--surface)' }}>
            <p className="text-sm" style={{ color: 'var(--muted)' }}>Loading chart…</p>
          </div>
        )}
        <div ref={chartContainerRef} />
      </div>
    </section>
  )
}
