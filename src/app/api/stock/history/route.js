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

  const fromStr = from.toISOString().split('T')[0]
  const toStr = today.toISOString().split('T')[0]

  try {
    const res = await fetch(
      `https://api.polygon.io/v2/aggs/ticker/${ticker.toUpperCase()}/range/1/day/${fromStr}/${toStr}?adjusted=true&sort=asc&apiKey=${process.env.POLYGON_API_KEY}`
    )
    const data = await res.json()

    const candles = (data.results || []).map(bar => ({
      time: new Date(bar.t).toISOString().split('T')[0],
      open: bar.o,
      high: bar.h,
      low: bar.l,
      close: bar.c,
    }))

    return Response.json({ ticker: ticker.toUpperCase(), candles })
  } catch (error) {
    return Response.json({ error: 'Failed to fetch history' }, { status: 500 })
  }
}