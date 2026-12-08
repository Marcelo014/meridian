import { alpacaDataFetch } from '@/lib/alpaca'
import { isMockMarket, mockCandles } from '@/lib/mockMarket'

export const dynamic = 'force-dynamic'

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const ticker = searchParams.get('ticker')
  const range = searchParams.get('range') || '1M'

  if (!ticker) {
    return Response.json({ error: 'Ticker is required' }, { status: 400 })
  }

  const today = new Date()
  const from = new Date()

  if (range === '1W') from.setDate(today.getDate() - 7)
  else if (range === '1M') from.setMonth(today.getMonth() - 1)
  else if (range === '3M') from.setMonth(today.getMonth() - 3)
  else if (range === '1Y') from.setFullYear(today.getFullYear() - 1)

  // Alpaca free tier won't return bars within the last 15 minutes on SIP feed,
  // but we use IEX which is fine. Still, give a small buffer just in case.
  const endTime = new Date(today.getTime() - 60 * 1000)

  if (isMockMarket()) {
    const candles = mockCandles(ticker.toUpperCase(), from)
    if (!candles) return Response.json({ error: 'Ticker not found or unavailable' }, { status: 404 })
    return Response.json({ ticker: ticker.toUpperCase(), candles, sample: true })
  }

  const startISO = from.toISOString()
  const endISO = endTime.toISOString()

  try {
    const res = await alpacaDataFetch(
      `/v2/stocks/${ticker.toUpperCase()}/bars?timeframe=1Day&start=${encodeURIComponent(startISO)}&end=${encodeURIComponent(endISO)}&feed=iex&limit=1000&adjustment=split`
    )

    if (!res.ok) {
      return Response.json({ error: 'Ticker not found or unavailable' }, { status: 404 })
    }

    const data = await res.json()
    const bars = data.bars || []

    const candles = bars.map(bar => ({
      time: bar.t.split('T')[0], // already ISO, take just the date
      open: bar.o,
      high: bar.h,
      low: bar.l,
      close: bar.c,
    }))

    return Response.json({ ticker: ticker.toUpperCase(), candles })
  } catch (error) {
    console.error('History fetch error:', error)
    return Response.json({ error: 'Failed to fetch history' }, { status: 500 })
  }
}