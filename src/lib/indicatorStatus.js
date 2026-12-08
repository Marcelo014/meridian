// Rule-based, beginner-friendly reads of the latest indicator values.
// No AI call: these are fixed thresholds with plain-English copy.

/** RSI: >70 overbought, <30 oversold, otherwise neutral. */
export function rsiStatus(rsi) {
  if (!Number.isFinite(rsi)) return null
  if (rsi > 70) {
    return {
      label: 'Overbought',
      tone: 'down',
      sentence: 'Buyers have pushed the price up fast; it may cool off.',
    }
  }
  if (rsi < 30) {
    return {
      label: 'Oversold',
      tone: 'up',
      sentence: 'Sellers have pushed the price down fast; it may steady or bounce.',
    }
  }
  return {
    label: 'Neutral',
    tone: 'neutral',
    sentence: 'Neither buyers nor sellers are in a rush right now; the price is moving at an ordinary pace.',
  }
}

/** MACD: line above its signal line means momentum is building upward. */
export function macdStatus(macd) {
  if (!macd || !Number.isFinite(macd.MACD) || !Number.isFinite(macd.signal)) return null
  if (macd.MACD >= macd.signal) {
    return {
      label: 'Momentum up',
      tone: 'up',
      sentence: 'Recent prices are climbing faster than the longer trend; buyers have the edge for now.',
    }
  }
  return {
    label: 'Momentum down',
    tone: 'down',
    sentence: 'Recent prices are slipping below the longer trend; sellers have the edge for now.',
  }
}
