'use client'

import { useEffect, useRef } from 'react'

/**
 * Calls `fn` now and then every `intervalMs`, pausing while the tab is
 * hidden and running once more when it becomes visible again.
 * Pass `enabled = false` to stop.
 */
export function usePolling(fn, intervalMs, enabled = true) {
  const fnRef = useRef(fn)
  useEffect(() => {
    fnRef.current = fn
  })

  useEffect(() => {
    if (!enabled) return
    let id = null
    const run = () => fnRef.current()
    const start = () => {
      if (!id) id = setInterval(run, intervalMs)
    }
    const stop = () => {
      if (id) {
        clearInterval(id)
        id = null
      }
    }
    function onVisibility() {
      if (document.hidden) stop()
      else {
        run()
        start()
      }
    }

    run()
    if (!document.hidden) start()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [intervalMs, enabled])
}
