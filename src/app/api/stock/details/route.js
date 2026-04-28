export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const ticker = searchParams.get('ticker')

  if (!ticker) {
    return Response.json({ error: 'Ticker is required' }, { status: 400 })
  }

  try {
    const [detailsRes, financialsRes] = await Promise.all([
      fetch(`https://api.polygon.io/v3/reference/tickers/${ticker.toUpperCase()}?apiKey=${process.env.POLYGON_API_KEY}`),
      fetch(`https://api.polygon.io/v2/aggs/ticker/${ticker.toUpperCase()}/range/1/day/${getOneYearAgo()}/${getToday()}?adjusted=true&sort=asc&apiKey=${process.env.POLYGON_API_KEY}`)
    ])

    const detailsData = await detailsRes.json()
    const financialsData = await financialsRes.json()

    const details = detailsData.results
    const bars = financialsData.results || []
    const prices = bars.map(b => b.c)
    const week52High = prices.length ? Math.max(...prices) : null
    const week52Low = prices.length ? Math.min(...prices) : null

    return Response.json({
      market_cap: details?.market_cap ?? null,
      pe_ratio: details?.weighted_shares_outstanding ?? null,
      week_52_high: week52High,
      week_52_low: week52Low,
      dividend_yield: details?.dividend_yield ?? null,
      beta: details?.beta ?? null,
    })

  } catch (error) {
    return Response.json({ error: 'Failed to fetch details' }, { status: 500 })
  }
}

function getToday() {
  return new Date().toISOString().split('T')[0]
}

function getOneYearAgo() {
  const d = new Date()
  d.setFullYear(d.getFullYear() - 1)
  return d.toISOString().split('T')[0]
}