import { alpacaDataFetch } from '@/lib/alpaca'
import { isMockMarket, mockBatchQuote } from '@/lib/mockMarket'

export const dynamic = 'force-dynamic'

export async function GET(req) {
  const { searchParams } = new URL(req.url)
  const symbolsParam = searchParams.get('symbols')

  if (!symbolsParam) {
    return Response.json({ error: 'Missing symbols parameter' }, { status: 400 })
  }

  // Parse, dedupe, uppercase, filter empty
  const symbols = [...new Set(
    symbolsParam
      .split(',')
      .map(s => s.trim().toUpperCase())
      .filter(Boolean)
  )]

  if (symbols.length === 0) {
    return Response.json({ quotes: {} })
  }

  if (symbols.length > 100) {
    return Response.json({ error: 'Too many symbols (max 100)' }, { status: 400 })
  }

  if (isMockMarket()) {
    const quotes = Object.fromEntries(symbols.map(s => [s, mockBatchQuote(s)]))
    return Response.json({ quotes, sample: true })
  }

  try {
    const path = `/v2/stocks/snapshots?symbols=${symbols.join(',')}&feed=iex`
    const res = await alpacaDataFetch(path)

    if (!res.ok) {
      return Response.json({ error: 'Alpaca request failed', status: res.status }, { status: 502 })
    }

    const data = await res.json()
    const quotes = {}

    for (const symbol of symbols) {
      const snap = data?.[symbol]
      if (!snap) {
        quotes[symbol] = { price: null, open: null, change_percent: null }
        continue
      }

      // Same fallback chain as the single-quote route
      const price =
        snap.latestTrade?.p ??
        snap.dailyBar?.c ??
        snap.minuteBar?.c ??
        snap.prevDailyBar?.c ??
        null

      const open = snap.dailyBar?.o ?? null

      const changePercent =
        price != null && open != null && open !== 0
          ? parseFloat((((price - open) / open) * 100).toFixed(2))
          : null

      quotes[symbol] = {
        price,
        open,
        change_percent: changePercent,
      }
    }

    return Response.json({ quotes })
  } catch (err) {
    return Response.json({ error: err.message || 'Unknown error' }, { status: 500 })
  }
}