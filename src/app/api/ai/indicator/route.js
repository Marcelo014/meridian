import { auth } from '@clerk/nextjs/server'
import { getEffectiveLevel, getLevelInstruction, ANTHROPIC_MODEL } from '@/lib/aiLevel'

export async function POST(request) {
  const { userId } = await auth()
  if (!userId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { ticker, company, indicator, value, candles } = await request.json()

  if (!ticker || !indicator) {
    return Response.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const getContext = () => {
    if (indicator === 'RSI') {
      return `The current RSI (14) reading for ${company} (${ticker}) is ${value?.toFixed(2)}.
RSI ranges: below 30 = oversold, above 70 = overbought, 30-70 = neutral.
Current status: ${value > 70 ? 'overbought' : value < 30 ? 'oversold' : 'neutral range'}.`
    }
    if (indicator === 'MACD') {
      return `The current MACD readings for ${company} (${ticker}):
- MACD line: ${value?.macd?.toFixed(4)}
- Signal line: ${value?.signal?.toFixed(4)}
- Histogram: ${value?.histogram?.toFixed(4)}
- Crossover status: ${value?.histogram > 0 ? 'MACD is above signal (bullish momentum)' : 'MACD is below signal (bearish momentum)'}`
    }
    return ''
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
        max_tokens: 200,
        messages: [
          {
            role: 'user',
            content: `You are Meridian, a calm educational stock tutor.

TONE GUIDANCE: ${levelInstruction}

${getContext()}

Explain in 2-3 sentences what this ${indicator} reading means for this stock right now according to the tone guidance above. No financial advice. No buy/sell recommendations. Just explain what the indicator is telling us.`
          }
        ]
      })
    })

    const data = await res.json()
    const explanation = data.content?.[0]?.text
    if (!explanation) throw new Error('No response')
    return Response.json({ explanation })
  } catch (error) {
    console.error('Indicator error:', error)
    return Response.json({ error: 'Failed to generate explanation' }, { status: 500 })
  }
}