'use client'

import { useEffect, useRef } from 'react'
import { createChart, LineSeries } from 'lightweight-charts'
import { calculateRSI } from '@/lib/indicators'
import { useChartTheme, chartOptions } from '@/lib/useChartTheme'

export default function RSIChart({ candles }) {
  const containerRef = useRef(null)
  const colors = useChartTheme()

  useEffect(() => {
    if (!colors || !containerRef.current || !candles || candles.length < 15) return

    const closes = candles.map(c => c.close)
    const rsiValues = calculateRSI(closes)

    // Align RSI values with candle timestamps
    const offset = candles.length - rsiValues.length
    const rsiData = rsiValues.map((value, i) => ({
      time: candles[offset + i].time,
      value: parseFloat(value.toFixed(2)),
    }))

    const chart = createChart(containerRef.current, {
      ...chartOptions(colors),
      width: containerRef.current.clientWidth,
      height: 150,
    })

    chart.addSeries(LineSeries, { color: colors.line, lineWidth: 2 }).setData(rsiData)

    // Overbought / oversold guides
    chart.addSeries(LineSeries, { color: colors.down, lineWidth: 1, lineStyle: 2, priceLineVisible: false, lastValueVisible: false })
      .setData(rsiData.map(d => ({ time: d.time, value: 70 })))
    chart.addSeries(LineSeries, { color: colors.up, lineWidth: 1, lineStyle: 2, priceLineVisible: false, lastValueVisible: false })
      .setData(rsiData.map(d => ({ time: d.time, value: 30 })))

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
  }, [candles, colors])

  return <div ref={containerRef} />
}
