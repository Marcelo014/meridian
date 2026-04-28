export async function GET() {
  const tickers = ['AAPL', 'TSLA', 'NVDA', 'MSFT']

  try {
    const results = await Promise.all(
      tickers.map(async (ticker) => {
        const res = await fetch(
          `https://api.polygon.io/v2/aggs/ticker/${ticker}/prev?apiKey=${process.env.POLYGON_API_KEY}`
        )
        const data = await res.json()
        const result = data.results?.[0]

        return {
          ticker,
          price: result?.c ?? null,
          change: result?.c && result?.o
            ? parseFloat((((result.c - result.o) / result.o) * 100).toFixed(2))
            : null,
        }
      })
    )

    return Response.json({ watchlist: results })
  } catch (error) {
    return Response.json({ error: 'Failed to fetch watchlist' }, { status: 500 })
  }
}