'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { FeedFilter } from '@/lib/frequencies'
import type { PublicThought } from '@/lib/types'

export const RELOAD_PROMPT_CONFIG = {
  pollIntervalMs: 60_000,
  minCheckGapMs: 30_000,
  tabReturnThresholdMs: 45_000,
  scrollCheckMinPx: 2000,
  staleScrollMinPx: 2800,
  upwardScrollNudgePx: 120,
  bottomProximityPx: 450,
  staleAfterMs: 240_000,
  pollLimit: 100,
} as const

export function getMinNewThoughtsThreshold(totalLiveThoughts: number): number {
  if (totalLiveThoughts >= 250) return 5
  if (totalLiveThoughts >= 50) return 3
  return 1
}

export type PendingThought = {
  id: string
  frequency: string
}

export type FeedReloadPillMode = 'new' | 'stale' | null

const DEV_MOCK_PENDING: PendingThought[] =
  process.env.NODE_ENV === 'development'
    ? [
        { id: 'dev-mock-pending-1', frequency: 'daily-prompt' },
        { id: 'dev-mock-pending-2', frequency: '3am' },
        { id: 'dev-mock-pending-3', frequency: 'hot-takes' },
      ]
    : []

export function useFeedUpdates({
  initialThoughts,
  thoughts,
  activeTab,
  activeFilter,
  hasOpenOverlay,
  initialMockReload = false,
}: {
  initialThoughts: PublicThought[]
  thoughts: PublicThought[]
  activeTab: 'feed' | 'vault'
  activeFilter: FeedFilter
  hasOpenOverlay: boolean
  initialMockReload?: boolean
}) {
  const [pendingNewThoughts, setPendingNewThoughts] = useState<PendingThought[]>(() =>
    process.env.NODE_ENV === 'development' && initialMockReload
      ? DEV_MOCK_PENDING
      : []
  )
  const [dismissedAtCount, setDismissedAtCount] = useState(0)
  const [staleDismissed, setStaleDismissed] = useState(false)
  const [isFeedStale, setIsFeedStale] = useState(false)
  const [staleScrollReady, setStaleScrollReady] = useState(false)
  const [syncVersion, setSyncVersion] = useState(0)
  const [prevInitialThoughts, setPrevInitialThoughts] = useState(initialThoughts)

  if (prevInitialThoughts !== initialThoughts) {
    setPrevInitialThoughts(initialThoughts)
    setPendingNewThoughts([])
    setDismissedAtCount(0)
    setStaleDismissed(false)
    setIsFeedStale(false)
    setStaleScrollReady(false)
  }

  const localTouchedIdsRef = useRef<Set<string>>(new Set())
  const thoughtsRef = useRef<PublicThought[]>(thoughts)
  const lastCheckedAtRef = useRef<number>(0)
  const hiddenAtRef = useRef<number | null>(null)
  const maxScrollYRef = useRef<number>(0)
  const inFlightRef = useRef<boolean>(false)

  const isDevMockFeed = useMemo(
    () =>
      process.env.NODE_ENV === 'development' &&
      thoughts.some((t) => t.id.startsWith('dev-mock-')),
    [thoughts]
  )

  const canPoll = activeTab === 'feed' && !hasOpenOverlay && !isDevMockFeed

  useEffect(() => {
    thoughtsRef.current = thoughts
  }, [thoughts])

  // Reset stale timer whenever server thoughts refresh or manual reload completes
  useEffect(() => {
    lastCheckedAtRef.current = Date.now()
    const timer = setTimeout(() => {
      setIsFeedStale(true)
    }, RELOAD_PROMPT_CONFIG.staleAfterMs)

    return () => clearTimeout(timer)
  }, [initialThoughts, syncVersion])

  const markLocalThoughtId = useCallback((thoughtId: string) => {
    localTouchedIdsRef.current.add(thoughtId)
    setPendingNewThoughts((prev) =>
      prev.some((item) => item.id === thoughtId)
        ? prev.filter((item) => item.id !== thoughtId)
        : prev
    )
  }, [])

  const checkForUpdates = useCallback(async () => {
    if (!canPoll) return
    if (typeof document !== 'undefined' && document.hidden) return
    if (inFlightRef.current) return

    inFlightRef.current = true
    lastCheckedAtRef.current = Date.now()

    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('public_thoughts')
        .select('id, frequency, created_at')
        .order('created_at', { ascending: false })
        .limit(RELOAD_PROMPT_CONFIG.pollLimit)

      if (error || !Array.isArray(data)) return

      const currentThoughts = thoughtsRef.current
      const knownIds = new Set<string>(currentThoughts.map((t) => t.id))
      for (const id of localTouchedIdsRef.current) {
        knownIds.add(id)
      }

      // Ignore rows older than the oldest currently loaded thought so older posts
      // beyond the initial page cap are never miscounted as new (even after local deletes/blocks).
      let oldestLoadedMs = 0
      if (currentThoughts.length > 0) {
        let minMs = Infinity
        for (const t of currentThoughts) {
          const ms = new Date(t.created_at).getTime()
          if (!Number.isNaN(ms) && ms < minMs) {
            minMs = ms
          }
        }
        if (Number.isFinite(minMs)) {
          oldestLoadedMs = minMs
        }
      }

      const fresh: PendingThought[] = []
      for (const row of data) {
        if (typeof row.id !== 'string' || knownIds.has(row.id)) continue
        if (oldestLoadedMs > 0 && typeof row.created_at === 'string') {
          const createdMs = new Date(row.created_at).getTime()
          if (!Number.isNaN(createdMs) && createdMs <= oldestLoadedMs) {
            continue
          }
        }
        fresh.push({
          id: row.id,
          frequency: typeof row.frequency === 'string' ? row.frequency : 'daily-prompt',
        })
      }

      setPendingNewThoughts(fresh)
    } catch {
      // Ignore transient network errors during background polling
    } finally {
      inFlightRef.current = false
    }
  }, [canPoll])

  // Periodic background polling (60s)
  useEffect(() => {
    if (!canPoll) return
    const interval = setInterval(() => {
      void checkForUpdates()
    }, RELOAD_PROMPT_CONFIG.pollIntervalMs)

    return () => clearInterval(interval)
  }, [canPoll, checkForUpdates])

  // Visibility-change listener for tab return checks after 45s+ away
  useEffect(() => {
    if (typeof document === 'undefined') return

    const handleVisibilityChange = () => {
      if (document.hidden) {
        hiddenAtRef.current = Date.now()
        return
      }

      const awayMs =
        hiddenAtRef.current !== null ? Date.now() - hiddenAtRef.current : 0
      hiddenAtRef.current = null

      if (awayMs >= RELOAD_PROMPT_CONFIG.tabReturnThresholdMs && canPoll) {
        void checkForUpdates()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [canPoll, checkForUpdates])

  // Passive scroll listener for throttled deep-scroll checks and stale-feed intent
  useEffect(() => {
    if (activeTab !== 'feed' || typeof window === 'undefined') return

    const handleScroll = () => {
      const scrollY = window.scrollY
      if (scrollY > maxScrollYRef.current) {
        maxScrollYRef.current = scrollY
      }

      const scrollCheckThreshold = Math.max(
        RELOAD_PROMPT_CONFIG.scrollCheckMinPx,
        window.innerHeight * 2.5
      )
      const staleScrollThreshold = Math.max(
        RELOAD_PROMPT_CONFIG.staleScrollMinPx,
        window.innerHeight * 3.5
      )

      const passedStale = maxScrollYRef.current >= staleScrollThreshold
      const nudgedUpward =
        passedStale &&
        maxScrollYRef.current - scrollY >= RELOAD_PROMPT_CONFIG.upwardScrollNudgePx
      const nearBottom =
        passedStale &&
        document.documentElement.scrollHeight - (scrollY + window.innerHeight) <=
          RELOAD_PROMPT_CONFIG.bottomProximityPx

      setStaleScrollReady(passedStale && (nudgedUpward || nearBottom))

      if (
        canPoll &&
        scrollY >= scrollCheckThreshold &&
        Date.now() - lastCheckedAtRef.current >= RELOAD_PROMPT_CONFIG.minCheckGapMs
      ) {
        void checkForUpdates()
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [activeTab, canPoll, checkForUpdates])

  // Derive visible pending items excluding any IDs already present in thoughts
  const activePending = useMemo(() => {
    const presentIds = new Set(thoughts.map((t) => t.id))
    return pendingNewThoughts.filter((item) => !presentIds.has(item.id))
  }, [pendingNewThoughts, thoughts])

  const matchingNewCount = useMemo(() => {
    if (activeFilter === 'all') return activePending.length
    return activePending.filter((item) => item.frequency === activeFilter).length
  }, [activePending, activeFilter])

  const minThreshold = getMinNewThoughtsThreshold(thoughts.length)

  const canShowPill = activeTab === 'feed' && !hasOpenOverlay
  const showPrimary =
    canShowPill &&
    matchingNewCount >= minThreshold &&
    matchingNewCount > dismissedAtCount
  const showSecondary =
    canShowPill &&
    !showPrimary &&
    isFeedStale &&
    staleScrollReady &&
    !staleDismissed

  const pillMode: FeedReloadPillMode = showPrimary
    ? 'new'
    : showSecondary
      ? 'stale'
      : null

  const dismissPill = useCallback(() => {
    if (showPrimary) {
      setDismissedAtCount(matchingNewCount + minThreshold - 1)
    } else if (showSecondary) {
      setStaleDismissed(true)
    }
  }, [showPrimary, showSecondary, matchingNewCount, minThreshold])

  const resetAfterReload = useCallback(() => {
    setPendingNewThoughts([])
    setDismissedAtCount(0)
    setStaleDismissed(false)
    setIsFeedStale(false)
    setStaleScrollReady(false)
    maxScrollYRef.current = 0
    lastCheckedAtRef.current = Date.now()
    setSyncVersion((v) => v + 1)
  }, [])

  const resetOnTabSwitch = useCallback(() => {
    setStaleDismissed(false)
    setStaleScrollReady(false)
    maxScrollYRef.current = 0
  }, [])

  return {
    pillMode,
    matchingNewCount,
    dismissPill,
    resetAfterReload,
    resetOnTabSwitch,
    markLocalThoughtId,
  }
}
