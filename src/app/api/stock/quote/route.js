export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const ticker = searchParams.get('ticker')

  if (!ticker) {
    return Response.json({ error: 'Ticker is required' }, { status: 400 })
  }

  try {
    const [quoteRes, detailsRes] = await Promise.all([
      fetch(`https://api.polygon.io/v2/aggs/ticker/${ticker.toUpperCase()}/prev?apiKey=${process.env.POLYGON_API_KEY}`),
      fetch(`https://api.polygon.io/v3/reference/tickers/${ticker.toUpperCase()}?apiKey=${process.env.POLYGON_API_KEY}`)
    ])

    const quoteData = await quoteRes.json()
    const detailsData = await detailsRes.json()

    const result = quoteData.results?.[0]

    return Response.json({
      ticker: ticker.toUpperCase(),
      price: result?.c,          // closing price
      open: result?.o,           // open
      high: result?.h,           // high
      low: result?.l,            // low
      volume: result?.v,         // volume
      company: detailsData.results?.name,
      currency: detailsData.results?.currency_name,
    })

  } catch (error) {
    return Response.json({ error: 'Failed to fetch stock data' }, { status: 500 })
  }
}