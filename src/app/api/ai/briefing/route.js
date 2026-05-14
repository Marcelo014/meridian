import { auth } from '@clerk/nextjs/server'
import { getEffectiveLevel, getLevelInstruction, ANTHROPIC_MODEL } from '@/lib/aiLevel'

export async function POST(request) {
  const { userId } = await auth()
  if (!userId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { ticker, company, price, open, high, low, volume, week_52_high, week_52_low, market_cap } = await request.json()

  if (!ticker) {
    return Response.json({ error: 'Ticker is required' }, { status: 400 })
  }

  try {
    const level = await getEffectiveLevel(userId, 0)
    const levelInstruction = getLevelInstruction(level)

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: ANTHROPIC_MODEL,
        max_tokens: 300,
        messages: [
          {
            role: 'user',
            content: `You are Meridian, a calm and educational stock assistant.

TONE GUIDANCE: ${levelInstruction}

Give a brief 2-3 sentence plain English briefing on ${company} (${ticker}) based on this data:
- Current price: $${price}
- Today: Open $${open}, High $${high}, Low $${low}
- Volume: ${volume?.toLocaleString()}
- 52-week range: $${week_52_low} - $${week_52_high}
- Market cap: $${market_cap}

Be calm and clear. No hype. No financial advice. No "buy" or "sell" recommendations. Just explain what the numbers mean according to the tone guidance above.`
          }
        ]
      })
    })

    const data = await res.json()
    const text = data.content?.[0]?.text

    if (!text) throw new Error('No response from AI')

    return Response.json({ briefing: text })
  } catch (error) {
    console.error('Briefing error:', error)
    return Response.json({ error: 'Failed to generate briefing' }, { status: 500 })
  }
}