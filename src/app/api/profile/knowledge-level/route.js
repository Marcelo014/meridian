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

    const { data, error } = await supabase
      .from('profiles')
      .select('knowledge_level, knowledge_level_set_explicitly')
      .eq('clerk_user_id', userId)
      .single()

    if (error) {
      return Response.json({ error: 'Failed to fetch knowledge level' }, { status: 500 })
    }

    return Response.json({
      knowledge_level: data.knowledge_level,
      set_explicitly: data.knowledge_level_set_explicitly,
    })
  } catch (err) {
    console.error('Knowledge level GET error:', err)
    return Response.json({ error: 'Failed to fetch knowledge level' }, { status: 500 })
  }
}

export async function PUT(request) {
  const { userId } = await auth()
  if (!userId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { knowledge_level, set_explicitly } = body || {}

    // Validate level is integer 1-10
    if (
      typeof knowledge_level !== 'number' ||
      !Number.isInteger(knowledge_level) ||
      knowledge_level < 1 ||
      knowledge_level > 10
    ) {
      return Response.json({ error: 'Invalid knowledge_level — must be integer 1-10' }, { status: 400 })
    }

    if (typeof set_explicitly !== 'boolean') {
      return Response.json({ error: 'Invalid set_explicitly' }, { status: 400 })
    }

    await ensureProfile(userId)
    const supabase = getSupabaseAdmin()

    const { error } = await supabase
      .from('profiles')
      .update({
        knowledge_level,
        knowledge_level_set_explicitly: set_explicitly,
      })
      .eq('clerk_user_id', userId)

    if (error) {
      return Response.json({ error: 'Failed to update knowledge level' }, { status: 500 })
    }

    return Response.json({ success: true, knowledge_level, set_explicitly })
  } catch (err) {
    console.error('Knowledge level PUT error:', err)
    return Response.json({ error: 'Failed to update knowledge level' }, { status: 500 })
  }
}