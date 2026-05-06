import { auth } from '@clerk/nextjs/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { ensureProfile } from '@/lib/profile'

export async function GET() {
  const { userId } = await auth()
  if (!userId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    await ensureProfile(userId)
    const supabase = getSupabaseAdmin()

    // Get user's watchlist tickers from Supabase
    const { data: items, error } = await supabase
      .from('watchlist_items')
      .select('ticker')
      .eq('clerk_user_id', userId)
      .order('created_at', { ascending: true })

    if (error) {
      return Response.json({ error: 'Failed to fetch watchlist' }, { status: 500 })
    }

    if (!items || items.length === 0) {
      return Response.json({ watchlist: [] })
    }

    // Fetch live prices for each ticker from Polygon
    const tickers = items.map(item => item.ticker)
    const results = await Promise.all(
      tickers.map(async (ticker) => {
        try {
          const res = await fetch(
            `https://api.polygon.io/v2/aggs/ticker/${ticker}/prev?apiKey=${process.env.POLYGON_API_KEY}`
          )
          if (!res.ok) {
            return { ticker, price: null, change: null }
          }
          const data = await res.json()
          const result = data.results?.[0]
          return {
            ticker,
            price: result?.c ?? null,
            change: result?.c && result?.o
              ? parseFloat((((result.c - result.o) / result.o) * 100).toFixed(2))
              : null,
          }
        } catch {
          return { ticker, price: null, change: null }
        }
      })
    )

    return Response.json({ watchlist: results })
  } catch (error) {
    console.error('Watchlist GET error:', error)
    return Response.json({ error: 'Failed to fetch watchlist' }, { status: 500 })
  }
}

export async function POST(request) {
  const { userId } = await auth()
  if (!userId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const ticker = body?.ticker?.toString().toUpperCase().trim()

    if (!ticker || !/^[A-Z.]{1,10}$/.test(ticker)) {
      return Response.json({ error: 'Invalid ticker' }, { status: 400 })
    }

    await ensureProfile(userId)
    const supabase = getSupabaseAdmin()

    const { error } = await supabase
      .from('watchlist_items')
      .insert({ clerk_user_id: userId, ticker })

    // Postgres unique violation (already in watchlist) → treat as success
    if (error && error.code !== '23505') {
      return Response.json({ error: 'Failed to add ticker' }, { status: 500 })
    }

    return Response.json({ success: true, ticker })
  } catch (error) {
    console.error('Watchlist POST error:', error)
    return Response.json({ error: 'Failed to add ticker' }, { status: 500 })
  }
}