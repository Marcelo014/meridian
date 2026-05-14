import { auth } from '@clerk/nextjs/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { getEffectiveLevel, getLevelInstruction, ANTHROPIC_MODEL } from '@/lib/aiLevel'
import { alpacaDataFetch } from '@/lib/alpaca'

export const dynamic = 'force-dynamic'

const MAX_NEWS_ARTICLES = 5

function formatIndicator(name, value) {
  if (!Number.isFinite(value)) return `${name}: unavailable`
  return `${name}: ${value.toFixed(2)}`
}

function describeRSI(rsi) {
  if (!Number.isFinite(rsi)) return 'unavailable'
  if (rsi > 70) return 'overbought'
  if (rsi < 30) return 'oversold'
  return 'neutral range'
}

function describeMACD(line, signal, hist) {
  if (!Number.isFinite(line) || !Number.isFinite(signal)) return 'unavailable'
  const cross = Number.isFinite(hist)
    ? hist > 0 ? 'MACD above signal (bullish)' : 'MACD below signal (bearish)'
    : 'crossover status unclear'
  return cross
}

async function fetchNewsBetween(ticker, startISO, endISO) {
  try {
    // Alpaca news endpoint supports start/end query params
    const params = new URLSearchParams({
      symbols: ticker,
      start: startISO,
      end: endISO,
      limit: String(MAX_NEWS_ARTICLES),
      sort: 'desc',
    })
    const res = await alpacaDataFetch(`/v1beta1/news?${params.toString()}`)
    if (!res.ok) return []
    const data = await res.json()
    return (data.news || []).slice(0, MAX_NEWS_ARTICLES).map(n => ({
      headline: n.headline,
      summary: n.summary,
      created_at: n.created_at,
    }))
  } catch {
    return []
  }
}

