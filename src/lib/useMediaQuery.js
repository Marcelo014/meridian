'use client'

import { useCallback, useSyncExternalStore } from 'react'

/** True while the media query matches. `serverValue` is used before hydration. */
export function useMediaQuery(query, serverValue = false) {
  const subscribe = useCallback(
    callback => {
      const mql = window.matchMedia(query)
      mql.addEventListener('change', callback)
      return () => mql.removeEventListener('change', callback)
    },
    [query]
  )
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => serverValue
  )
}
