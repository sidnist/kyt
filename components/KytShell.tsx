'use client'

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowUp,
  Bell,
  Clock,
  Flame,
  Info,
  Lock,
  Moon,
  Plus,
  Radio,
  RefreshCw,
  Settings,
  Shield,
  Sun,
  TrendingUp,
  X,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toggleTheme } from '@/lib/theme'
import {
  LINK_ATTRIBUTION_STORAGE_KEY,
  LINK_ATTRIBUTION_TTL_MS,
  normalizeRef,
  trackEvent,
} from '@/lib/tracking'
import { useFeedUpdates, type FeedReloadPillMode } from '@/lib/useFeedUpdates'
import { useInstallPrompt } from '@/lib/useInstallPrompt'
import {
  FEED_FILTERS,
  FREQUENCY_MAP,
  type FeedFilter,
  type FrequencyId,
} from '@/lib/frequencies'
import { computeThoughtTags } from '@/lib/tags'
import { EMPTY_UNLOCK_STATUS, type UnlockStatus } from '@/lib/unlocks'
import type {
  ActivityItem,
  Cycle,
  PublicThought,
  Survivor,
  UserSettings,
  VaultThought,
} from '@/lib/types'
import InfoModal from './InfoModal'
import LogoMark from './LogoMark'
import BrandLoader from './BrandLoader'
import CycleCountdown from './CycleCountdown'
import ThoughtCard from './ThoughtCard'
import MasonryColumns, { estimateThoughtHeight } from './MasonryColumns'
import type { ReportTarget } from './ReportModal'
import InstallPromptBanner, { IosInstallSheet } from './InstallPromptBanner'

const VaultView = dynamic(() => import('./VaultView'), {
  ssr: false,
  loading: () => <BrandLoader fullScreen={false} label="opening vault" />,
})
const ComposerDrawer = dynamic(() => import('./ComposerDrawer'), { ssr: false })
const ReplyDrawer = dynamic(() => import('./ReplyDrawer'), { ssr: false })
const SettingsDrawer = dynamic(() => import('./SettingsDrawer'), { ssr: false })
const ActivityDrawer = dynamic(() => import('./ActivityDrawer'), { ssr: false })
const ShareModal = dynamic(() => import('./ShareModal'), { ssr: false })
const ReportModal = dynamic(() => import('./ReportModal'), { ssr: false })
const SignInModal = dynamic(() => import('./SignInModal'), { ssr: false })

const INTRO_SEEN_KEY = 'kyt-intro-seen'
const VAULT_REFRESH_COOLDOWN_MS = 5 * 60_000
const FALLBACK_SETTINGS: UserSettings = {
  default_surface: 'obsidian',
  default_font: 'clean',
  sound_on: true,
}

