'use client'

import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react'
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
const SAVE_DEBOUNCE_MS = 300

export function AIProvider({ children }) {
  const { isLoaded, userId } = useAuth()
  const [masterOn, setMasterOn] = useState(false)
  const [capabilities, setCapabilities] = useState(DEFAULT_CAPABILITIES)
  const [hydrated, setHydrated] = useState(false)
  const [saveError, setSaveError] = useState(null)

  const isSignedIn = isLoaded && !!userId

  // Refs to track save state without re-running effects on every change
  const saveTimerRef = useRef(null)
  const latestStateRef = useRef({ masterOn: false, capabilities: DEFAULT_CAPABILITIES })
  const initialLoadDoneRef = useRef(false)
  const skipNextSaveRef = useRef(false)
  const previousUserIdRef = useRef(null)

  // Load from localStorage immediately so signed-out users see their saved prefs
  useEffect(() => {
    try {
      const savedMaster = localStorage.getItem('ai_master')
      const savedCaps = localStorage.getItem('ai_capabilities')
      if (savedMaster !== null) setMasterOn(JSON.parse(savedMaster))
      if (savedCaps !== null) setCapabilities(JSON.parse(savedCaps))
    } catch (e) {}
    setHydrated(true)
  }, [])

  // Save to localStorage on any change (always — covers signed-out users
  // and acts as a cache during signed-in sessions)
  useEffect(() => {
    if (!hydrated) return
    localStorage.setItem('ai_master', JSON.stringify(masterOn))
  }, [masterOn, hydrated])

  useEffect(() => {
    if (!hydrated) return
    localStorage.setItem('ai_capabilities', JSON.stringify(capabilities))
  }, [capabilities, hydrated])

  // Keep latest state in a ref so the debounced save reads fresh values
  useEffect(() => {
    latestStateRef.current = { masterOn, capabilities }
  }, [masterOn, capabilities])

  // Sync with Supabase when user signs in / out
  useEffect(() => {
    if (!hydrated || !isLoaded) return

    const userChanged = previousUserIdRef.current !== userId
    previousUserIdRef.current = userId

    // Signed out — reset the "initial load done" flag so next sign-in re-syncs
    if (!userId) {
      initialLoadDoneRef.current = false
      return
    }

    // Already loaded for this user — nothing to do
    if (initialLoadDoneRef.current && !userChanged) return

    let cancelled = false

    async function loadFromServer() {
      try {
        const res = await fetch('/api/ai/preferences')
        if (cancelled) return
        if (!res.ok) {
          // Failed to load — server preferences will be saved on next change
          // (no error UI here; the user didn't try to save anything)
          initialLoadDoneRef.current = true
          return
        }
        const data = await res.json()

        // Migration logic: if the server has all-defaults (everything off) AND
        // localStorage has something configured, push localStorage to server.
        // Otherwise, server wins.
        const serverIsDefault = !data.master_on &&
          Object.values(data.capabilities).every(v => v === false)

        const localHasConfig = latestStateRef.current.masterOn ||
          Object.values(latestStateRef.current.capabilities).some(v => v === true)

        if (serverIsDefault && localHasConfig) {
          // Push local to server, leave local state alone
          await fetch('/api/ai/preferences', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              master_on: latestStateRef.current.masterOn,
              capabilities: latestStateRef.current.capabilities,
            }),
          })
        } else {
          // Pull server state into local
          skipNextSaveRef.current = true
          setMasterOn(data.master_on)
          setCapabilities(data.capabilities)
        }

        initialLoadDoneRef.current = true
      } catch (err) {
        if (!cancelled) initialLoadDoneRef.current = true
      }
    }

    loadFromServer()
    return () => { cancelled = true }
  }, [hydrated, isLoaded, userId])

  // Debounced save to Supabase whenever state changes
  useEffect(() => {
    if (!hydrated || !isSignedIn || !initialLoadDoneRef.current) return

    // Skip the save triggered by loading server state into local
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false
      return
    }

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)

    saveTimerRef.current = setTimeout(async () => {
      try {
        const res = await fetch('/api/ai/preferences', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            master_on: latestStateRef.current.masterOn,
            capabilities: latestStateRef.current.capabilities,
          }),
        })
        if (!res.ok) {
          setSaveError('Could not save your AI preferences. Try toggling again.')
          return
        }
        setSaveError(null)
      } catch (err) {
        setSaveError('Could not save your AI preferences. Try toggling again.')
      }
    }, SAVE_DEBOUNCE_MS)

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    }
  }, [masterOn, capabilities, hydrated, isSignedIn])

  function toggleMaster() {
    if (!isSignedIn) return
    setSaveError(null)
    const next = !masterOn
    setMasterOn(next)
    if (!next) {
      setCapabilities(ALL_OFF)
    }
  }

  function toggleCapability(id) {
    if (!isSignedIn) return
    if (!masterOn) return
    setSaveError(null)
    setCapabilities(prev => ({ ...prev, [id]: !prev[id] }))
  }

  if (!hydrated) return null

  // Mask everything off when signed out (saved prefs preserved in localStorage)
  const effectiveMasterOn = isSignedIn ? masterOn : false
  const effectiveCapabilities = isSignedIn ? capabilities : ALL_OFF

  return (
    <AIContext.Provider value={{
      masterOn: effectiveMasterOn,
      capabilities: effectiveCapabilities,
      toggleMaster,
      toggleCapability,
      isSignedIn,
      saveError,
      clearSaveError: () => setSaveError(null),
    }}>
      {children}
    </AIContext.Provider>
  )
}

export function useAI() {
  return useContext(AIContext)
}