'use client'

import { useEffect, useRef } from 'react'
import { createChart, LineSeries } from 'lightweight-charts'
import { calculateRSI } from '@/lib/indicators'

export default function RSIChart({ candles }) {
  const containerRef = useRef(null)
  const chartRef = useRef(null)

  useEffect(() => {
    if (!containerRef.current || !candles || candles.length < 15) return

    const closes = candles.map(c => c.close)
    const rsiValues = calculateRSI(closes)

    // Align RSI values with candle timestamps
    const offset = candles.length - rsiValues.length
    const rsiData = rsiValues.map((value, i) => ({
      time: candles[offset + i].time,
      value: parseFloat(value.toFixed(2)),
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

    const series = chart.addSeries(LineSeries, {
      color: '#34d399',
      lineWidth: 2,
    })

    series.setData(rsiData)

    // Overbought/oversold lines
    const overbought = chart.addSeries(LineSeries, {
      color: '#f87171',
      lineWidth: 1,
      lineStyle: 2,
    })
    const oversold = chart.addSeries(LineSeries, {
      color: '#4ade80',
      lineWidth: 1,
      lineStyle: 2,
    })

    overbought.setData(rsiData.map(d => ({ time: d.time, value: 70 })))
    oversold.setData(rsiData.map(d => ({ time: d.time, value: 30 })))

    chart.timeScale().fitContent()
    chartRef.current = chart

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