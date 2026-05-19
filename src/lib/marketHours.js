// Market hours helper — determines if US equities regular session is open
// and returns the appropriate data freshness message.
//
// Regular session: 9:30am – 4:00pm ET, Monday – Friday.
// Holidays are intentionally not handled (rare, low stakes for a beginner app).

export function isMarketOpen() {
  const now = new Date()

  // Convert "now" to ET regardless of the user's local timezone.
  // toLocaleString with America/New_York gives us a string we can re-parse.
  const etString = now.toLocaleString('en-US', { timeZone: 'America/New_York' })
  const et = new Date(etString)

  const day = et.getDay() // 0 = Sun, 6 = Sat
  if (day === 0 || day === 6) return false

  const hours = et.getHours()
  const minutes = et.getMinutes()
  const totalMinutes = hours * 60 + minutes

  const openMinutes = 9 * 60 + 30  // 9:30am
  const closeMinutes = 16 * 60     // 4:00pm

  return totalMinutes >= openMinutes && totalMinutes < closeMinutes
}

export function getDataStatusMessage() {
  return isMarketOpen()
    ? 'Real-time IEX exchange data · Updates may be sparse for less active tickers'
    : 'Market closed · Showing last close'
}