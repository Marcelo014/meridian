// Market hours helper for US equities, in Eastern Time via Intl.
//
// Pre-market   4:00am – 9:30am ET
// Regular      9:30am – 4:00pm ET
// After hours  4:00pm – 8:00pm ET
// Closed       overnight and weekends
// Holidays are intentionally not handled (rare, low stakes for a beginner app).

const PRE_OPEN = 4 * 60
const OPEN = 9 * 60 + 30
const CLOSE = 16 * 60
const AFTER_CLOSE = 20 * 60

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const etParts = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  weekday: 'short',
  hour: 'numeric',
  minute: 'numeric',
  hourCycle: 'h23',
})

const etClock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  hour: 'numeric',
  minute: '2-digit',
})

/** { day: 0–6 (Sun–Sat), minutes: minutes since ET midnight } */
export function getEasternTime(now = new Date()) {
  const parts = Object.fromEntries(etParts.formatToParts(now).map(p => [p.type, p.value]))
  return {
    day: WEEKDAYS.indexOf(parts.weekday),
    minutes: (Number(parts.hour) % 24) * 60 + Number(parts.minute),
  }
}

/**
 * phase: 'pre' | 'open' | 'after' | 'closed'
 * progress: 0–1 through the regular session (only meaningful when open)
 * label: short text for the pill; strip: certificate masthead text;
 * ariaLabel: full sentence.
 */
export function getMarketPhase(now = new Date()) {
  const { day, minutes } = getEasternTime(now)
  const weekday = day >= 1 && day <= 5

  if (weekday && minutes >= OPEN && minutes < CLOSE) {
    const time = etClock.format(now)
    return {
      phase: 'open',
      progress: (minutes - OPEN) / (CLOSE - OPEN),
      label: `Open · ${time}`,
      strip: `Market open · ${time}`,
      ariaLabel: `Market open. It is ${time} Eastern; regular session closes at 4:00 PM.`,
    }
  }
  if (weekday && minutes >= PRE_OPEN && minutes < OPEN) {
    return {
      phase: 'pre',
      progress: 0,
      label: 'Pre-market · opens 9:30 AM',
      strip: 'Pre-market',
      ariaLabel: 'Pre-market trading. The regular session opens at 9:30 AM Eastern.',
    }
  }
  if (weekday && minutes >= CLOSE && minutes < AFTER_CLOSE) {
    return {
      phase: 'after',
      progress: 1,
      label: 'After hours',
      strip: 'After hours',
      ariaLabel: 'After-hours trading. The regular session closed at 4:00 PM Eastern.',
    }
  }

  // Closed. Next open is today (before 4am on a weekday), tomorrow
  // (weekday evening Mon–Thu) or Monday (Fri evening and weekends).
  const nextOpenIsMonday = day === 6 || day === 0 || (day === 5 && minutes >= AFTER_CLOSE)
  const opens = nextOpenIsMonday ? 'opens Mon 9:30 AM' : 'opens 9:30 AM'
  return {
    phase: 'closed',
    progress: 0,
    label: `Closed · ${opens}`,
    strip: `Closed · ${opens}`,
    ariaLabel: `Market closed. It ${nextOpenIsMonday ? 'opens Monday' : 'opens'} at 9:30 AM Eastern. Showing last close.`,
  }
}

export function isMarketOpen(now = new Date()) {
  return getMarketPhase(now).phase === 'open'
}

export function getDataStatusMessage(now = new Date()) {
  return isMarketOpen(now)
    ? 'Real-time IEX exchange data · Updates may be sparse for less active tickers'
    : 'Market closed · Showing last close'
}

const etDate = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
})

/** "Tuesday, December 8, 2026" in Eastern Time. */
export function formatEasternDate(now = new Date()) {
  return etDate.format(now)
}