export default function KytShell({
  initialCycle,
  initialThoughts,
  initialVault,
  initialSurvivors,
  initialRemainingInCycle,
  initialSettings,
  initialActivity,
  unlockStatus,
  userEmail,
  isSignedIn,
  isAdmin,
  initialMockReload = false,
}: {
  initialCycle: Cycle | null
  initialThoughts: PublicThought[]
  initialVault: VaultThought[]
  initialSurvivors: Survivor[]
  initialRemainingInCycle: number | null
  initialSettings: UserSettings
  initialActivity: ActivityItem[]
  unlockStatus: UnlockStatus
  userEmail: string | null
  isSignedIn: boolean
  isAdmin: boolean
  initialMockReload?: boolean
}) {
  const router = useRouter()
  const prefersReducedMotion = useReducedMotion()
  const [isRefreshingFeed, startRefreshTransition] = useTransition()
  const [reloadingFromMode, setReloadingFromMode] = useState<FeedReloadPillMode>(null)
  const [thoughts, setThoughts] = useState<PublicThought[]>(initialThoughts)
  const [vaultThoughts, setVaultThoughts] = useState<VaultThought[]>(initialVault)
  const [survivors, setSurvivors] = useState<Survivor[]>(initialSurvivors)
  const [vaultLoaded, setVaultLoaded] = useState(
    initialVault.length > 0 || initialSurvivors.length > 0
  )
  const [loadingVault, setLoadingVault] = useState(false)
  const [remainingInCycle, setRemainingInCycle] = useState<number | null>(
    initialRemainingInCycle
  )
  const [settings, setSettings] = useState<UserSettings>(initialSettings)
  const [activity, setActivity] = useState<ActivityItem[]>(initialActivity)
  const [currentUnlocks, setCurrentUnlocks] = useState<UnlockStatus>(unlockStatus)
  const [hydratingMeState, setHydratingMeState] = useState(
    () =>
      isSignedIn &&
      !(
        process.env.NODE_ENV === 'development' &&
        (initialThoughts.some((t) => t.id.startsWith('dev-mock-')) ||
          initialActivity.some((a) => a.id.startsWith('dev-mock-')))
      )
  )
  const [loadingActivity, setLoadingActivity] = useState(false)
  const [activeTab, setActiveTab] = useState<'feed' | 'vault'>('feed')
  const [activeFilter, setActiveFilter] = useState<FeedFilter>('all')
  const [composerFrequency, setComposerFrequency] = useState<FrequencyId>('daily-prompt')
  const [sortBy, setSortBy] = useState<'fresh' | 'top'>('fresh')
  const [showAuth, setShowAuth] = useState(false)
  const [authMounted, setAuthMounted] = useState(false)
  const [showInfo, setShowInfo] = useState(false)
  const [infoOpenedManually, setInfoOpenedManually] = useState(false)
  const [isFirstVisitInfo, setIsFirstVisitInfo] = useState(false)
  const [showComposer, setShowComposer] = useState(false)
  const [composerMounted, setComposerMounted] = useState(false)
  const [showActivity, setShowActivity] = useState(false)
  const [activityMounted, setActivityMounted] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [settingsMounted, setSettingsMounted] = useState(false)
  const [activeThread, setActiveThread] = useState<PublicThought | null>(null)
  const [replyMounted, setReplyMounted] = useState(false)
  const [shareThought, setShareThought] = useState<PublicThought | null>(null)
  const [shareMounted, setShareMounted] = useState(false)
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null)
  const [reportMounted, setReportMounted] = useState(false)
  const [reportedIds, setReportedIds] = useState<Record<string, true>>({})
  const [introCompleted, setIntroCompleted] = useState(false)
  const [hasWaitedForInstall, setHasWaitedForInstall] = useState(false)
  const [justPostedThought, setJustPostedThought] = useState(false)
  const [showIosInstallGuide, setShowIosInstallGuide] = useState(false)
  const wipeRefreshed = useRef(false)
  const lastVaultRefreshAtRef = useRef<number>(0)
  const vaultFetchInFlightRef = useRef(false)
  const userModifiedSettingsRef = useRef(false)
  const prevCycleIdRef = useRef<number | null>(initialCycle?.id ?? null)
  const installPrompt = useInstallPrompt()

  const isDevMock =
    process.env.NODE_ENV === 'development' &&
    (thoughts.some((t) => t.id.startsWith('dev-mock-')) ||
      activity.some((a) => a.id.startsWith('dev-mock-')))

  useEffect(() => {
    setThoughts(initialThoughts)
  }, [initialThoughts])

  useEffect(() => {
    wipeRefreshed.current = false
  }, [initialCycle?.ends_at])

  // Non-blocking hydration of signed-in state (settings, notifications, unlocks, cycle quota)
  useEffect(() => {
    const cycleChanged = prevCycleIdRef.current !== (initialCycle?.id ?? null)
    prevCycleIdRef.current = initialCycle?.id ?? null
    if (cycleChanged) {
      lastVaultRefreshAtRef.current = 0
      setVaultLoaded(false)
    }

    if (!isSignedIn) {
      setHydratingMeState(false)
      setVaultThoughts([])
      setVaultLoaded(false)
      lastVaultRefreshAtRef.current = 0
      setRemainingInCycle(null)
      setSettings(FALLBACK_SETTINGS)
      if (!isDevMock) {
        setActivity([])
      }
      setCurrentUnlocks(EMPTY_UNLOCK_STATUS)
      return
    }

    if (isDevMock) {
      setHydratingMeState(false)
      return
    }

    const controller = new AbortController()
    setHydratingMeState(true)

    fetch('/api/me/state', { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || controller.signal.aborted) return
        if (!userModifiedSettingsRef.current && data.settings) {
          setSettings(data.settings)
        }
        if (Array.isArray(data.activity)) {
          setActivity(data.activity)
        }
        if (data.unlockStatus) {
          setCurrentUnlocks(data.unlockStatus)
        }
        if (typeof data.remainingInCycle === 'number') {
          setRemainingInCycle(data.remainingInCycle)
        }
      })
      .catch(() => {
        // Keep safe defaults if offline or aborted
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setHydratingMeState(false)
        }
      })

    return () => {
      controller.abort()
    }
  }, [isSignedIn, isDevMock, initialCycle?.id])

  const handleCycleWipe = useCallback(() => {
    if (wipeRefreshed.current) return
    wipeRefreshed.current = true
    setTimeout(() => router.refresh(), 3000)
  }, [router])

  const hasOpenOverlay =
    showComposer ||
    showSettings ||
    showActivity ||
    showInfo ||
    showIosInstallGuide ||
    Boolean(activeThread) ||
    Boolean(shareThought) ||
    Boolean(reportTarget) ||
    showAuth

  const {
    pillMode,
    matchingNewCount,
    dismissPill,
    resetAfterReload,
    resetOnTabSwitch,
    markLocalThoughtId,
  } = useFeedUpdates({
    initialThoughts,
    thoughts,
    activeTab,
    activeFilter,
    hasOpenOverlay,
    initialMockReload,
  })

  const visiblePillMode: FeedReloadPillMode = isRefreshingFeed
    ? (reloadingFromMode ?? pillMode ?? 'stale')
    : pillMode

  useEffect(() => {
    const checkTimer = setTimeout(() => {
      try {
        if (isSignedIn || localStorage.getItem(INTRO_SEEN_KEY) === '1') {
          setIntroCompleted(true)
        }
      } catch {
        if (isSignedIn) setIntroCompleted(true)
      }
    }, 0)

    const waitTimer = setTimeout(() => {
      setHasWaitedForInstall(true)
    }, 15_000)

    return () => {
      clearTimeout(checkTimer)
      clearTimeout(waitTimer)
    }
  }, [isSignedIn])

  const installTimingReady =
    installPrompt.platformMode === 'android-native' ||
    hasWaitedForInstall ||
    justPostedThought

  const showInstallBanner =
    installPrompt.canAutoShow &&
    introCompleted &&
    installTimingReady &&
    !hasOpenOverlay &&
    !visiblePillMode

  const loadVault = useCallback(
    async (force = false) => {
      if (vaultFetchInFlightRef.current) return
      const now = Date.now()
      if (
        !force &&
        vaultLoaded &&
        now - lastVaultRefreshAtRef.current < VAULT_REFRESH_COOLDOWN_MS
      ) {
        return
      }

      vaultFetchInFlightRef.current = true
      if (!vaultLoaded) {
        setLoadingVault(true)
      }

      try {
        const res = await fetch('/api/vault')
        if (res.ok) {
          const data = await res.json()
          if (Array.isArray(data.vault)) {
            setVaultThoughts(data.vault)
          }
          if (Array.isArray(data.survivors)) {
            setSurvivors(data.survivors)
          }
          setVaultLoaded(true)
          lastVaultRefreshAtRef.current = Date.now()
        }
      } catch {
        // Keep existing cached vault state if offline
      } finally {
        vaultFetchInFlightRef.current = false
        setLoadingVault(false)
      }
    },
    [vaultLoaded]
  )

  function handleSwitchTab(nextTab: 'feed' | 'vault') {
    if (nextTab !== activeTab) {
      resetOnTabSwitch()
    }
    setActiveTab(nextTab)
    if (nextTab === 'vault') {
      void loadVault()
    }
  }

  function handleReloadFeed() {
    if (isRefreshingFeed) return
    trackEvent({ kind: 'metric', event: 'reload_pill_clicked' })
    setReloadingFromMode(pillMode)
    resetAfterReload()
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    startRefreshTransition(() => {
      router.refresh()
    })
  }

  function handleDismissReloadPill() {
    trackEvent({ kind: 'metric', event: 'reload_pill_dismissed' })
    dismissPill()
  }

  function handleDailyPromptClick() {
    trackEvent({ kind: 'metric', event: 'daily_prompt_clicked' })
    openComposer('daily-prompt')
  }

  useEffect(() => {
    const forceDevIntro =
      process.env.NODE_ENV === 'development' &&
      typeof window !== 'undefined' &&
      window.location.search.includes('mock_intro=1')

    if (forceDevIntro) {
      setInfoOpenedManually(false)
      setIsFirstVisitInfo(true)
      setShowInfo(true)
      return
    }

    if (isSignedIn || isDevMock) return

    try {
      if (localStorage.getItem(INTRO_SEEN_KEY) !== '1') {
        setInfoOpenedManually(false)
        setIsFirstVisitInfo(true)
        setShowInfo(true)
      }
    } catch {
      // Ignore storage blocks in private browsing
    }
    // Run once after client mount to avoid SSR hydration mismatches
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!isSignedIn) return
    try {
      const raw = sessionStorage.getItem(LINK_ATTRIBUTION_STORAGE_KEY)
      if (!raw) return
      sessionStorage.removeItem(LINK_ATTRIBUTION_STORAGE_KEY)

      const parsed = JSON.parse(raw) as {
        thoughtId?: unknown
        ref?: unknown
        referrerDomain?: unknown
        ts?: unknown
      }
      if (
        typeof parsed.ts !== 'number' ||
        Date.now() - parsed.ts > LINK_ATTRIBUTION_TTL_MS
      ) {
        return
      }

      trackEvent({
        kind: 'link_click',
        thoughtId: typeof parsed.thoughtId === 'string' ? parsed.thoughtId : null,
        ref: normalizeRef(typeof parsed.ref === 'string' ? parsed.ref : null),
        referrerDomain:
          typeof parsed.referrerDomain === 'string' ? parsed.referrerDomain : 'direct',
        eventType: 'sign_in',
      })
    } catch {
      // Ignore malformed or blocked sessionStorage
    }
  }, [isSignedIn])

  function markIntroSeen() {
    try {
      localStorage.setItem(INTRO_SEEN_KEY, '1')
    } catch {
      // Ignore storage blocks in private browsing
    }
  }

  function handleCloseInfo() {
    markIntroSeen()
    setIntroCompleted(true)
    setShowInfo(false)
  }

  function handleOpenInfoManually() {
    setInfoOpenedManually(true)
    setIsFirstVisitInfo(false)
    setShowInfo(true)
  }

  function openAuthModal() {
    setAuthMounted(true)
    setShowAuth(true)
  }

  function openSettingsDrawer() {
    setSettingsMounted(true)
    setShowSettings(true)
  }

  function openThread(selected: PublicThought) {
    setReplyMounted(true)
    setActiveThread(selected)
  }

  function openShare(selected: PublicThought) {
    setShareMounted(true)
    setShareThought(selected)
  }

  function openReport(target: ReportTarget) {
    setReportMounted(true)
    setReportTarget(target)
  }

  function handleInfoSignIn() {
    markIntroSeen()
    setIntroCompleted(true)
    setShowInfo(false)
    openAuthModal()
  }

  function handleNativeInstall() {
    void installPrompt.triggerNativeInstall()
  }

  function handleSettingsInstall() {
    setShowSettings(false)
    if (installPrompt.platformMode === 'android-native') {
      void installPrompt.triggerNativeInstall()
    } else if (
      installPrompt.platformMode === 'ios-safari' ||
      installPrompt.platformMode === 'ios-inapp'
    ) {
      setShowIosInstallGuide(true)
    }
  }

  const unreadCount = useMemo(
    () => activity.filter((item) => !item.is_read).length,
    [activity]
  )

  const thoughtTags = useMemo(() => computeThoughtTags(thoughts), [thoughts])

  const visibleThoughts = useMemo(() => {
    const filtered =
      activeFilter === 'all'
        ? thoughts
        : thoughts.filter((t) => t.frequency === activeFilter)

    const list = [...filtered]
    if (sortBy === 'top') {
      return list.sort(
        (a, b) =>
          b.echo_count - a.echo_count ||
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )
    }
    return list.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
  }, [thoughts, activeFilter, sortBy])

  function requireAuth(action: () => void) {
    if (!isSignedIn) {
      openAuthModal()
      return
    }
    action()
  }

  function openComposer(freq?: FrequencyId) {
    const targetFreq: FrequencyId =
      freq ?? (activeFilter === 'all' ? 'daily-prompt' : activeFilter)
    requireAuth(() => {
      setComposerFrequency(targetFreq)
      setComposerMounted(true)
      setShowComposer(true)
    })
  }

  async function handleOpenActivity() {
    setActivityMounted(true)
    setShowActivity(true)
    if (isDevMock) return
    setLoadingActivity(true)
    try {
      const res = await fetch('/api/notifications')
      if (res.ok) {
        const data = await res.json()
        if (Array.isArray(data.notifications)) {
          setActivity(data.notifications)
        }
      }
    } catch {
      // Keep existing activity list if offline
    } finally {
      setLoadingActivity(false)
    }
  }

  const handleMarkedRead = useCallback(() => {
    setActivity((prev) => prev.map((item) => ({ ...item, is_read: true })))
  }, [])

  async function handleDismissNotification(id: string) {
    const prev = activity
    setActivity((current) => current.filter((item) => item.id !== id))
    if (isDevMock || id.startsWith('dev-mock-')) return

    try {
      const res = await fetch('/api/notifications', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      if (!res.ok) {
        setActivity(prev)
      }
    } catch {
      setActivity(prev)
    }
  }

  async function handleClearAllNotifications() {
    const prev = activity
    if (prev.length === 0) return
    setActivity([])
    if (isDevMock || prev.every((item) => item.id.startsWith('dev-mock-'))) return

    try {
      const res = await fetch('/api/notifications', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ all: true }),
      })
      if (!res.ok) {
        setActivity(prev)
      }
    } catch {
      setActivity(prev)
    }
  }

  function handleSelectNotificationThought(thoughtId: string) {
    const liveMatch = thoughts.find((t) => t.id === thoughtId)
    setShowActivity(false)
    if (liveMatch) {
      setActiveTab('feed')
      openThread(liveMatch)
    } else {
      handleSwitchTab('vault')
    }
  }

  function handleToggleSound() {
    userModifiedSettingsRef.current = true
    const next: UserSettings = { ...settings, sound_on: !settings.sound_on }
    setSettings(next)
    if (isSignedIn) {
      fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      }).catch(() => {})
    }
  }

  function handleSettingsChange(next: UserSettings) {
    userModifiedSettingsRef.current = true
    setSettings(next)
  }

  async function handleSignOut() {
    setShowSettings(false)
    userModifiedSettingsRef.current = false
    const supabase = createClient()
    await supabase.auth.signOut()
    router.refresh()
  }

  function handleThoughtCreated(
    newThought: PublicThought,
    nextRemaining?: number,
    nextUnlocks?: UnlockStatus,
    newNotifications?: ActivityItem[]
  ) {
    markLocalThoughtId(newThought.id)
    setJustPostedThought(true)
    setIntroCompleted(true)
    setThoughts((prev) => [newThought, ...prev])
    setVaultThoughts((prev) => [
      {
        id: newThought.id,
        content: newThought.content,
        surface: newThought.surface,
        font: newThought.font,
        frequency: newThought.frequency,
        echo_count: newThought.echo_count,
        reply_count: newThought.reply_count,
        is_live: true,
        created_at: newThought.created_at,
        cycle_number: initialCycle?.cycle_number ?? 1,
        prompt: initialCycle?.prompt ?? null,
      },
      ...prev,
    ])
    if (typeof nextRemaining === 'number') {
      setRemainingInCycle(nextRemaining)
    } else if (remainingInCycle !== null) {
      setRemainingInCycle(Math.max(0, remainingInCycle - 1))
    }
    if (nextUnlocks) {
      setCurrentUnlocks(nextUnlocks)
    }
    if (Array.isArray(newNotifications) && newNotifications.length > 0) {
      setActivity((prev) => {
        const seenIds = new Set<string>()
        return [...newNotifications, ...prev]
          .filter((item) => {
            if (seenIds.has(item.id)) return false
            seenIds.add(item.id)
            return true
          })
          .slice(0, 30)
      })
    }
  }

  function handleEchoChange(thoughtId: string, echoed: boolean, echoCount: number) {
    setThoughts((prev) =>
      prev.map((item) =>
        item.id === thoughtId
          ? { ...item, has_echoed: echoed, echo_count: echoCount }
          : item
      )
    )
    setVaultThoughts((prev) =>
      prev.map((item) =>
        item.id === thoughtId ? { ...item, echo_count: echoCount } : item
      )
    )
  }

  function handleVaultDelete(deletedId: string) {
    markLocalThoughtId(deletedId)
    setVaultThoughts((prev) => prev.filter((item) => item.id !== deletedId))
    setThoughts((prev) => prev.filter((item) => item.id !== deletedId))
  }

  const cycleLabel = `Cycle #${String(initialCycle?.cycle_number ?? 1).padStart(3, '0')}`
  const promptText = initialCycle?.prompt ?? 'Say the thing you almost texted today.'

  return (
    <div className="flex-1 min-w-0 w-full max-w-[430px] md:max-w-3xl lg:max-w-6xl mx-auto flex flex-col lg:flex-row bg-[#FAF9F6] dark:bg-[#09090B] lg:border-x lg:border-stone-200/90 dark:lg:border-zinc-900">
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-80 shrink-0 sticky top-0 h-dvh border-r border-stone-200/90 dark:border-zinc-900 p-6 justify-between bg-[#FAF9F6] dark:bg-[#09090B]">
        <div className="space-y-6">
          {/* Brand + Wipe Countdown */}
          <div className="flex items-center justify-between gap-2">
            <LogoMark
              aria-label="kyt"
              className="h-6 w-auto shrink-0 text-zinc-950 dark:text-white"
            />
            <CycleCountdown
              endsAt={initialCycle?.ends_at}
              onWipe={handleCycleWipe}
              className="px-2.5 py-1"
            />
          </div>

          {/* Primary CTA */}
          <button
            type="button"
            onClick={() => openComposer()}
            className="w-full py-3 rounded-2xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 font-mono text-xs font-semibold transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Key your thought
          </button>

          {/* Navigation */}
          <nav className="space-y-1.5 font-mono text-xs">
            <button
              type="button"
              onClick={() => handleSwitchTab('feed')}
              className={`w-full px-3.5 py-2.5 rounded-xl flex items-center gap-3 transition cursor-pointer ${
                activeTab === 'feed'
                  ? 'bg-zinc-900 text-white font-medium border border-zinc-900 dark:bg-zinc-900 dark:text-white dark:border-zinc-800'
                  : 'text-zinc-600 hover:text-zinc-900 hover:bg-stone-200/60 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-950 border border-transparent'
              }`}
            >
              <Flame className="w-4 h-4" />
              Live Feed
            </button>

            <button
              type="button"
              onClick={() => handleSwitchTab('vault')}
              className={`w-full px-3.5 py-2.5 rounded-xl flex items-center gap-3 transition cursor-pointer ${
                activeTab === 'vault'
                  ? 'bg-zinc-900 text-white font-medium border border-zinc-900 dark:bg-zinc-900 dark:text-white dark:border-zinc-800'
                  : 'text-zinc-600 hover:text-zinc-900 hover:bg-stone-200/60 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-950 border border-transparent'
              }`}
            >
              <Lock className="w-4 h-4" />
              Vault & Survivors
            </button>
          </nav>

          {/* Daily Prompt Card */}
          <section className="rounded-2xl bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800/80 p-4 space-y-2.5">
            <div className="flex items-center justify-between font-mono text-[11px] text-zinc-500 uppercase tracking-wider">
              <span>{cycleLabel}</span>
              <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                <Radio className="w-3 h-3" /> live
              </span>
            </div>
            <p className="text-sm font-medium leading-relaxed text-zinc-900 dark:text-zinc-100">
              {promptText}
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={handleDailyPromptClick}
                className="font-mono text-[11px] text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition cursor-pointer"
              >
                answer #daily-prompt {'->'}
              </button>
            </div>
          </section>
        </div>

        {/* Bottom Account Controls */}
        <div className="pt-4 border-t border-stone-200/90 dark:border-zinc-900">
          {isSignedIn ? (
            <>
              {isAdmin && (
                <Link
                  href="/admin"
                  prefetch={false}
                  className="mb-2 w-full px-3 py-2.5 rounded-xl bg-amber-500/15 border border-amber-600/35 text-amber-900 hover:bg-amber-500/25 dark:bg-amber-500/10 dark:border-amber-500/30 dark:text-amber-300 dark:hover:bg-amber-500/20 flex items-center justify-center gap-2 font-mono text-xs transition"
                >
                  <Shield className="w-3.5 h-3.5" />
                  admin console
                </Link>
              )}
              <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                <button
                  type="button"
                  onClick={handleOpenActivity}
                  className="relative px-3 py-2.5 rounded-xl bg-white border border-stone-200 text-zinc-700 hover:text-zinc-950 hover:border-stone-300 dark:bg-zinc-950 dark:border-zinc-800 dark:text-zinc-300 dark:hover:text-white dark:hover:border-zinc-700 flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5" />
                  activity
                  {unreadCount > 0 && (
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={openSettingsDrawer}
                  className="px-3 py-2.5 rounded-xl bg-white border border-stone-200 text-zinc-700 hover:text-zinc-950 hover:border-stone-300 dark:bg-zinc-950 dark:border-zinc-800 dark:text-zinc-300 dark:hover:text-white dark:hover:border-zinc-700 flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" />
                  settings
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-2">
              {isDevMock && (
                <button
                  type="button"
                  onClick={handleOpenActivity}
                  className="relative w-full px-3 py-2.5 rounded-xl bg-white border border-stone-200 text-zinc-700 hover:text-zinc-950 hover:border-stone-300 dark:bg-zinc-950 dark:border-zinc-800 dark:text-zinc-300 dark:hover:text-white dark:hover:border-zinc-700 flex items-center justify-center gap-2 font-mono text-xs transition cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5" />
                  activity
                  {unreadCount > 0 && (
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={openAuthModal}
                className="w-full py-2.5 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 font-mono text-xs font-semibold transition cursor-pointer"
              >
                sign in with google
              </button>
            </div>
          )}

          <footer className="mt-4 pt-3 border-t border-stone-200/90 dark:border-zinc-900/80 flex items-center justify-between font-mono text-[10px] text-zinc-500 dark:text-zinc-600">
            <span>© {new Date().getFullYear()} kyt</span>
            <div className="flex items-center gap-1.5">
              <Link href="/about" prefetch={false} className="hover:text-zinc-900 dark:hover:text-zinc-300 transition">
                about
              </Link>
              <span>·</span>
              <Link href="/privacy" prefetch={false} className="hover:text-zinc-900 dark:hover:text-zinc-300 transition">
                privacy
              </Link>
              <span>·</span>
              <Link href="/terms" prefetch={false} className="hover:text-zinc-900 dark:hover:text-zinc-300 transition">
                terms
              </Link>
              <div className="flex items-center gap-1 ml-0.5">
                <button
                  type="button"
                  onClick={handleOpenInfoManually}
                  aria-label="About kyt"
                  title="About kyt"
                  className="p-1.5 rounded-full bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:border-stone-300 dark:hover:border-zinc-700 transition cursor-pointer"
                >
                  <Info className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label="Toggle color theme"
                  title="Toggle color theme"
                  className="p-1.5 rounded-full bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:border-stone-300 dark:hover:border-zinc-700 transition cursor-pointer"
                >
                  <Sun className="w-3.5 h-3.5 hidden dark:block" />
                  <Moon className="w-3.5 h-3.5 block dark:hidden" />
                </button>
              </div>
            </div>
          </footer>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile & Tablet Header */}
        <header className="lg:hidden sticky top-0 z-30 bg-[#FAF9F6]/90 dark:bg-[#09090B]/90 backdrop-blur-md border-b border-stone-200/90 dark:border-zinc-900 pt-[env(safe-area-inset-top)]">
          <div className="px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <LogoMark
              aria-label="kyt"
              className="h-5 w-auto shrink-0 text-zinc-950 dark:text-white"
            />
            <CycleCountdown
              endsAt={initialCycle?.ends_at}
              onWipe={handleCycleWipe}
              className="px-2 py-0.5 whitespace-nowrap"
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleOpenInfoManually}
              className="p-2 rounded-full bg-white dark:bg-zinc-900/80 border border-stone-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition cursor-pointer"
              aria-label="About kyt"
            >
              <Info className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-full bg-white dark:bg-zinc-900/80 border border-stone-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition cursor-pointer"
              aria-label="Toggle color theme"
            >
              <Sun className="w-3.5 h-3.5 hidden dark:block" />
              <Moon className="w-3.5 h-3.5 block dark:hidden" />
            </button>

            {isSignedIn ? (
              <>
                {isAdmin && (
                  <Link
                    href="/admin"
                    prefetch={false}
                    className="p-2 rounded-full bg-amber-500/15 border border-amber-600/35 text-amber-900 hover:bg-amber-500/25 dark:bg-amber-500/15 dark:border-amber-500/30 dark:text-amber-300 dark:hover:text-amber-200 transition"
                    aria-label="Open admin console"
                  >
                    <Shield className="w-3.5 h-3.5" />
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleOpenActivity}
                  className="relative p-2 rounded-full bg-white dark:bg-zinc-900/80 border border-stone-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition cursor-pointer"
                  aria-label="Open activity"
                >
                  <Bell className="w-3.5 h-3.5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={openSettingsDrawer}
                  className="p-2 rounded-full bg-white dark:bg-zinc-900/80 border border-stone-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition cursor-pointer"
                  aria-label="Open settings"
                >
                  <Settings className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <>
                {isDevMock && (
                  <button
                    type="button"
                    onClick={handleOpenActivity}
                    className="relative p-2 rounded-full bg-white dark:bg-zinc-900/80 border border-stone-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition cursor-pointer"
                    aria-label="Open activity"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500" />
                    )}
                  </button>
                )}
                <button
                  onClick={openAuthModal}
                  className="text-xs font-mono px-3 py-1.5 rounded-full bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 font-medium transition cursor-pointer"
                >
                  sign in
                </button>
              </>
            )}
          </div>
          </div>
        </header>

        <main className="flex-1 min-w-0 px-4 pt-4 pb-[calc(6.75rem+env(safe-area-inset-bottom))] lg:px-8 lg:py-7 lg:pb-12">
          {/* Zero-height sticky floating feed reload pill */}
          <div className="sticky top-[calc(4rem+env(safe-area-inset-top))] lg:top-5 z-20 h-0 overflow-visible flex justify-center pointer-events-none">
            <AnimatePresence>
              {visiblePillMode && (
                <motion.div
                  key={visiblePillMode}
                  initial={{ opacity: 0, y: -12, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.96 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className={`pointer-events-auto h-fit font-mono text-xs rounded-full border pl-3.5 pr-2 py-1.5 inline-flex items-center gap-2 transition ${
                    visiblePillMode === 'new'
                      ? 'bg-zinc-900 text-white border-zinc-800 shadow-lg dark:bg-white dark:text-black dark:border-zinc-200'
                      : 'bg-white/95 text-zinc-800 border-stone-300 shadow-md backdrop-blur-md dark:bg-zinc-900/95 dark:text-zinc-200 dark:border-zinc-700'
                  }`}
                >
                  <button
                    type="button"
                    disabled={isRefreshingFeed}
                    onClick={handleReloadFeed}
                    className="inline-flex items-center gap-2 cursor-pointer disabled:opacity-70"
                  >
                    {visiblePillMode === 'new' ? (
                      <>
                        <span className="w-1.5 h-1.5 rounded-full bg-orange-500 shrink-0" />
                        {isRefreshingFeed ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                        ) : (
                          <ArrowUp className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span className="font-medium">
                          {isRefreshingFeed
                            ? 'Refreshing...'
                            : matchingNewCount === 1
                              ? '1 new thought'
                              : `${Math.min(matchingNewCount, 50)}${
                                  matchingNewCount > 50 ? '+' : ''
                                } new thoughts`}
                        </span>
                      </>
                    ) : (
                      <>
                        <RefreshCw
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isRefreshingFeed ? 'animate-spin' : ''
                          }`}
                        />
                        <span className="font-medium">
                          {isRefreshingFeed ? 'Refreshing...' : 'Refresh feed'}
                        </span>
                      </>
                    )}
                  </button>

                  {!isRefreshingFeed && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDismissReloadPill()
                      }}
                      aria-label="Dismiss feed refresh prompt"
                      className={`p-1 rounded-full transition cursor-pointer ${
                        visiblePillMode === 'new'
                          ? 'text-zinc-400 hover:text-white hover:bg-white/15 dark:text-zinc-500 dark:hover:text-black dark:hover:bg-black/10'
                          : 'text-zinc-500 hover:text-zinc-900 hover:bg-stone-200/70 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800'
                      }`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="space-y-5 min-w-0 max-w-full">
            {activeTab === 'feed' && (
            <>
              {/* Mobile/Tablet Prompt Card (Desktop displays this in sidebar) */}
              <section className="lg:hidden min-w-0 max-w-full rounded-2xl bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800/80 p-4 space-y-2.5">
                <div className="flex items-center justify-between font-mono text-[11px] text-zinc-500 uppercase tracking-wider">
                  <span>{cycleLabel}</span>
                  <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                    <Radio className="w-3 h-3" /> live
                  </span>
                </div>
                <p className="text-base font-medium leading-snug break-words [overflow-wrap:anywhere] text-zinc-900 dark:text-zinc-100">
                  {promptText}
                </p>
                <div className="pt-0.5">
                  <button
                    type="button"
                    onClick={handleDailyPromptClick}
                    className="font-mono text-[11px] text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition cursor-pointer"
                  >
                    answer #daily-prompt {'->'}
                  </button>
                </div>
              </section>

              {/* Frequency Filter Bar + Sort Row */}
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {FEED_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setActiveFilter(f.id)}
                      className={`shrink-0 px-3 py-1.5 rounded-full font-mono text-xs border transition cursor-pointer ${
                        activeFilter === f.id
                          ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-black dark:border-white font-medium'
                          : 'bg-white text-zinc-600 border-stone-200 hover:border-stone-300 hover:text-zinc-900 dark:bg-zinc-950 dark:text-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-700 dark:hover:text-zinc-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {visibleThoughts.length > 0 && (
                  <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
                    <span className="font-mono text-[11px] text-zinc-500 uppercase tracking-wider">
                      {visibleThoughts.length}{' '}
                      {visibleThoughts.length === 1 ? 'thought' : 'thoughts'}
                    </span>
                    <div className="inline-flex p-0.5 rounded-lg bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800/80 font-mono text-[11px]">
                      <button
                        type="button"
                        onClick={() => setSortBy('fresh')}
                        className={`px-2.5 py-1 rounded-md flex items-center gap-1 transition cursor-pointer ${
                          sortBy === 'fresh'
                            ? 'bg-zinc-900 text-white dark:bg-zinc-800 dark:text-white font-medium'
                            : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'
                        }`}
                      >
                        <Clock className="w-3 h-3" />
                        fresh
                      </button>
                      <button
                        type="button"
                        onClick={() => setSortBy('top')}
                        className={`px-2.5 py-1 rounded-md flex items-center gap-1 transition cursor-pointer ${
                          sortBy === 'top'
                            ? 'bg-zinc-900 text-white dark:bg-zinc-800 dark:text-white font-medium'
                            : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'
                        }`}
                      >
                        <TrendingUp className="w-3 h-3" />
                        top
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'feed' ? (
            visibleThoughts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-300 dark:border-zinc-800 bg-white/60 dark:bg-transparent p-10 text-center space-y-3">
                <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">
                  {activeFilter === 'all'
                    ? 'Board is fresh'
                    : `Nothing in ${FREQUENCY_MAP[activeFilter].label} yet`}
                </p>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  {activeFilter === 'all'
                    ? `Be the first to drop a thought in ${cycleLabel}.`
                    : 'Start this frequency before the board wipes at 00:00 UTC.'}
                </p>
                <button
                  onClick={() => openComposer()}
                  className="inline-flex items-center gap-1.5 text-xs font-mono px-4 py-2 rounded-full bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 font-medium transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {activeFilter === 'all'
                    ? 'Key your first thought'
                    : `Post in ${FREQUENCY_MAP[activeFilter].label}`}
                </button>
              </div>
            ) : (
              <MasonryColumns
                items={visibleThoughts}
                estimateHeight={estimateThoughtHeight}
                renderItem={(t) => (
                  <ThoughtCard
                    thought={t}
                    tag={thoughtTags.get(t.id) ?? null}
                    isReported={Boolean(reportedIds[t.id])}
                    onRequireAuth={requireAuth}
                    onOpenReplies={openThread}
                    onShare={openShare}
                    onReport={(selected) => openReport({ thoughtId: selected.id })}
                    onEchoChange={handleEchoChange}
                    onDelete={handleVaultDelete}
                    onBlocked={(id) => {
                      markLocalThoughtId(id)
                      setThoughts((prev) => prev.filter((item) => item.id !== id))
                    }}
                  />
                )}
              />
            )
          ) : loadingVault && !vaultLoaded ? (
            <BrandLoader fullScreen={false} label="opening vault" />
          ) : (
            <VaultView
              isSignedIn={isSignedIn}
              vaultThoughts={vaultThoughts}
              survivors={survivors}
              onOpenAuth={openAuthModal}
              onDeleted={handleVaultDelete}
            />
          )}

          <footer className="lg:hidden pt-6 pb-2 flex items-center justify-center gap-2.5 font-mono text-[10px] text-zinc-500 dark:text-zinc-600">
            <span>© {new Date().getFullYear()} kyt</span>
            <span>·</span>
            <Link href="/about" prefetch={false} className="hover:text-zinc-900 dark:hover:text-zinc-300 transition">
              about
            </Link>
            <span>·</span>
            <Link href="/privacy" prefetch={false} className="hover:text-zinc-900 dark:hover:text-zinc-300 transition">
              privacy
            </Link>
            <span>·</span>
            <Link href="/terms" prefetch={false} className="hover:text-zinc-900 dark:hover:text-zinc-300 transition">
              terms
            </Link>
          </footer>
          </div>
        </main>
      </div>

      {/* Mobile & Tablet Floating Dock */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-30 pointer-events-none flex justify-center px-4 pb-[max(0.875rem,calc(env(safe-area-inset-bottom)+0.25rem))]">
        <nav
          aria-label="Primary navigation"
          className="kyt-floating-dock pointer-events-auto w-full max-w-[340px] rounded-full p-1.5 grid grid-cols-3 items-center gap-1"
        >
          <button
            type="button"
            onClick={() => handleSwitchTab('feed')}
            aria-current={activeTab === 'feed' ? 'page' : undefined}
            className={`relative min-h-[44px] rounded-full flex items-center justify-center gap-1.5 px-3 font-mono text-[11px] transition cursor-pointer ${
              activeTab === 'feed'
                ? 'text-zinc-950 dark:text-white font-semibold'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            {activeTab === 'feed' && (
              <motion.span
                layoutId="mobile-dock-active-pill"
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 420, damping: 32 }
                }
                className="kyt-dock-active-pill absolute inset-0 rounded-full"
                aria-hidden="true"
              />
            )}
            <Flame className="relative z-10 w-4 h-4 shrink-0" />
            <span className="relative z-10">feed</span>
          </button>

          <button
            type="button"
            onClick={() => openComposer()}
            className="min-h-[44px] rounded-full bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 active:scale-95 font-mono text-xs font-semibold flex items-center justify-center gap-1.5 px-4 shadow-sm transition cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>key</span>
          </button>

          <button
            type="button"
            onClick={() => handleSwitchTab('vault')}
            aria-current={activeTab === 'vault' ? 'page' : undefined}
            className={`relative min-h-[44px] rounded-full flex items-center justify-center gap-1.5 px-3 font-mono text-[11px] transition cursor-pointer ${
              activeTab === 'vault'
                ? 'text-zinc-950 dark:text-white font-semibold'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            {activeTab === 'vault' && (
              <motion.span
                layoutId="mobile-dock-active-pill"
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 420, damping: 32 }
                }
                className="kyt-dock-active-pill absolute inset-0 rounded-full"
                aria-hidden="true"
              />
            )}
            <Lock className="relative z-10 w-4 h-4 shrink-0" />
            <span className="relative z-10">vault</span>
          </button>
        </nav>
      </div>

      {authMounted && (
        <SignInModal open={showAuth} onClose={() => setShowAuth(false)} />
      )}

      <InfoModal
        open={showInfo}
        isSignedIn={isSignedIn}
        openedManually={infoOpenedManually}
        showWelcomeNote={isFirstVisitInfo}
        onClose={handleCloseInfo}
        onSignIn={handleInfoSignIn}
      />

      {composerMounted && (
        <ComposerDrawer
          open={showComposer}
          defaultFrequency={composerFrequency}
          defaultSurface={settings.default_surface}
          defaultFont={settings.default_font}
          unlockStatus={currentUnlocks}
          soundOn={settings.sound_on}
          remainingInCycle={remainingInCycle}
          onClose={() => setShowComposer(false)}
          onToggleSound={handleToggleSound}
          onCreated={handleThoughtCreated}
          onRemainingChange={setRemainingInCycle}
        />
      )}

      {replyMounted && (
        <ReplyDrawer
          thought={activeThread}
          isSignedIn={isSignedIn}
          onClose={() => setActiveThread(null)}
          onRequireAuth={requireAuth}
          onReplyCountChange={(thoughtId, count) => {
            setThoughts((prev) =>
              prev.map((item) =>
                item.id === thoughtId ? { ...item, reply_count: count } : item
              )
            )
            setVaultThoughts((prev) =>
              prev.map((item) =>
                item.id === thoughtId ? { ...item, reply_count: count } : item
              )
            )
          }}
        />
      )}

      {shareMounted && (
        <ShareModal
          thought={shareThought}
          cycleNumber={initialCycle?.cycle_number ?? 1}
          promptText={
            shareThought &&
            shareThought.frequency === 'daily-prompt' &&
            thoughts.some((item) => item.id === shareThought.id)
              ? initialCycle?.prompt ?? null
              : null
          }
          onClose={() => setShareThought(null)}
        />
      )}

      {reportMounted && (
        <ReportModal
          open={Boolean(reportTarget)}
          target={reportTarget}
          onClose={() => setReportTarget(null)}
          onSubmitted={(submitted) => {
            setReportedIds((prev) => ({ ...prev, [submitted.thoughtId]: true }))
            setReportTarget(null)
          }}
        />
      )}

      {activityMounted && (
        <ActivityDrawer
          open={showActivity}
          items={activity}
          loading={hydratingMeState || loadingActivity}
          onClose={() => setShowActivity(false)}
          onMarkedRead={handleMarkedRead}
          onSelectThought={handleSelectNotificationThought}
          onDismiss={handleDismissNotification}
          onClearAll={handleClearAllNotifications}
          onSelectSkin={
            isSignedIn
              ? () => {
                  setShowActivity(false)
                  openSettingsDrawer()
                }
              : undefined
          }
        />
      )}

      <InstallPromptBanner
        visible={showInstallBanner}
        platformMode={installPrompt.platformMode}
        onInstall={handleNativeInstall}
        onOpenIosGuide={() => setShowIosInstallGuide(true)}
        onDismiss={installPrompt.dismiss}
      />

      <IosInstallSheet
        open={showIosInstallGuide}
        mode={installPrompt.platformMode === 'ios-inapp' ? 'ios-inapp' : 'ios-safari'}
        onClose={() => setShowIosInstallGuide(false)}
        onGotIt={() => {
          setShowIosInstallGuide(false)
          installPrompt.dismiss()
        }}
      />

      {settingsMounted && (
        <SettingsDrawer
          open={showSettings}
          userEmail={userEmail}
          settings={settings}
          unlockStatus={currentUnlocks}
          canShowInstall={installPrompt.canShowInSettings}
          installPlatformMode={installPrompt.platformMode}
          onInstallAction={handleSettingsInstall}
          onClose={() => setShowSettings(false)}
          onSettingsChange={handleSettingsChange}
          onSignOut={handleSignOut}
          onUnblocked={() => router.refresh()}
          onAccountDeleted={() => {
            setShowSettings(false)
            router.refresh()
          }}
        />
      )}
    </div>
  )
}