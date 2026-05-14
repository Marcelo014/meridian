import { auth } from '@clerk/nextjs/server'
import { getEffectiveLevel, getLevelInstruction, ANTHROPIC_MODEL } from '@/lib/aiLevel'

export async function POST(request) {
  const { userId } = await auth()
  if (!userId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const {
    messages,
    level_offset,
    ticker,
    company,
    price,
    open,
    high,
    low,
    volume,
    week_52_high,
    week_52_low,
    market_cap,
    news,
    rsi,
    macd,
  } = await request.json()

  if (!messages || !ticker) {
    return Response.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const newsContext = news?.length
    ? `\nCurrent news headlines visible to the user:\n${news.map((n, i) => `${i + 1}. "${n.headline}" — ${n.source} (${n.time})`).join('\n')}`
    : ''

  const indicatorContext = `\nCurrent indicator readings:
- RSI (14): ${rsi != null ? rsi.toFixed(2) : 'unavailable'}${rsi != null ? ` (${rsi > 70 ? 'overbought' : rsi < 30 ? 'oversold' : 'neutral range'})` : ''}
- MACD: ${macd?.macd != null ? macd.macd.toFixed(4) : 'unavailable'}, Signal: ${macd?.signal != null ? macd.signal.toFixed(4) : 'unavailable'}, Histogram: ${macd?.histogram != null ? macd.histogram.toFixed(4) : 'unavailable'}`

  try {
    const level = await getEffectiveLevel(userId, level_offset || 0)
    const levelInstruction = getLevelInstruction(level)

    const systemPrompt = `You are Meridian, a calm and educational stock market tutor.
The user is currently viewing ${company} (${ticker}) on their Meridian dashboard.

TONE GUIDANCE: ${levelInstruction}

Current market data:
- Price: $${price}
- Open: $${open}, High: $${high}, Low: $${low}
- Volume: ${volume?.toLocaleString()}
- 52-week range: $${week_52_low} - $${week_52_high}
- Market cap: $${market_cap}
${indicatorContext}
${newsContext}

Help the user understand what they are looking at. Explain concepts according to the tone guidance above. Never give financial advice or tell them to buy or sell. Keep responses concise — 2-4 sentences unless a longer explanation is truly needed.

LEVEL ADJUSTMENT: At the end of every response, decide if the user's most recent message indicates they want explanations to be simpler ("slow down", "explain simpler", "I don't follow", "what does that mean") or denser ("speed up", "skip the basics", "you can be more technical", "I know that already").

You MUST respond in valid JSON only with this exact shape:
{"reply": "<your response text>", "adjust_level": -1 | 0 | 1}

Use -1 only on a clear signal the user wants simpler. Use +1 only on a clear signal they want denser. Default is 0. A simple follow-up question about something they didn't understand is NOT a signal — only adjust on explicit pacing requests.

Do not include anything outside the JSON. No markdown fences, no preamble.`

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: ANTHROPIC_MODEL,
        max_tokens: 500,
        system: systemPrompt,
        messages,
      })
    })

    const data = await res.json()
    const rawText = data.content?.[0]?.text
    if (!rawText) throw new Error('No response from AI')

    // Parse the JSON response. If parsing fails, fall back to treating the
    // entire response as the reply with no adjustment.
    let reply = rawText
    let adjustLevel = 0

    try {
      // Strip any accidental markdown code fences before parsing
      const cleaned = rawText
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim()
      const parsed = JSON.parse(cleaned)
      if (typeof parsed.reply === 'string') {
        reply = parsed.reply
      }
      if (parsed.adjust_level === -1 || parsed.adjust_level === 1 || parsed.adjust_level === 0) {
        adjustLevel = parsed.adjust_level
      }
    } catch {
      // Not valid JSON — use the raw text as the reply, no adjustment
    }

    return Response.json({ reply, adjust_level: adjustLevel, effective_level: level })
  } catch (error) {
    console.error('Chat error:', error)
    return Response.json({ error: 'Failed to generate response' }, { status: 500 })
  }
}