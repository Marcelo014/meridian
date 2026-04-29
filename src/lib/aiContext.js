'use client'

import { createContext, useContext, useState, useEffect } from 'react'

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

export function AIProvider({ children }) {
  const [masterOn, setMasterOn] = useState(false)
  const [capabilities, setCapabilities] = useState(DEFAULT_CAPABILITIES)
  const [hydrated, setHydrated] = useState(false)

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
    const next = !masterOn
    setMasterOn(next)
    if (!next) {
      setCapabilities(Object.fromEntries(Object.keys(capabilities).map(k => [k, false])))
    }
  }

  function toggleCapability(id) {
    if (!masterOn) return
    setCapabilities(prev => ({ ...prev, [id]: !prev[id] }))
  }

  if (!hydrated) return null

  return (
    <AIContext.Provider value={{ masterOn, capabilities, toggleMaster, toggleCapability }}>
      {children}
    </AIContext.Provider>
  )
}

export function useAI() {
  return useContext(AIContext)
}