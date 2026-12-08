'use client'

import { createContext, createElement, useCallback, useContext, useState } from 'react'
import { usePolling } from './usePolling'

// Index ETF quotes shared by the ticker tape and the home certificate.
// ONE batched request every 30s (paused while the tab is hidden).

export const INDEX_SYMBOLS = ['SPY', 'QQQ', 'DIA', 'IWM']
const POLL_MS = 30_000

const IndexQuotesContext = createContext({})

export function IndexQuotesProvider({ children }) {
  const [quotes, setQuotes] = useState({})

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/stock/quote-batch?symbols=${INDEX_SYMBOLS.join(',')}`)
      if (!res.ok) return
      const data = await res.json()
      setQuotes(data.quotes || {})
    } catch {
      // Next poll retries.
    }
  }, [])

  usePolling(load, POLL_MS)

  return createElement(IndexQuotesContext.Provider, { value: quotes }, children)
}

/** { SPY: { price, open, change_percent }, ... } — empty until the first response. */
export function useIndexQuotes() {
  return useContext(IndexQuotesContext)
}
