// Sample market data for local development without Alpaca keys.
//
// GUARD: isMockMarket() is true only when NODE_ENV === 'development'
// AND an Alpaca key is missing or still the "[SENSITIVE]" placeholder.
// `next build` / `next start` / Vercel always run with
// NODE_ENV === 'production', and Next inlines that value at build time,
// so in a production bundle the first check is a constant `false` and
// the mock can never activate there, whatever the keys are.
//
// Everything here is deterministic (seeded) except the small live drift
// on quotes, so the number roll animation is visible between polls.

const PLACEHOLDER = '[SENSITIVE]'

export function isMockMarket() {
  if (process.env.NODE_ENV !== 'development') return false
  const missing = v => !v || v.trim() === '' || v.trim() === PLACEHOLDER
  return missing(process.env.ALPACA_API_KEY_ID) || missing(process.env.ALPACA_API_SECRET_KEY)
}

// Last close is "around a realistic price"; vol is daily stdev of returns.
const UNIVERSE = {
  AAPL: { name: 'Apple Inc.', exchange: 'NASDAQ', close: 232.4, vol: 0.016, volume: 52_000_000 },
  TSLA: { name: 'Tesla, Inc.', exchange: 'NASDAQ', close: 248.9, vol: 0.034, volume: 88_000_000 },
  NVDA: { name: 'NVIDIA Corporation', exchange: 'NASDAQ', close: 138.2, vol: 0.028, volume: 210_000_000 },
  MSFT: { name: 'Microsoft Corporation', exchange: 'NASDAQ', close: 428.6, vol: 0.014, volume: 21_000_000 },
  GOOGL: { name: 'Alphabet Inc. Class A', exchange: 'NASDAQ', close: 171.8, vol: 0.018, volume: 26_000_000 },
  AMZN: { name: 'Amazon.com, Inc.', exchange: 'NASDAQ', close: 197.5, vol: 0.019, volume: 41_000_000 },
  META: { name: 'Meta Platforms, Inc.', exchange: 'NASDAQ', close: 584.3, vol: 0.022, volume: 13_000_000 },
  AMD: { name: 'Advanced Micro Devices, Inc.', exchange: 'NASDAQ', close: 142.1, vol: 0.03, volume: 45_000_000 },
  SPY: { name: 'SPDR S&P 500 ETF Trust', exchange: 'ARCA', close: 598.2, vol: 0.009, volume: 48_000_000 },
  QQQ: { name: 'Invesco QQQ Trust', exchange: 'NASDAQ', close: 512.7, vol: 0.012, volume: 33_000_000 },
  DIA: { name: 'SPDR Dow Jones Industrial Average ETF', exchange: 'ARCA', close: 438.1, vol: 0.008, volume: 3_200_000 },
  IWM: { name: 'iShares Russell 2000 ETF', exchange: 'ARCA', close: 224.6, vol: 0.014, volume: 29_000_000 },
}

const DAILY_BARS = 300 // > 1 trading year, so 1Y and the 52-week range are covered

export function hasMockTicker(ticker) {
  return Object.hasOwn(UNIVERSE, ticker)
}

// ─── Seeded randomness ───────────────────────────────────────────

