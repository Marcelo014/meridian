import { RSI, MACD } from 'technicalindicators'

export function calculateRSI(closes, period = 14) {
  if (closes.length < period + 1) return []
  const results = RSI.calculate({ values: closes, period })
  return results
}

export function calculateMACD(closes) {
  if (closes.length < 26) return []
  const results = MACD.calculate({
    values: closes,
    fastPeriod: 12,
    slowPeriod: 26,
    signalPeriod: 9,
    SimpleMAOscillator: false,
    SimpleMASignal: false,
  })
  return results
}