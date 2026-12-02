'use client'

import { useCallback, useSyncExternalStore } from 'react'

export type Theme = 'dark' | 'light'

const STORAGE_KEY = 'kyt-theme'
const CHANGE_EVENT = 'kyt-theme-change'

function applyThemeToDom(next: Theme) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  if (next === 'light') {
    root.classList.remove('dark')
    root.style.colorScheme = 'light'
  } else {
    root.classList.add('dark')
    root.style.colorScheme = 'dark'
  }
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) {
    meta.setAttribute('content', next === 'light' ? '#FAF9F6' : '#09090B')
  }
}

export function getTheme(): Theme {
  if (typeof document === 'undefined') return 'dark'
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

export function setTheme(next: Theme) {
  applyThemeToDom(next)
  try {
    localStorage.setItem(STORAGE_KEY, next)
  } catch {
    // Ignore storage errors in restricted/private browsing contexts
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(CHANGE_EVENT))
  }
}

export function toggleTheme() {
  setTheme(getTheme() === 'dark' ? 'light' : 'dark')
}

function subscribe(onStoreChange: () => void) {
  if (typeof window === 'undefined') return () => {}

  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      const next: Theme = e.newValue === 'light' ? 'light' : 'dark'
      applyThemeToDom(next)
      onStoreChange()
    }
  }

  window.addEventListener(CHANGE_EVENT, onStoreChange)
  window.addEventListener('storage', handleStorage)
  return () => {
    window.removeEventListener(CHANGE_EVENT, onStoreChange)
    window.removeEventListener('storage', handleStorage)
  }
}

function getServerSnapshot(): Theme {
  return 'dark'
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getTheme, getServerSnapshot)
  const handleSetTheme = useCallback((next: Theme) => setTheme(next), [])
  const handleToggleTheme = useCallback(() => toggleTheme(), [])

  return {
    theme,
    setTheme: handleSetTheme,
    toggleTheme: handleToggleTheme,
  }
}
