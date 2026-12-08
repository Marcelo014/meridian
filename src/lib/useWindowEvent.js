'use client'

import { useEffect, useRef } from 'react'

/** Subscribes to a window event (e.g. 'paper:changed') with the latest handler. */
export function useWindowEvent(name, handler) {
  const handlerRef = useRef(handler)
  useEffect(() => {
    handlerRef.current = handler
  })
  useEffect(() => {
    const listener = () => handlerRef.current()
    window.addEventListener(name, listener)
    return () => window.removeEventListener(name, listener)
  }, [name])
}
