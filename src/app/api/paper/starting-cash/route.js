import { auth } from '@clerk/nextjs/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { ensureProfile } from '@/lib/profile'

export const dynamic = 'force-dynamic'

const MIN_CASH = 1000
const MAX_CASH = 1_000_000_000

export async function PUT(req) {
  const { userId } = await auth()
  if (!userId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body
  try {
    body = await req.json()
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const startingCash = Number(body?.starting_cash)

  if (!Number.isFinite(startingCash) || startingCash < MIN_CASH || startingCash > MAX_CASH) {
    return Response.json(
      { error: `Starting cash must be between $${MIN_CASH} and $${MAX_CASH.toLocaleString()}` },
      { status: 400 }
    )
  }

  await ensureProfile(userId)
  const supabase = getSupabaseAdmin()

  const { error: posErr } = await supabase
    .from('paper_positions')
    .delete()
    .eq('clerk_user_id', userId)

  if (posErr) {
    return Response.json({ error: 'Failed to delete positions' }, { status: 500 })
  }

  const { error: txErr } = await supabase
    .from('paper_transactions')
    .delete()
    .eq('clerk_user_id', userId)

  if (txErr) {
    return Response.json({ error: 'Failed to delete transactions' }, { status: 500 })
  }

  const { error: updateErr } = await supabase
    .from('profiles')
    .update({
      starting_cash: startingCash,
      cash_balance: startingCash,
      updated_at: new Date().toISOString(),
    })
    .eq('clerk_user_id', userId)

  if (updateErr) {
    return Response.json({ error: 'Failed to update starting cash' }, { status: 500 })
  }

  return Response.json({
    success: true,
    starting_cash: startingCash,
    cash_balance: startingCash,
  })
}