const ALPACA_DATA_BASE = 'https://data.alpaca.markets'
const ALPACA_TRADING_BASE = 'https://paper-api.alpaca.markets'

function getAuthHeaders() {
  const keyId = process.env.ALPACA_API_KEY_ID
  const secret = process.env.ALPACA_API_SECRET_KEY

  if (!keyId || !secret) {
    throw new Error('Missing Alpaca environment variables')
  }

  return {
    'APCA-API-KEY-ID': keyId,
    'APCA-API-SECRET-KEY': secret,
  }
}

/**
 * Fetch from the Alpaca Data API (data.alpaca.markets).
 * Always disables Next.js fetch caching since market data must be fresh.
 */
export async function alpacaDataFetch(path, options = {}) {
  const url = `${ALPACA_DATA_BASE}${path}`
  const res = await fetch(url, {
    cache: 'no-store',
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  })
  return res
}

/**
 * Fetch from the Alpaca Trading API (paper-api.alpaca.markets).
 */
export async function alpacaTradingFetch(path, options = {}) {
  const url = `${ALPACA_TRADING_BASE}${path}`
  const res = await fetch(url, {
    cache: 'no-store',
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  })
  return res
}