import { auth } from '@clerk/nextjs/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { ensureProfile } from '@/lib/profile'

export const dynamic = 'force-dynamic'

export async function POST(req) {
  const { userId } = await auth()
  if (!userId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body
  try {
    body = await req.json()
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const { ticker, action, shares, price, indicators } = body

  if (!ticker || typeof ticker !== 'string') {
    return Response.json({ error: 'Invalid ticker' }, { status: 400 })
  }
  if (action !== 'buy' && action !== 'sell') {
    return Response.json({ error: "Action must be 'buy' or 'sell'" }, { status: 400 })
  }
  const sharesNum = Number(shares)
  const priceNum = Number(price)
  if (!Number.isFinite(sharesNum) || sharesNum <= 0) {
    return Response.json({ error: 'Shares must be a positive number' }, { status: 400 })
  }
  if (!Number.isFinite(priceNum) || priceNum <= 0) {
    return Response.json({ error: 'Price must be a positive number' }, { status: 400 })
  }

  const tickerUpper = ticker.toUpperCase().trim()
  const total = sharesNum * priceNum

  const rsiAtTrade = indicators?.rsi != null ? Number(indicators.rsi) : null
  const macdAtTrade = indicators?.macd_line != null ? Number(indicators.macd_line) : null
  const macdSignalAtTrade = indicators?.macd_signal != null ? Number(indicators.macd_signal) : null
  const macdHistogramAtTrade = indicators?.macd_histogram != null ? Number(indicators.macd_histogram) : null

  await ensureProfile(userId)
  const supabase = getSupabaseAdmin()

  const { data: profile, error: profileErr } = await supabase
    .from('profiles')
    .select('cash_balance')
    .eq('clerk_user_id', userId)
    .single()

  if (profileErr || !profile) {
    return Response.json({ error: 'Profile not found' }, { status: 500 })
  }

  const currentCash = Number(profile.cash_balance)

  const { data: existingPosition } = await supabase
    .from('paper_positions')
    .select('*')
    .eq('clerk_user_id', userId)
    .eq('ticker', tickerUpper)
    .maybeSingle()

  if (action === 'buy') {
    if (total > currentCash) {
      return Response.json(
        { error: 'Insufficient cash', required: total, available: currentCash },
        { status: 402 }
      )
    }

    const newCash = currentCash - total
    let newPosition

    if (existingPosition) {
      const oldShares = Number(existingPosition.shares)
      const oldAvg = Number(existingPosition.avg_buy_price)
      const newShares = oldShares + sharesNum
      const newAvg = ((oldShares * oldAvg) + (sharesNum * priceNum)) / newShares

      const { data: updated, error: updateErr } = await supabase
        .from('paper_positions')
        .update({
          shares: newShares,
          avg_buy_price: newAvg,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existingPosition.id)
        .select()
        .single()

      if (updateErr) {
        return Response.json({ error: 'Failed to update position' }, { status: 500 })
      }
      newPosition = updated
    } else {
      const { data: inserted, error: insertErr } = await supabase
        .from('paper_positions')
        .insert({
          clerk_user_id: userId,
          ticker: tickerUpper,
          shares: sharesNum,
          avg_buy_price: priceNum,
        })
        .select()
        .single()

      if (insertErr) {
        return Response.json({ error: 'Failed to create position' }, { status: 500 })
      }
      newPosition = inserted
    }

    const { error: cashErr } = await supabase
      .from('profiles')
      .update({ cash_balance: newCash, updated_at: new Date().toISOString() })
      .eq('clerk_user_id', userId)

    if (cashErr) {
      return Response.json({ error: 'Failed to update cash' }, { status: 500 })
    }

    const { data: transaction, error: txErr } = await supabase
      .from('paper_transactions')
      .insert({
        clerk_user_id: userId,
        ticker: tickerUpper,
        action: 'buy',
        shares: sharesNum,
        price: priceNum,
        total: total,
        rsi_at_trade: rsiAtTrade,
        macd_at_trade: macdAtTrade,
        macd_signal_at_trade: macdSignalAtTrade,
        macd_histogram_at_trade: macdHistogramAtTrade,
        avg_buy_price_at_sale: null,
        realized_pl: null,
      })
      .select()
      .single()

    if (txErr) {
      return Response.json({ error: 'Failed to record transaction' }, { status: 500 })
    }

    return Response.json({
      success: true,
      transaction_id: transaction.id,
      new_cash_balance: newCash,
      position: {
        ticker: newPosition.ticker,
        shares: Number(newPosition.shares),
        avg_buy_price: Number(newPosition.avg_buy_price),
      },
    })
  }

  // SELL
  if (!existingPosition) {
    return Response.json({ error: 'No position to sell' }, { status: 409 })
  }

  const positionShares = Number(existingPosition.shares)
  const positionAvgBuy = Number(existingPosition.avg_buy_price)

  if (sharesNum > positionShares + 0.000001) {
    return Response.json(
      { error: 'Insufficient shares', requested: sharesNum, available: positionShares },
      { status: 409 }
    )
  }

  const newCash = currentCash + total
  const realizedPl = (priceNum - positionAvgBuy) * sharesNum
  const remainingShares = positionShares - sharesNum

  let newPosition = null

  if (remainingShares < 0.000001) {
    const { error: deleteErr } = await supabase
      .from('paper_positions')
      .delete()
      .eq('id', existingPosition.id)

    if (deleteErr) {
      return Response.json({ error: 'Failed to close position' }, { status: 500 })
    }
  } else {
    const { data: updated, error: updateErr } = await supabase
      .from('paper_positions')
      .update({
        shares: remainingShares,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existingPosition.id)
      .select()
      .single()

    if (updateErr) {
      return Response.json({ error: 'Failed to update position' }, { status: 500 })
    }
    newPosition = {
      ticker: updated.ticker,
      shares: Number(updated.shares),
      avg_buy_price: Number(updated.avg_buy_price),
    }
  }

  const { error: cashErr } = await supabase
    .from('profiles')
    .update({ cash_balance: newCash, updated_at: new Date().toISOString() })
    .eq('clerk_user_id', userId)

  if (cashErr) {
    return Response.json({ error: 'Failed to update cash' }, { status: 500 })
  }

  const { data: transaction, error: txErr } = await supabase
    .from('paper_transactions')
    .insert({
      clerk_user_id: userId,
      ticker: tickerUpper,
      action: 'sell',
      shares: sharesNum,
      price: priceNum,
      total: total,
      rsi_at_trade: rsiAtTrade,
      macd_at_trade: macdAtTrade,
      macd_signal_at_trade: macdSignalAtTrade,
      macd_histogram_at_trade: macdHistogramAtTrade,
      avg_buy_price_at_sale: positionAvgBuy,
      realized_pl: realizedPl,
    })
    .select()
    .single()

  if (txErr) {
    return Response.json({ error: 'Failed to record transaction' }, { status: 500 })
  }

  return Response.json({
    success: true,
    transaction_id: transaction.id,
    new_cash_balance: newCash,
    position: newPosition,
    realized_pl: realizedPl,
  })
}