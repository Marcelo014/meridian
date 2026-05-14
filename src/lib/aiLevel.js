import { getSupabaseAdmin } from './supabase'
import { ensureProfile } from './profile'

// Centralized Anthropic model string. Change this in ONE place to upgrade
// every AI feature (briefing, chat, indicator, debrief) at once.
export const ANTHROPIC_MODEL = 'claude-opus-4-6'

const LEVEL_INSTRUCTIONS = {
  1: `Talk like a patient teacher to someone with no investing experience. Define every technical term the moment you use it. Use simple analogies (a stock is like a tiny piece of ownership in a business). Use short sentences. Be encouraging. Never assume background knowledge.`,
  2: `Talk to a curious beginner. Explain technical terms briefly the first time you use them. Use everyday analogies. Walk through reasoning step by step. Friendly and patient tone.`,
  3: `User knows the basics like price, volume, and market cap. Define less common terms (RSI, MACD, P/E) when you use them. Keep explanations grounded and clear.`,
  4: `User is comfortable with basics and recognizes most common terms. Give brief reminders for specialized vocabulary (Bollinger Bands, candlestick patterns). Conversational, not schoolteacher-y.`,
  5: `Default tone. User knows fundamentals and most technicals. Skip definitions of common terms. Get to the point quickly. Balance explanation and analysis.`,
  6: `User is experienced. Skip definitions of standard terms. Talk through analysis like you're explaining something to a colleague who's interested in the topic.`,
  7: `User trades regularly. Use technical jargon freely. Skip basics entirely. Focus on nuance, context, and trade-offs.`,
  8: `User is a sophisticated investor. Talk like a buy-side analyst writing to a colleague. Direct, informed, opinionated where the data supports it.`,
  9: `User is an expert. Communicate at the level of a sell-side research note. Dense, no hand-holding, assumes full vocabulary including derivatives, factor models, and risk metrics.`,
  10: `User wants peer-level analysis with no friction. Compress. Lead with the takeaway. Treat them as someone who could push back substantively. Opinions allowed, anchored to evidence.`,
}

export function getLevelInstruction(level) {
  const clamped = Math.max(1, Math.min(10, Math.round(level || 5)))
  return LEVEL_INSTRUCTIONS[clamped]
}

export async function getEffectiveLevel(clerkUserId, offset = 0) {
  if (!clerkUserId) return 5

  try {
    await ensureProfile(clerkUserId)
    const supabase = getSupabaseAdmin()

    const { data, error } = await supabase
      .from('profiles')
      .select('knowledge_level')
      .eq('clerk_user_id', clerkUserId)
      .single()

    if (error || !data) return 5

    const base = data.knowledge_level ?? 5
    const safeOffset = typeof offset === 'number' ? offset : 0
    const effective = base + safeOffset
    return Math.max(1, Math.min(10, Math.round(effective)))
  } catch (err) {
    console.error('getEffectiveLevel error:', err)
    return 5
  }
}