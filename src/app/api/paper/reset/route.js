import { auth } from '@clerk/nextjs/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { ensureProfile } from '@/lib/profile'

export const dynamic = 'force-dynamic'

export async function POST() {
  const { userId } = await auth()
  if (!userId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  await ensureProfile(userId)
  const supabase = getSupabaseAdmin()

  const { data: profile, error: profileErr } = await supabase
    .from('profiles')
    .select('starting_cash')
    .eq('clerk_user_id', userId)
    .single()

  if (profileErr || !profile) {
    return Response.json({ error: 'Profile not found' }, { status: 500 })
  }

  const startingCash = Number(profile.starting_cash)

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

  const { error: cashErr } = await supabase
    .from('profiles')
    .update({ cash_balance: startingCash, updated_at: new Date().toISOString() })
    .eq('clerk_user_id', userId)

  if (cashErr) {
    return Response.json({ error: 'Failed to reset cash' }, { status: 500 })
  }

  return Response.json({
    success: true,
    cash_balance: startingCash,
  })
}