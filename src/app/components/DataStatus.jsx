'use client'

import { useState, useEffect } from 'react'
import { getDataStatusMessage } from '@/lib/marketHours'

export default function DataStatus() {
  // Start with a stable placeholder on the server to avoid hydration mismatch,
  // then swap to the real message on the client.
  const [message, setMessage] = useState('')

  useEffect(() => {
    setMessage(getDataStatusMessage())

    // Refresh every minute so the message flips at market open / close
    // without needing a page reload.
    const interval = setInterval(() => {
      setMessage(getDataStatusMessage())
    }, 60000)

    return () => clearInterval(interval)
  }, [])

  return <span>{message}</span>
}