import { alpacaDataFetch, alpacaTradingFetch } from '@/lib/alpaca'
import { isMockMarket, mockDetails } from '@/lib/mockMarket'

export const dynamic = 'force-dynamic'

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const ticker = searchParams.get('ticker')

  if (!ticker) {
    return Response.json({ error: 'Ticker is required' }, { status: 400 })
  }

  const upper = ticker.toUpperCase()

  if (isMockMarket()) {
    const details = mockDetails(upper)
    if (!details) return Response.json({ error: 'Ticker not found or unavailable' }, { status: 404 })
    return Response.json({ ...details, sample: true })
  }

  // Compute 52-week range from daily bars
  const today = new Date()
  const oneYearAgo = new Date()
  oneYearAgo.setFullYear(today.getFullYear() - 1)
  const endTime = new Date(today.getTime() - 60 * 1000)

  try {
    const [assetRes, barsRes] = await Promise.all([
      alpacaTradingFetch(`/v2/assets/${upper}`),
      alpacaDataFetch(
        `/v2/stocks/${upper}/bars?timeframe=1Day&start=${encodeURIComponent(oneYearAgo.toISOString())}&end=${encodeURIComponent(endTime.toISOString())}&feed=iex&limit=400&adjustment=split`
      ),
    ])

    const asset = assetRes.ok ? await assetRes.json() : {}
    const barsData = barsRes.ok ? await barsRes.json() : { bars: [] }
    const bars = barsData.bars || []

    // 52-week high/low from daily bar highs/lows (more accurate than close-only)
    const highs = bars.map(b => b.h).filter(v => typeof v === 'number')
    const lows = bars.map(b => b.l).filter(v => typeof v === 'number')
    const week52High = highs.length ? Math.max(...highs) : null
    const week52Low = lows.length ? Math.min(...lows) : null

    return Response.json({
      name: asset?.name ?? null,
      exchange: asset?.exchange ?? null,
      week_52_high: week52High,
      week_52_low: week52Low,
    })
  } catch (error) {
    console.error('Details fetch error:', error)
    return Response.json({ error: 'Failed to fetch details' }, { status: 500 })
  }
}