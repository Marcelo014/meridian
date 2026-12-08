import { auth } from '@clerk/nextjs/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { ensureProfile } from '@/lib/profile'
import { alpacaDataFetch } from '@/lib/alpaca'
import { isMockMarket, mockBatchQuote } from '@/lib/mockMarket'

export const dynamic = 'force-dynamic'

async function fetchAlpacaQuote(ticker) {
  if (isMockMarket()) {
    const { price, change_percent } = mockBatchQuote(ticker)
    return { ticker, price, change: change_percent }
  }
  try {
    const res = await alpacaDataFetch(`/v2/stocks/${ticker}/snapshot?feed=iex`)
    if (!res.ok) return { ticker, price: null, change: null }

    const snapshot = await res.json()
    const t = snapshot
    const latestTrade = t.latestTrade
    const dailyBar = t.dailyBar
    const minuteBar = t.minuteBar
    const prevDailyBar = t.prevDailyBar

    const price =
      latestTrade?.p ??
      dailyBar?.c ??
      minuteBar?.c ??
      prevDailyBar?.c ??
      null

    // Daily change % based on today's open vs current price
    const dayHasStarted = dailyBar && (dailyBar.o > 0 || dailyBar.v > 0)
    const openPrice = dayHasStarted ? dailyBar?.o : prevDailyBar?.c
    const change = price != null && openPrice
      ? parseFloat((((price - openPrice) / openPrice) * 100).toFixed(2))
      : null

    return { ticker, price, change }
  } catch {
    return { ticker, price: null, change: null }
  }
}

export async function GET() {
  const { userId } = await auth()
  if (!userId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    await ensureProfile(userId)
    const supabase = getSupabaseAdmin()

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

    const tickers = items.map(item => item.ticker)
    const results = await Promise.all(tickers.map(fetchAlpacaQuote))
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

    if (error && error.code !== '23505') {
      return Response.json({ error: 'Failed to add ticker' }, { status: 500 })
    }

    return Response.json({ success: true, ticker })
  } catch (error) {
    console.error('Watchlist POST error:', error)
    return Response.json({ error: 'Failed to add ticker' }, { status: 500 })
  }
}