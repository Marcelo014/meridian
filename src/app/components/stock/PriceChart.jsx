'use client'

import { useEffect, useRef, useState } from 'react'
import { createChart, CandlestickSeries } from 'lightweight-charts'

const RANGES = ['1W', '1M', '3M', '1Y']

export default function PriceChart({ ticker }) {
  const chartContainerRef = useRef(null)
  const chartRef = useRef(null)
  const seriesRef = useRef(null)
  const [range, setRange] = useState('1M')
  const [loading, setLoading] = useState(true)

  // Initialize chart once
  useEffect(() => {
    if (!chartContainerRef.current) return

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { color: 'transparent' },
        textColor: '#71717a',
      },
      grid: {
        vertLines: { color: '#2a2a2a' },
        horzLines: { color: '#2a2a2a' },
      },
      crosshair: {
        vertLine: { color: '#34d399' },
        horzLine: { color: '#34d399' },
      },
      rightPriceScale: {
        borderColor: '#2a2a2a',
      },
      timeScale: {
        borderColor: '#2a2a2a',
        timeVisible: true,
      },
      width: chartContainerRef.current.clientWidth,
      height: 400,
    })

    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#4ade80',
      downColor: '#f87171',
      borderUpColor: '#4ade80',
      borderDownColor: '#f87171',
      wickUpColor: '#4ade80',
      wickDownColor: '#f87171',
    })

    chartRef.current = chart
    seriesRef.current = series

    // Resize observer
    const observer = new ResizeObserver(() => {
      if (chartContainerRef.current) {
        chart.applyOptions({ width: chartContainerRef.current.clientWidth })
      }
    })
    observer.observe(chartContainerRef.current)

    return () => {
      observer.disconnect()
      chart.remove()
    }
  }, [])

  // Fetch data when ticker or range changes
  useEffect(() => {
    if (!seriesRef.current) return
    let cancelled = false

    async function fetchHistory() {
      setLoading(true)
      try {
        const res = await fetch(`/api/stock/history?ticker=${ticker}&range=${range}`)
        const data = await res.json()
        if (cancelled) return
        if (data.candles && data.candles.length > 0) {
          seriesRef.current.setData(data.candles)
          chartRef.current.timeScale().fitContent()
        }
      } catch (err) {
        console.error('Chart fetch error:', err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    const delay = setTimeout(fetchHistory, 400)
    return () => {
      cancelled = true
      clearTimeout(delay)
    }
  }, [ticker, range])

  return (
    <div className="rounded-xl p-4 mb-6"
      style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>

      {/* Range toggles */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm font-semibold" style={{ color: 'var(--text-muted)' }}>
          Price Chart
        </p>
        <div className="flex gap-1">
          {RANGES.map(r => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className="px-3 py-1 rounded-lg text-xs font-semibold"
              style={{
                background: range === r ? 'var(--accent)' : 'var(--background)',
                color: range === r ? '#0e0e0e' : 'var(--text-muted)',
                border: '1px solid var(--border)'
              }}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Chart */}
      <div className="relative">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center z-10 rounded-lg"
            style={{ background: 'var(--surface)' }}>
            <p style={{ color: 'var(--text-muted)' }}>Loading chart...</p>
          </div>
        )}
        <div ref={chartContainerRef} />
      </div>
    </div>
  )
}