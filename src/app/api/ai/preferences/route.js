import { auth } from '@clerk/nextjs/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { ensureProfile } from '@/lib/profile'

const CAPABILITY_KEYS = [
  'briefing', 'indicators', 'news', 'chat',
  'glossary', 'debrief', 'observer', 'adaptive',
]

export async function GET() {
  const { userId } = await auth()
  if (!userId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    await ensureProfile(userId)
    const supabase = getSupabaseAdmin()

    const { data, error } = await supabase
      .from('ai_preferences')
      .select('master_on, briefing, indicators, news, chat, glossary, debrief, observer, adaptive')
      .eq('clerk_user_id', userId)
      .single()

    if (error) {
      return Response.json({ error: 'Failed to fetch preferences' }, { status: 500 })
    }

    return Response.json({
      master_on: data.master_on,
      capabilities: {
        briefing: data.briefing,
        indicators: data.indicators,
        news: data.news,
        chat: data.chat,
        glossary: data.glossary,
        debrief: data.debrief,
        observer: data.observer,
        adaptive: data.adaptive,
      },
    })
  } catch (err) {
    console.error('AI prefs GET error:', err)
    return Response.json({ error: 'Failed to fetch preferences' }, { status: 500 })
  }
}

export async function PUT(request) {
  const { userId } = await auth()
  if (!userId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { master_on, capabilities } = body || {}

    // Validate types — be strict, return 400 on bad input
    if (typeof master_on !== 'boolean') {
      return Response.json({ error: 'Invalid master_on' }, { status: 400 })
    }
    if (!capabilities || typeof capabilities !== 'object') {
      return Response.json({ error: 'Invalid capabilities' }, { status: 400 })
    }
    for (const key of CAPABILITY_KEYS) {
      if (typeof capabilities[key] !== 'boolean') {
        return Response.json({ error: `Invalid capability: ${key}` }, { status: 400 })
      }
    }

    await ensureProfile(userId)
    const supabase = getSupabaseAdmin()

    const { error } = await supabase
      .from('ai_preferences')
      .update({
        master_on,
        briefing: capabilities.briefing,
        indicators: capabilities.indicators,
        news: capabilities.news,
        chat: capabilities.chat,
        glossary: capabilities.glossary,
        debrief: capabilities.debrief,
        observer: capabilities.observer,
        adaptive: capabilities.adaptive,
      })
      .eq('clerk_user_id', userId)

    if (error) {
      return Response.json({ error: 'Failed to update preferences' }, { status: 500 })
    }

    return Response.json({ success: true })
  } catch (err) {
    console.error('AI prefs PUT error:', err)
    return Response.json({ error: 'Failed to update preferences' }, { status: 500 })
  }
}