'use client'

import { useEffect, useRef } from 'react'
import { createChart, LineSeries, HistogramSeries } from 'lightweight-charts'
import { calculateMACD } from '@/lib/indicators'
import { useChartTheme, chartOptions } from '@/lib/useChartTheme'

export default function MACDChart({ candles }) {
  const containerRef = useRef(null)
  const colors = useChartTheme()

  useEffect(() => {
    if (!colors || !containerRef.current || !candles || candles.length < 27) return

    const closes = candles.map(c => c.close)
    const macdValues = calculateMACD(closes)

    const offset = candles.length - macdValues.length
    const point = (v, i, key) => ({
      time: candles[offset + i].time,
      value: parseFloat(v[key]?.toFixed(4) ?? 0),
    })
    const macdLine = macdValues.map((v, i) => point(v, i, 'MACD'))
    const signalLine = macdValues.map((v, i) => point(v, i, 'signal'))
    const histogram = macdValues.map((v, i) => ({
      ...point(v, i, 'histogram'),
      color: v.histogram >= 0 ? colors.up : colors.down,
    }))

    const chart = createChart(containerRef.current, {
      ...chartOptions(colors),
      width: containerRef.current.clientWidth,
      height: 150,
    })

    chart.addSeries(HistogramSeries, { priceLineVisible: false }).setData(histogram)
    chart.addSeries(LineSeries, { color: colors.line, lineWidth: 2 }).setData(macdLine)
    chart.addSeries(LineSeries, { color: colors.down, lineWidth: 1 }).setData(signalLine)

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
