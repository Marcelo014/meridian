'use client'

import { useEffect, useRef } from 'react'
import { createChart, LineSeries, HistogramSeries } from 'lightweight-charts'
import { calculateMACD } from '@/lib/indicators'

export default function MACDChart({ candles }) {
  const containerRef = useRef(null)

  useEffect(() => {
    if (!containerRef.current || !candles || candles.length < 27) return

    const closes = candles.map(c => c.close)
    const macdValues = calculateMACD(closes)

    const offset = candles.length - macdValues.length
    const macdLine = macdValues.map((v, i) => ({
      time: candles[offset + i].time,
      value: parseFloat(v.MACD?.toFixed(4) ?? 0),
    }))
    const signalLine = macdValues.map((v, i) => ({
      time: candles[offset + i].time,
      value: parseFloat(v.signal?.toFixed(4) ?? 0),
    }))
    const histogram = macdValues.map((v, i) => ({
      time: candles[offset + i].time,
      value: parseFloat(v.histogram?.toFixed(4) ?? 0),
      color: v.histogram >= 0 ? '#4ade80' : '#f87171',
    }))

    const chart = createChart(containerRef.current, {
      layout: {
        background: { color: 'transparent' },
        textColor: '#71717a',
      },
      grid: {
        vertLines: { color: '#2a2a2a' },
        horzLines: { color: '#2a2a2a' },
      },
      rightPriceScale: { borderColor: '#2a2a2a' },
      timeScale: { borderColor: '#2a2a2a' },
      crosshair: {
        vertLine: { color: '#34d399' },
        horzLine: { color: '#34d399' },
      },
      width: containerRef.current.clientWidth,
      height: 150,
    })

    chart.addSeries(HistogramSeries, { priceLineVisible: false }).setData(histogram)
    chart.addSeries(LineSeries, { color: '#34d399', lineWidth: 2 }).setData(macdLine)
    chart.addSeries(LineSeries, { color: '#f87171', lineWidth: 1 }).setData(signalLine)

    chart.timeScale().fitContent()

    const observer = new ResizeObserver(() => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth })
      }
    })
    observer.observe(containerRef.current)

    return () => {
      observer.disconnect()
      chart.remove()
    }
  }, [candles])

  return <div ref={containerRef} />
}