export async function POST(request) {
  const { userId } = await auth()
  if (!userId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const transactionId = body?.transaction_id
  if (!transactionId) {
    return Response.json({ error: 'Missing transaction_id' }, { status: 400 })
  }

  const supabase = getSupabaseAdmin()

  // Fetch the sell transaction
  const { data: sellTx, error: sellErr } = await supabase
    .from('paper_transactions')
    .select('*')
    .eq('id', transactionId)
    .eq('clerk_user_id', userId)
    .single()

  if (sellErr || !sellTx) {
    return Response.json({ error: 'Transaction not found' }, { status: 404 })
  }

  if (sellTx.action !== 'sell') {
    return Response.json({ error: 'Debrief only available for sell transactions' }, { status: 400 })
  }

  // Find the most recent buy of this ticker BEFORE the sell timestamp
  const { data: buyTx } = await supabase
    .from('paper_transactions')
    .select('*')
    .eq('clerk_user_id', userId)
    .eq('ticker', sellTx.ticker)
    .eq('action', 'buy')
    .lt('executed_at', sellTx.executed_at)
    .order('executed_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  // Fetch news between buy and sell (or just before sell if no buy found)
  const sellTime = new Date(sellTx.executed_at)
  const buyTime = buyTx ? new Date(buyTx.executed_at) : new Date(sellTime.getTime() - 24 * 60 * 60 * 1000)
  const newsArticles = await fetchNewsBetween(
    sellTx.ticker,
    buyTime.toISOString(),
    sellTime.toISOString()
  )

  // Build context strings
  const buyContext = buyTx
    ? `BUY MOMENT (${new Date(buyTx.executed_at).toLocaleString()}):
- Bought ${Number(buyTx.shares)} shares at $${Number(buyTx.price).toFixed(2)} (total $${Number(buyTx.total).toFixed(2)})
- RSI: ${formatIndicator('RSI', Number(buyTx.rsi_at_trade))} (${describeRSI(Number(buyTx.rsi_at_trade))})
- MACD line: ${formatIndicator('MACD', Number(buyTx.macd_at_trade))}, Signal: ${formatIndicator('Signal', Number(buyTx.macd_signal_at_trade))}, Histogram: ${formatIndicator('Hist', Number(buyTx.macd_histogram_at_trade))}
- MACD reading: ${describeMACD(Number(buyTx.macd_at_trade), Number(buyTx.macd_signal_at_trade), Number(buyTx.macd_histogram_at_trade))}`
    : `BUY MOMENT: No matching buy transaction found (this position may have been opened before indicator tracking).`

  const sellContext = `SELL MOMENT (${new Date(sellTx.executed_at).toLocaleString()}):
- Sold ${Number(sellTx.shares)} shares at $${Number(sellTx.price).toFixed(2)} (total $${Number(sellTx.total).toFixed(2)})
- Cost basis when sold: $${Number(sellTx.avg_buy_price_at_sale).toFixed(2)} avg
- Realized P/L: ${Number(sellTx.realized_pl) >= 0 ? '+' : ''}$${Number(sellTx.realized_pl).toFixed(2)}
- RSI: ${formatIndicator('RSI', Number(sellTx.rsi_at_trade))} (${describeRSI(Number(sellTx.rsi_at_trade))})
- MACD line: ${formatIndicator('MACD', Number(sellTx.macd_at_trade))}, Signal: ${formatIndicator('Signal', Number(sellTx.macd_signal_at_trade))}, Histogram: ${formatIndicator('Hist', Number(sellTx.macd_histogram_at_trade))}
- MACD reading: ${describeMACD(Number(sellTx.macd_at_trade), Number(sellTx.macd_signal_at_trade), Number(sellTx.macd_histogram_at_trade))}`

  const newsContext = newsArticles.length > 0
    ? `NEWS BETWEEN BUY AND SELL (most recent first, up to ${MAX_NEWS_ARTICLES}):
${newsArticles.map((n, i) => `${i + 1}. [${new Date(n.created_at).toLocaleDateString()}] ${n.headline}${n.summary ? ' — ' + n.summary.slice(0, 200) : ''}`).join('\n')}`
    : `NEWS BETWEEN BUY AND SELL: No notable news found in this window.`

  try {
    const level = await getEffectiveLevel(userId, 0)
    const levelInstruction = getLevelInstruction(level)

    const prompt = `You are Meridian, a calm educational stock tutor providing a post-trade debrief.

TONE GUIDANCE: ${levelInstruction}

The user paper-traded ${sellTx.ticker}. Help them learn from what just happened.

${buyContext}

${sellContext}

${newsContext}

Provide a debrief in the following JSON format (return ONLY valid JSON, no markdown, no code fences):
{
  "buy_read": "1-2 sentences interpreting what the indicators were saying at the buy moment. Be concise.",
  "sell_read": "1-2 sentences interpreting what the indicators were saying at the sell moment. Be concise.",
  "news_context": "1-2 sentences summarizing what news happened and whether it likely influenced the price. If no news, note that price action was driven by market dynamics. Be concise.",
  "verdict": "2 sentences tying it all together. Did indicators support the decisions? What's the takeaway? Be concise and direct."
}

No financial advice. No buy/sell recommendations for the future. Focus on what the data was saying and what the user can learn. Stay within the tone guidance.`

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
        messages: [
          { role: 'user', content: prompt },
        ],
      }),
    })

    if (!res.ok) {
      return Response.json({ error: 'Anthropic request failed', status: res.status }, { status: 502 })
    }

    const data = await res.json()
    const text = data.content?.[0]?.text
    if (!text) {
      return Response.json({ error: 'No response from AI' }, { status: 500 })
    }

    // Try to parse JSON. If it fails, fall back to raw text in the verdict slot.
    let parsed = null
    try {
      // Strip potential code fences just in case
      const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim()
      parsed = JSON.parse(cleaned)
    } catch {
      parsed = {
        buy_read: null,
        sell_read: null,
        news_context: null,
        verdict: text,
      }
    }

    // Build response with structured trade metadata for the modal header
    return Response.json({
      ticker: sellTx.ticker,
      buy: buyTx ? {
        price: Number(buyTx.price),
        shares: Number(buyTx.shares),
        executed_at: buyTx.executed_at,
      } : null,
      sell: {
        price: Number(sellTx.price),
        shares: Number(sellTx.shares),
        executed_at: sellTx.executed_at,
        realized_pl: Number(sellTx.realized_pl),
        avg_buy_price_at_sale: Number(sellTx.avg_buy_price_at_sale),
      },
      indicators: {
        buy: buyTx ? {
          rsi: Number(buyTx.rsi_at_trade),
          macd_line: Number(buyTx.macd_at_trade),
          macd_signal: Number(buyTx.macd_signal_at_trade),
          macd_histogram: Number(buyTx.macd_histogram_at_trade),
        } : null,
        sell: {
          rsi: Number(sellTx.rsi_at_trade),
          macd_line: Number(sellTx.macd_at_trade),
          macd_signal: Number(sellTx.macd_signal_at_trade),
          macd_histogram: Number(sellTx.macd_histogram_at_trade),
        },
      },
      news_count: newsArticles.length,
      debrief: {
        buy_read: parsed.buy_read || null,
        sell_read: parsed.sell_read || null,
        news_context: parsed.news_context || null,
        verdict: parsed.verdict || null,
      },
    })
  } catch (error) {
    console.error('Debrief error:', error)
    return Response.json({ error: 'Failed to generate debrief' }, { status: 500 })
  }
}