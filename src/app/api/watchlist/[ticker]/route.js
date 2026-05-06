import { auth } from '@clerk/nextjs/server'
import { getSupabaseAdmin } from '@/lib/supabase'

export async function DELETE(request, { params }) {
  const { userId } = await auth()
  if (!userId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { ticker: rawTicker } = await params
    const ticker = rawTicker?.toString().toUpperCase().trim()

    if (!ticker || !/^[A-Z.]{1,10}$/.test(ticker)) {
      return Response.json({ error: 'Invalid ticker' }, { status: 400 })
    }

    const supabase = getSupabaseAdmin()
    const { error } = await supabase
      .from('watchlist_items')
      .delete()
      .eq('clerk_user_id', userId)
      .eq('ticker', ticker)

    if (error) {
      return Response.json({ error: 'Failed to remove ticker' }, { status: 500 })
    }

    return Response.json({ success: true })
  } catch (error) {
    console.error('Watchlist DELETE error:', error)
    return Response.json({ error: 'Failed to remove ticker' }, { status: 500 })
  }
}