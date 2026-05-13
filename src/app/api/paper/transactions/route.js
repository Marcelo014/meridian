import { auth } from '@clerk/nextjs/server'
import { getSupabaseAdmin } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

export async function GET(req) {
  const { userId } = await auth()
  if (!userId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const limit = Math.min(Number(searchParams.get('limit')) || 50, 200)
  const offset = Math.max(Number(searchParams.get('offset')) || 0, 0)

  const supabase = getSupabaseAdmin()

  const { count, error: countErr } = await supabase
    .from('paper_transactions')
    .select('*', { count: 'exact', head: true })
    .eq('clerk_user_id', userId)

  if (countErr) {
    return Response.json({ error: 'Failed to count transactions' }, { status: 500 })
  }

  const { data, error } = await supabase
    .from('paper_transactions')
    .select('*')
    .eq('clerk_user_id', userId)
    .order('executed_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (error) {
    return Response.json({ error: 'Failed to fetch transactions' }, { status: 500 })
  }

  const transactions = (data || []).map((t) => ({
    id: t.id,
    ticker: t.ticker,
    action: t.action,
    shares: Number(t.shares),
    price: Number(t.price),
    total: Number(t.total),
    executed_at: t.executed_at,
    indicators: {
      rsi: t.rsi_at_trade != null ? Number(t.rsi_at_trade) : null,
      macd_line: t.macd_at_trade != null ? Number(t.macd_at_trade) : null,
      macd_signal: t.macd_signal_at_trade != null ? Number(t.macd_signal_at_trade) : null,
      macd_histogram: t.macd_histogram_at_trade != null ? Number(t.macd_histogram_at_trade) : null,
    },
    avg_buy_price_at_sale: t.avg_buy_price_at_sale != null ? Number(t.avg_buy_price_at_sale) : null,
    realized_pl: t.realized_pl != null ? Number(t.realized_pl) : null,
  }))

  return Response.json({
    transactions,
    total_count: count || 0,
    limit,
    offset,
  })
}