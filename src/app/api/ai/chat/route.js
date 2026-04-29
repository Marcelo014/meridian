export async function POST(request) {
  const {
    messages,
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

  const systemPrompt = `You are Meridian, a calm and educational stock market tutor for beginner investors.
The user is currently viewing ${company} (${ticker}) on their Meridian dashboard.

Current market data:
- Price: $${price}
- Open: $${open}, High: $${high}, Low: $${low}
- Volume: ${volume?.toLocaleString()}
- 52-week range: $${week_52_low} - $${week_52_high}
- Market cap: $${market_cap}
${indicatorContext}
${newsContext}

Your job is to help the user understand what they are looking at. You can see the same data and news they can see on their screen. Be calm, clear, and educational. Explain concepts in plain English. Never give financial advice or tell them to buy or sell. Keep responses concise — 2-4 sentences unless a longer explanation is truly needed.`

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