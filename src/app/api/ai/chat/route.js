export async function POST(request) {
  const { messages, ticker, company, price, week_52_high, week_52_low, market_cap } = await request.json()

  if (!messages || !ticker) {
    return Response.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const systemPrompt = `You are Meridian, a calm and educational stock market tutor for beginner investors. 
The user is currently looking at ${company} (${ticker}).
Current price: $${price}
52-week range: $${week_52_low} - $${week_52_high}
Market cap: $${market_cap}

Your job is to help the user understand what they are looking at. Be calm, clear, and educational. 
Explain concepts in plain English. Never give financial advice or tell them to buy or sell. 
Keep responses concise — 2-4 sentences unless a longer explanation is truly needed.`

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
        max_tokens: 400,
        system: systemPrompt,
        messages,
      })
    })

    const data = await res.json()
    const reply = data.content?.[0]?.text

    if (!reply) throw new Error('No response from AI')

    return Response.json({ reply })
  } catch (error) {
    return Response.json({ error: 'Failed to generate response' }, { status: 500 })
  }
}