'use client'

import { useSyncExternalStore } from 'react'

export type VisualViewportState = {
  height: number
  offsetTop: number
  keyboardOpen: boolean
}

const MOBILE_MEDIA_QUERY = '(max-width: 767px)'
const KEYBOARD_OPEN_THRESHOLD_PX = 120

let cachedSnapshot: VisualViewportState | null = null
let baselineHeight = 0

function isMobileVisualViewportSupported(): boolean {
  if (typeof window === 'undefined' || !window.visualViewport) {
    return false
  }
  return window.matchMedia(MOBILE_MEDIA_QUERY).matches
}

function getInactiveSnapshot(): VisualViewportState | null {
  return null
}

function getActiveSnapshot(): VisualViewportState | null {
  if (!isMobileVisualViewportSupported()) {
    cachedSnapshot = null
    baselineHeight = 0
    return null
  }

  const vv = window.visualViewport
  if (!vv) {
    cachedSnapshot = null
    baselineHeight = 0
    return null
  }

  const height = Math.round(vv.height)
  const offsetTop = Math.round(vv.offsetTop)
  const innerHeight = Math.round(window.innerHeight)

  // Track the largest layout height seen in this orientation so keyboardOpen
  // stays accurate on both iOS Safari (visualViewport shrinks) and Android
  // Chrome with interactiveWidget: 'resizes-content' (both shrink).
  baselineHeight = Math.max(baselineHeight, innerHeight, height)
  const keyboardOpen = baselineHeight - height > KEYBOARD_OPEN_THRESHOLD_PX

  if (
    cachedSnapshot &&
    cachedSnapshot.height === height &&
    cachedSnapshot.offsetTop === offsetTop &&
    cachedSnapshot.keyboardOpen === keyboardOpen
  ) {
    return cachedSnapshot
  }

  cachedSnapshot = { height, offsetTop, keyboardOpen }
  return cachedSnapshot
}

function subscribeNoop(): () => void {
  return () => {}
}

function subscribeVisualViewport(onStoreChange: () => void): () => void {
  if (!isMobileVisualViewportSupported()) {
    cachedSnapshot = null
    baselineHeight = 0
    return () => {}
  }

  const vv = window.visualViewport
  if (!vv) {
    return () => {}
  }

  const handleViewportChange = () => {
    onStoreChange()
  }

  const handleOrientationChange = () => {
    baselineHeight = 0
    onStoreChange()
  }

  vv.addEventListener('resize', handleViewportChange)
  vv.addEventListener('scroll', handleViewportChange)
  window.addEventListener('resize', handleViewportChange)
  window.addEventListener('orientationchange', handleOrientationChange)

  return () => {
    vv.removeEventListener('resize', handleViewportChange)
    vv.removeEventListener('scroll', handleViewportChange)
    window.removeEventListener('resize', handleViewportChange)
    window.removeEventListener('orientationchange', handleOrientationChange)
    baselineHeight = 0
    cachedSnapshot = null
  }
}

export function useVisualViewport(active: boolean): VisualViewportState | null {
  return useSyncExternalStore(
    active ? subscribeVisualViewport : subscribeNoop,
    active ? getActiveSnapshot : getInactiveSnapshot,
    getInactiveSnapshot
  )
}
