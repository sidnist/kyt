'use client'

import { useCallback, useSyncExternalStore } from 'react'

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed'
    platform: string
  }>
  prompt(): Promise<void>
}

export type InstallPlatformMode =
  | 'android-native'
  | 'ios-safari'
  | 'ios-inapp'
  | 'none'

const INSTALL_DISMISSED_AT_KEY = 'kyt-install-dismissed-at'
const INSTALL_COMPLETED_KEY = 'kyt-pwa-installed'
const INSTALL_DISMISS_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000

const IOS_UA_RE = /iPhone|iPad|iPod/i
const IOS_INAPP_UA_RE =
  /FBAN|FBAV|Instagram|Line|MicroMessenger|Snapchat|TikTok|Bytedance|Twitter|WhatsApp|LinkedInApp/i
const ANDROID_UA_RE = /Android/i

type InstallSnapshot = {
  isInstalled: boolean
  platformMode: InstallPlatformMode
  canAutoShow: boolean
  canShowInSettings: boolean
  hasNativePrompt: boolean
}

const SERVER_SNAPSHOT: InstallSnapshot = {
  isInstalled: false,
  platformMode: 'none',
  canAutoShow: false,
  canShowInSettings: false,
  hasNativePrompt: false,
}

let deferredPrompt: BeforeInstallPromptEvent | null = null
let cachedSnapshot: InstallSnapshot = SERVER_SNAPSHOT
let initialized = false
const listeners = new Set<() => void>()

function emitChange() {
  for (const listener of listeners) {
    listener()
  }
}

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeStorage(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Ignore storage blocks in private browsing
  }
}

function removeStorage(key: string) {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // Ignore storage blocks in private browsing
  }
}

function computeClientSnapshot(): InstallSnapshot {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return SERVER_SNAPSHOT
  }

  const standaloneMedia =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches
  const navigatorStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  const persistedInstalled = readStorage(INSTALL_COMPLETED_KEY) === '1'
  const isInstalled = standaloneMedia || navigatorStandalone || persistedInstalled

  const ua = navigator.userAgent || ''
  const isIos =
    IOS_UA_RE.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const isIosInApp = isIos && IOS_INAPP_UA_RE.test(ua)
  const isAndroid = ANDROID_UA_RE.test(ua)

  const hasNativePrompt = Boolean(deferredPrompt)

  let platformMode: InstallPlatformMode = 'none'
  if (!isInstalled) {
    if (isAndroid && hasNativePrompt) {
      platformMode = 'android-native'
    } else if (isIosInApp) {
      platformMode = 'ios-inapp'
    } else if (isIos) {
      platformMode = 'ios-safari'
    }
  }

  const dismissedRaw = readStorage(INSTALL_DISMISSED_AT_KEY)
  const dismissedAt = dismissedRaw ? Number(dismissedRaw) : 0
  const inCooldown =
    Number.isFinite(dismissedAt) &&
    dismissedAt > 0 &&
    Date.now() - dismissedAt < INSTALL_DISMISS_COOLDOWN_MS

  const canShowInSettings = !isInstalled && platformMode !== 'none'
  const canAutoShow = canShowInSettings && !inCooldown

  return {
    isInstalled,
    platformMode,
    canAutoShow,
    canShowInSettings,
    hasNativePrompt,
  }
}

function refreshSnapshot(notify = true) {
  const next = computeClientSnapshot()
  if (
    next.isInstalled === cachedSnapshot.isInstalled &&
    next.platformMode === cachedSnapshot.platformMode &&
    next.canAutoShow === cachedSnapshot.canAutoShow &&
    next.canShowInSettings === cachedSnapshot.canShowInSettings &&
    next.hasNativePrompt === cachedSnapshot.hasNativePrompt
  ) {
    return
  }
  cachedSnapshot = next
  if (notify) emitChange()
}

let teardownListeners: (() => void) | null = null

function ensureClientListeners() {
  if (initialized || typeof window === 'undefined') return
  initialized = true

  const handleBeforeInstallPrompt = (event: Event) => {
    event.preventDefault()
    deferredPrompt = event as BeforeInstallPromptEvent
    // Chromium only fires beforeinstallprompt when the app is not currently installed
    removeStorage(INSTALL_COMPLETED_KEY)
    refreshSnapshot(true)
  }

  const handleAppInstalled = () => {
    deferredPrompt = null
    writeStorage(INSTALL_COMPLETED_KEY, '1')
    refreshSnapshot(true)
  }

  const handleStorage = (event: StorageEvent) => {
    if (
      event.key === INSTALL_DISMISSED_AT_KEY ||
      event.key === INSTALL_COMPLETED_KEY ||
      event.key === null
    ) {
      refreshSnapshot(true)
    }
  }

  const standaloneMq =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(display-mode: standalone)')
      : null
  const handleDisplayModeChange = () => refreshSnapshot(true)

  window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
  window.addEventListener('appinstalled', handleAppInstalled)
  window.addEventListener('storage', handleStorage)
  standaloneMq?.addEventListener('change', handleDisplayModeChange)

  refreshSnapshot(false)

  teardownListeners = () => {
    window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.removeEventListener('appinstalled', handleAppInstalled)
    window.removeEventListener('storage', handleStorage)
    standaloneMq?.removeEventListener('change', handleDisplayModeChange)
    initialized = false
    teardownListeners = null
  }
}

function subscribe(listener: () => void) {
  ensureClientListeners()
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && teardownListeners) {
      teardownListeners()
    }
  }
}

function getSnapshot(): InstallSnapshot {
  if (typeof window === 'undefined') return SERVER_SNAPSHOT
  if (!initialized) {
    ensureClientListeners()
  }
  return cachedSnapshot
}

function getServerSnapshot(): InstallSnapshot {
  return SERVER_SNAPSHOT
}

export function dismissInstallPrompt() {
  if (typeof window === 'undefined') return
  writeStorage(INSTALL_DISMISSED_AT_KEY, String(Date.now()))
  refreshSnapshot(true)
}

export async function triggerNativeInstallPrompt(): Promise<
  'accepted' | 'dismissed' | 'unavailable'
> {
  if (!deferredPrompt) return 'unavailable'
  const event = deferredPrompt
  deferredPrompt = null
  refreshSnapshot(true)

  try {
    await event.prompt()
    const choice = await event.userChoice
    if (choice.outcome === 'accepted') {
      writeStorage(INSTALL_COMPLETED_KEY, '1')
      refreshSnapshot(true)
      return 'accepted'
    }
    dismissInstallPrompt()
    return 'dismissed'
  } catch {
    return 'unavailable'
  }
}

export function useInstallPrompt() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const dismiss = useCallback(() => {
    dismissInstallPrompt()
  }, [])

  const triggerNativeInstall = useCallback(() => {
    return triggerNativeInstallPrompt()
  }, [])

  return {
    ...snapshot,
    dismiss,
    triggerNativeInstall,
  }
}
