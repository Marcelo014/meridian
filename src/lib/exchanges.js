// Major stock exchanges for the home globe's pulses. Regular sessions,
// weekdays only, in each exchange's own time zone. Holidays are ignored.

export const EXCHANGES = [
  { id: 'nyse', name: 'New York', lon: -74.01, lat: 40.71, tz: 'America/New_York', sessions: [['09:30', '16:00']] },
  { id: 'lse', name: 'London', lon: -0.09, lat: 51.51, tz: 'Europe/London', sessions: [['08:00', '16:30']] },
  { id: 'xetra', name: 'Frankfurt', lon: 8.68, lat: 50.11, tz: 'Europe/Berlin', sessions: [['09:00', '17:30']] },
  { id: 'tse', name: 'Tokyo', lon: 139.77, lat: 35.68, tz: 'Asia/Tokyo', sessions: [['09:00', '11:30'], ['12:30', '15:30']] },
  { id: 'hkex', name: 'Hong Kong', lon: 114.16, lat: 22.28, tz: 'Asia/Hong_Kong', sessions: [['09:30', '12:00'], ['13:00', '16:00']] },
  { id: 'sse', name: 'Shanghai', lon: 121.47, lat: 31.23, tz: 'Asia/Shanghai', sessions: [['09:30', '11:30'], ['13:00', '15:00']] },
]

const toMinutes = hhmm => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

const formatters = new Map()
function localParts(tz, now) {
  let f = formatters.get(tz)
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
    formatters.set(tz, f)
  }
  const parts = Object.fromEntries(f.formatToParts(now).map(p => [p.type, p.value]))
  return { weekday: parts.weekday, minutes: (Number(parts.hour) % 24) * 60 + Number(parts.minute) }
}

export function isExchangeOpen(exchange, now = new Date()) {
  const { weekday, minutes } = localParts(exchange.tz, now)
  if (weekday === 'Sat' || weekday === 'Sun') return false
  return exchange.sessions.some(([open, close]) => minutes >= toMinutes(open) && minutes < toMinutes(close))
}

/** Exchanges whose regular session is open right now. */
export function openExchanges(now = new Date()) {
  return EXCHANGES.filter(ex => isExchangeOpen(ex, now))
}
