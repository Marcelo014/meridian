export async function POST(request) {
  const { ticker, company, price, open, high, low, volume, week_52_high, week_52_low, market_cap } = await request.json()

  if (!ticker) {
    return Response.json({ error: 'Ticker is required' }, { status: 400 })
  }

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-opus-4-6',
        max_tokens: 300,
        messages: [
          {
            role: 'user',
            content: `You are Meridian, a calm and educational stock assistant for beginner investors. 
Give a brief 2-3 sentence plain English briefing on ${company} (${ticker}) based on this data:
- Current price: $${price}
- Today: Open $${open}, High $${high}, Low $${low}
- Volume: ${volume?.toLocaleString()}
- 52-week range: $${week_52_low} - $${week_52_high}
- Market cap: $${market_cap}

Be calm, clear, and educational. No hype. No financial advice. Just explain what the numbers mean in plain English.`
          }
        ]
      })
    })

    const data = await res.json()
    const text = data.content?.[0]?.text

    if (!text) throw new Error('No response from AI')

    return Response.json({ briefing: text })
  } catch (error) {
    return Response.json({ error: 'Failed to generate briefing' }, { status: 500 })
  }
}