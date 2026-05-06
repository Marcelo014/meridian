'use client'

import { createContext, useContext, useState, useEffect } from 'react'
import { useAuth } from '@clerk/nextjs'

const AIContext = createContext(null)

const DEFAULT_CAPABILITIES = {
  briefing: false,
  indicators: false,
  news: false,
  chat: false,
  glossary: false,
  debrief: false,
  observer: false,
  adaptive: false,
}

const ALL_OFF = Object.fromEntries(Object.keys(DEFAULT_CAPABILITIES).map(k => [k, false]))

export function AIProvider({ children }) {
  const { isLoaded, userId } = useAuth()
  const [masterOn, setMasterOn] = useState(false)
  const [capabilities, setCapabilities] = useState(DEFAULT_CAPABILITIES)
  const [hydrated, setHydrated] = useState(false)

  const isSignedIn = isLoaded && !!userId

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const savedMaster = localStorage.getItem('ai_master')
      const savedCaps = localStorage.getItem('ai_capabilities')
      if (savedMaster !== null) setMasterOn(JSON.parse(savedMaster))
      if (savedCaps !== null) setCapabilities(JSON.parse(savedCaps))
    } catch (e) {}
    setHydrated(true)
  }, [])

  // Save to localStorage on change
  useEffect(() => {
    if (!hydrated) return
    localStorage.setItem('ai_master', JSON.stringify(masterOn))
  }, [masterOn, hydrated])

  useEffect(() => {
    if (!hydrated) return
    localStorage.setItem('ai_capabilities', JSON.stringify(capabilities))
  }, [capabilities, hydrated])

  function toggleMaster() {
    if (!isSignedIn) return
    const next = !masterOn
    setMasterOn(next)
    if (!next) {
      setCapabilities(ALL_OFF)
    }
  }

  function toggleCapability(id) {
    if (!isSignedIn) return
    if (!masterOn) return
    setCapabilities(prev => ({ ...prev, [id]: !prev[id] }))
  }

  if (!hydrated) return null

  // Effective values exposed to the rest of the app.
  // Saved preferences in localStorage are preserved, but we mask everything off
  // when the user is signed out so AI components never render and never fetch.
  const effectiveMasterOn = isSignedIn ? masterOn : false
  const effectiveCapabilities = isSignedIn ? capabilities : ALL_OFF

  return (
    <AIContext.Provider value={{
      masterOn: effectiveMasterOn,
      capabilities: effectiveCapabilities,
      toggleMaster,
      toggleCapability,
      isSignedIn,
    }}>
      {children}
    </AIContext.Provider>
  )
}

export function useAI() {
  return useContext(AIContext)
}