function hashSeed(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry32(seed) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function gaussian(rand) {
  const u = Math.max(rand(), 1e-9)
  const v = rand()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

const round2 = n => Math.round(n * 100) / 100

// ─── Daily bars ──────────────────────────────────────────────────

/** The last DAILY_BARS weekdays ending yesterday (UTC dates). */
function tradingDays() {
  const days = []
  const d = new Date()
  d.setUTCHours(0, 0, 0, 0)
  while (days.length < DAILY_BARS) {
    d.setUTCDate(d.getUTCDate() - 1)
    const dow = d.getUTCDay()
    if (dow !== 0 && dow !== 6) days.unshift(d.toISOString().slice(0, 10))
  }
  return days
}

const barCache = new Map()

function dailyBars(ticker) {
  const today = new Date().toISOString().slice(0, 10)
  const cached = barCache.get(ticker)
  if (cached?.day === today) return cached.bars

  const info = UNIVERSE[ticker]
  const rand = mulberry32(hashSeed(ticker))
  const days = tradingDays()

  // Random walk in log space with a gentle drift and a slow cycle so the
  // chart has trends for RSI/MACD to pick up, then scale so the final
  // close lands on the target price.
  const logs = [0]
  for (let i = 1; i < days.length; i++) {
    const cycle = Math.sin(i / 23) * info.vol * 0.12
    logs.push(logs[i - 1] + 0.0003 + cycle + gaussian(rand) * info.vol * 0.6)
  }
  const shift = Math.log(info.close) - logs[logs.length - 1]

  const bars = []
  let prevClose = Math.exp(logs[0] + shift)
  for (let i = 0; i < days.length; i++) {
    const close = Math.exp(logs[i] + shift)
    const open = prevClose * (1 + gaussian(rand) * info.vol * 0.3)
    const wick = () => Math.abs(gaussian(rand)) * info.vol * 0.45
    bars.push({
      t: days[i],
      o: round2(open),
      h: round2(Math.max(open, close) * (1 + wick())),
      l: round2(Math.min(open, close) * (1 - wick())),
      c: round2(close),
      v: Math.round(info.volume * (0.6 + rand())),
    })
    prevClose = close
  }

  barCache.set(ticker, { day: today, bars })
  return bars
}

// ─── Live quotes (drift slightly on every read) ──────────────────

// Shared across route bundles in the same dev server process.
const live = (globalThis.__meridianMockQuotes ??= new Map())

function liveQuote(ticker) {
  const info = UNIVERSE[ticker]
  const bars = dailyBars(ticker)
  const prevClose = bars[bars.length - 1].c
  const today = new Date().toISOString().slice(0, 10)

  let q = live.get(ticker)
  if (!q || q.day !== today) {
    const rand = mulberry32(hashSeed(`${ticker}:${today}`))
    const open = prevClose * (1 + gaussian(rand) * info.vol * 0.4)
    const price = open * (1 + gaussian(rand) * info.vol * 0.5)
    q = { day: today, open, price, high: Math.max(open, price), low: Math.min(open, price), volume: info.volume * 0.45 }
  } else {
    // A few basis points per poll, kept within ±5% of yesterday's close.
    const next = q.price * (1 + (Math.random() - 0.5) * info.vol * 0.06)
    q = {
      ...q,
      price: Math.min(prevClose * 1.05, Math.max(prevClose * 0.95, next)),
      volume: q.volume + Math.random() * info.volume * 0.0004,
    }
    q.high = Math.max(q.high, q.price)
    q.low = Math.min(q.low, q.price)
  }
  live.set(ticker, q)

  return {
    price: round2(q.price),
    open: round2(q.open),
    high: round2(q.high),
    low: round2(q.low),
    volume: Math.round(q.volume),
    previous_close: prevClose,
  }
}

// ─── Route-shaped responses ──────────────────────────────────────

/** Same shape as /api/stock/quote, or null for an unknown ticker. */
export function mockQuote(ticker) {
  if (!hasMockTicker(ticker)) return null
  return {
    ticker,
    ...liveQuote(ticker),
    company: UNIVERSE[ticker].name,
    currency: 'USD',
  }
}

/** Same shape as one entry of /api/stock/quote-batch `quotes`. */
export function mockBatchQuote(ticker) {
  if (!hasMockTicker(ticker)) return { price: null, open: null, change_percent: null }
  const { price, open } = liveQuote(ticker)
  return {
    price,
    open,
    change_percent: parseFloat((((price - open) / open) * 100).toFixed(2)),
  }
}

/** Same shape as /api/stock/details. */
export function mockDetails(ticker) {
  if (!hasMockTicker(ticker)) return null
  const year = dailyBars(ticker).slice(-252)
  return {
    name: UNIVERSE[ticker].name,
    exchange: UNIVERSE[ticker].exchange,
    week_52_high: Math.max(...year.map(b => b.h)),
    week_52_low: Math.min(...year.map(b => b.l)),
  }
}

/** Candles for /api/stock/history, filtered to start at `fromDate`. */
export function mockCandles(ticker, fromDate) {
  if (!hasMockTicker(ticker)) return null
  const from = fromDate.toISOString().slice(0, 10)
  return dailyBars(ticker)
    .filter(b => b.t >= from)
    .map(b => ({ time: b.t, open: b.o, high: b.h, low: b.l, close: b.c }))
}

const SAMPLE_HEADLINES = [
  { headline: 'Sample headline: Large-cap shares drift as investors weigh the interest-rate outlook', hours: 2 },
  { headline: 'Sample headline: Company to present at an industry conference next month', hours: 7 },
  { headline: 'Sample headline: Analysts split on the sector after a mixed week for tech stocks', hours: 20 },
  { headline: 'Sample headline: Trading volume runs near its 30-day average', hours: 30 },
  { headline: 'Sample headline: What a quarterly earnings report usually includes, explained', hours: 52 },
]

/** Same shape as /api/stock/news; url is null so nothing links out. */
export function mockNews(ticker) {
  return SAMPLE_HEADLINES.map((item, i) => ({
    id: `sample-${ticker}-${i}`,
    headline: item.headline,
    source: 'Sample content',
    url: null,
    time: item.hours < 24 ? `${item.hours}h ago` : `${Math.floor(item.hours / 24)}d ago`,
  }))
}
