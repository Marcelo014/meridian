'use client'

import { useSyncExternalStore } from 'react'

// Theme lives on <html data-theme="dark|light">. The inline script in
// layout.js sets it from localStorage before first paint; these helpers
// keep it in sync afterwards.

export const THEME_STORAGE_KEY = 'theme'

export function getTheme() {
  if (typeof document === 'undefined') return 'dark'
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'
}

export function setTheme(theme) {
  const next = theme === 'light' ? 'light' : 'dark'
  document.documentElement.setAttribute('data-theme', next)
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next)
  } catch {}
}

function subscribe(callback) {
  const observer = new MutationObserver(callback)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => observer.disconnect()
}

/** Current theme, re-rendering when it changes. 'dark' on the server. */
export function useTheme() {
  return useSyncExternalStore(subscribe, getTheme, () => 'dark')
}

/** Reads resolved token values (e.g. for canvas charts that can't use var()). */
export function readTokens(names) {
  const style = getComputedStyle(document.documentElement)
  return Object.fromEntries(names.map(n => [n, style.getPropertyValue(`--${n}`).trim()]))
}
