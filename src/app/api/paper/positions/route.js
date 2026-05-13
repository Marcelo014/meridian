import { auth } from '@clerk/nextjs/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { ensureProfile } from '@/lib/profile'

export const dynamic = 'force-dynamic'

export async function GET() {
  const { userId } = await auth()
  if (!userId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  await ensureProfile(userId)
  const supabase = getSupabaseAdmin()

  const { data: profile, error: profileErr } = await supabase
    .from('profiles')
    .select('cash_balance, starting_cash')
    .eq('clerk_user_id', userId)
    .single()

  if (profileErr || !profile) {
    return Response.json({ error: 'Profile not found' }, { status: 500 })
  }

  const { data: positions, error: posErr } = await supabase
    .from('paper_positions')
    .select('ticker, shares, avg_buy_price')
    .eq('clerk_user_id', userId)
    .order('created_at', { ascending: true })

  if (posErr) {
    return Response.json({ error: 'Failed to fetch positions' }, { status: 500 })
  }

  const formatted = (positions || []).map((p) => {
    const shares = Number(p.shares)
    const avgBuy = Number(p.avg_buy_price)
    return {
      ticker: p.ticker,
      shares,
      avg_buy_price: avgBuy,
      cost_basis: shares * avgBuy,
    }
  })

  return Response.json({
    positions: formatted,
    cash_balance: Number(profile.cash_balance),
    starting_cash: Number(profile.starting_cash),
  })
}