import { alpacaDataFetch, alpacaTradingFetch } from '@/lib/alpaca'
import { isMockMarket, mockQuote } from '@/lib/mockMarket'

export const dynamic = 'force-dynamic'

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const ticker = searchParams.get('ticker')

  if (!ticker) {
    return Response.json({ error: 'Ticker is required' }, { status: 400 })
  }

  const upper = ticker.toUpperCase()

  if (isMockMarket()) {
    const quote = mockQuote(upper)
    if (!quote) return Response.json({ error: 'Ticker not found or unavailable' }, { status: 404 })
    return Response.json({ ...quote, sample: true })
  }

  try {
    const [snapshotRes, assetRes] = await Promise.all([
      alpacaDataFetch(`/v2/stocks/${upper}/snapshot?feed=iex`),
      alpacaTradingFetch(`/v2/assets/${upper}`),
    ])

    if (!snapshotRes.ok) {
      return Response.json({ error: 'Ticker not found or unavailable' }, { status: 404 })
    }

    const snapshot = await snapshotRes.json()
    const asset = assetRes.ok ? await assetRes.json() : {}

    // Snapshot shape:
    //   latestTrade: { p, s, t, ... }       - most recent IEX trade
    //   latestQuote: { ap, as, bp, bs, ... } - latest bid/ask
    //   minuteBar:   { o, h, l, c, v, t }   - most recent minute bar
    //   dailyBar:    { o, h, l, c, v, t }   - today's running daily bar
    //   prevDailyBar:{ o, h, l, c, v, t }   - previous trading day
    const latestTrade = snapshot.latestTrade
    const dailyBar = snapshot.dailyBar
    const prevDailyBar = snapshot.prevDailyBar
    const minuteBar = snapshot.minuteBar

    // Price priority: latest IEX trade (sub-second freshness) → daily bar close
    // (running today's close) → minute bar close → prev day close
    const price =
      latestTrade?.p ??
      dailyBar?.c ??
      minuteBar?.c ??
      prevDailyBar?.c ??
      null

    // Daily OHLCV — use today's bar if the session has any activity, else yesterday's
    const dayHasStarted = dailyBar && (dailyBar.o > 0 || dailyBar.v > 0)
    const sourceDay = dayHasStarted ? dailyBar : prevDailyBar

    return Response.json({
      ticker: upper,
      price,
      open: sourceDay?.o ?? null,
      high: sourceDay?.h ?? null,
      low: sourceDay?.l ?? null,
      volume: sourceDay?.v ?? null,
      previous_close: prevDailyBar?.c ?? null,
      company: asset?.name ?? null,
      currency: 'USD',
    })
  } catch (error) {
    console.error('Quote fetch error:', error)
    return Response.json({ error: 'Failed to fetch stock data' }, { status: 500 })
  }
}