'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Bell,
  Clock,
  Flame,
  Lock,
  Plus,
  Radio,
  Settings,
  Shield,
  TrendingUp,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import {
  FEED_FILTERS,
  FREQUENCY_MAP,
  type FeedFilter,
  type FrequencyId,
} from '@/lib/frequencies'
import type {
  ActivityItem,
  Cycle,
  PublicThought,
  Survivor,
  UserSettings,
  VaultThought,
} from '@/lib/types'
import SignInModal from './SignInModal'
import ComposerDrawer from './ComposerDrawer'
import ThoughtCard from './ThoughtCard'
import ReplyDrawer from './ReplyDrawer'
import VaultView from './VaultView'
import ShareModal from './ShareModal'
import ActivityDrawer from './ActivityDrawer'
import SettingsDrawer from './SettingsDrawer'

function getRemainingMs(endsAt?: string) {
  if (!endsAt) return null
  return Math.max(0, new Date(endsAt).getTime() - Date.now())
}

function formatCountdown(ms: number | null) {
  if (ms === null) return '--:--:--'
  const h = String(Math.floor(ms / 3_600_000)).padStart(2, '0')
  const m = String(Math.floor((ms % 3_600_000) / 60_000)).padStart(2, '0')
  const s = String(Math.floor((ms % 60_000) / 1000)).padStart(2, '0')
  return `${h}:${m}:${s}`
}

export default function KytShell({
  initialCycle,
  initialThoughts,
  initialVault,
  initialSurvivors,
  initialRemainingInCycle,
  initialSettings,
  initialActivity,
  newsprintUnlocked,
  isFoundingCohort,
  userEmail,
  isSignedIn,
  isAdmin,
}: {
  initialCycle: Cycle | null
  initialThoughts: PublicThought[]
  initialVault: VaultThought[]
  initialSurvivors: Survivor[]
  initialRemainingInCycle: number | null
  initialSettings: UserSettings
  initialActivity: ActivityItem[]
  newsprintUnlocked: boolean
  isFoundingCohort: boolean
  userEmail: string | null
  isSignedIn: boolean
  isAdmin: boolean
}) {
  const router = useRouter()
  const [thoughts, setThoughts] = useState<PublicThought[]>(initialThoughts)
  const [vaultThoughts, setVaultThoughts] = useState<VaultThought[]>(initialVault)
  const [remainingInCycle, setRemainingInCycle] = useState<number | null>(
    initialRemainingInCycle
  )
  const [settings, setSettings] = useState<UserSettings>(initialSettings)
  const [activity, setActivity] = useState<ActivityItem[]>(initialActivity)
  const [activeTab, setActiveTab] = useState<'feed' | 'vault'>('feed')
  const [activeFilter, setActiveFilter] = useState<FeedFilter>('all')
  const [composerFrequency, setComposerFrequency] = useState<FrequencyId>('daily-prompt')
  const [sortBy, setSortBy] = useState<'fresh' | 'top'>('fresh')
  const [showAuth, setShowAuth] = useState(false)
  const [showComposer, setShowComposer] = useState(false)
  const [showActivity, setShowActivity] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [activeThread, setActiveThread] = useState<PublicThought | null>(null)
  const [shareThought, setShareThought] = useState<PublicThought | null>(null)
  const [remainingMs, setRemainingMs] = useState<number | null>(null)
  const wipeRefreshed = useRef(false)

  useEffect(() => {
    setThoughts(initialThoughts)
  }, [initialThoughts])

  useEffect(() => {
    setVaultThoughts(initialVault)
  }, [initialVault])

  useEffect(() => {
    setRemainingInCycle(initialRemainingInCycle)
  }, [initialRemainingInCycle])

  useEffect(() => {
    setSettings(initialSettings)
  }, [initialSettings])

  useEffect(() => {
    setActivity(initialActivity)
  }, [initialActivity])

  useEffect(() => {
    wipeRefreshed.current = false
    const tick = () => {
      const ms = getRemainingMs(initialCycle?.ends_at)
      setRemainingMs(ms)
      if (ms === 0 && !wipeRefreshed.current) {
        wipeRefreshed.current = true
        setTimeout(() => router.refresh(), 3000)
      }
    }
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [initialCycle?.ends_at, router])

  const isFinalHour = remainingMs !== null && remainingMs > 0 && remainingMs <= 3_600_000
  const unreadCount = useMemo(
    () => activity.filter((item) => !item.is_read).length,
    [activity]
  )
  const survivorWinCount = useMemo(
    () => activity.filter((item) => item.type === 'survivor').length,
    [activity]
  )

  const leaderId = useMemo(() => {
    const top = thoughts.reduce<PublicThought | null>(
      (best, t) => (!best || t.echo_count > best.echo_count ? t : best),
      null
    )
    return top && top.echo_count > 0 ? top.id : null
  }, [thoughts])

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
      setShowAuth(true)
      return
    }
    action()
  }

  function openComposer(freq?: FrequencyId) {
    const targetFreq: FrequencyId =
      freq ?? (activeFilter === 'all' ? 'daily-prompt' : activeFilter)
    requireAuth(() => {
      setComposerFrequency(targetFreq)
      setShowComposer(true)
    })
  }

  async function handleOpenActivity() {
    setShowActivity(true)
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
    }
  }

  const handleMarkedRead = useCallback(() => {
    setActivity((prev) => prev.map((item) => ({ ...item, is_read: true })))
  }, [])

  function handleSelectNotificationThought(thoughtId: string) {
    const liveMatch = thoughts.find((t) => t.id === thoughtId)
    setShowActivity(false)
    if (liveMatch) {
      setActiveTab('feed')
      setActiveThread(liveMatch)
    } else {
      setActiveTab('vault')
    }
  }

  function handleToggleSound() {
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

  async function handleSignOut() {
    setShowSettings(false)
    const supabase = createClient()
    await supabase.auth.signOut()
    router.refresh()
  }

  function handleThoughtCreated(newThought: PublicThought, nextRemaining?: number) {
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
    setVaultThoughts((prev) => prev.filter((item) => item.id !== deletedId))
    setThoughts((prev) => prev.filter((item) => item.id !== deletedId))
  }

  const cycleLabel = `Cycle #${String(initialCycle?.cycle_number ?? 1).padStart(3, '0')}`
  const promptText = initialCycle?.prompt ?? 'Say the thing you almost texted today.'

  return (
    <div className="flex-1 w-full max-w-[430px] md:max-w-3xl lg:max-w-6xl mx-auto flex flex-col lg:flex-row lg:border-x lg:border-zinc-900">
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-80 shrink-0 sticky top-0 h-dvh border-r border-zinc-900 p-6 justify-between bg-[#09090B]">
        <div className="space-y-6">
          {/* Brand + Wipe Countdown */}
          <div className="flex items-center justify-between gap-2">
            <img src="/logo.svg" alt="kyt" className="w-9 h-9 rounded-lg" />
            <span
              className={`text-[11px] font-mono px-2.5 py-1 rounded-full border ${
                isFinalHour
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400'
              }`}
            >
              {isFinalHour ? 'FINAL HR ' : 'WIPE '}
              {formatCountdown(remainingMs)}
            </span>
          </div>

          {/* Primary CTA */}
          <button
            type="button"
            onClick={() => openComposer()}
            className="w-full py-3 rounded-2xl bg-white text-black font-mono text-xs font-semibold hover:bg-zinc-200 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Key your thought
          </button>

          {/* Navigation */}
          <nav className="space-y-1.5 font-mono text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('feed')}
              className={`w-full px-3.5 py-2.5 rounded-xl flex items-center gap-3 transition cursor-pointer ${
                activeTab === 'feed'
                  ? 'bg-zinc-900 text-white font-medium border border-zinc-800'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-950 border border-transparent'
              }`}
            >
              <Flame className="w-4 h-4" />
              Live Feed
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('vault')
                router.refresh()
              }}
              className={`w-full px-3.5 py-2.5 rounded-xl flex items-center gap-3 transition cursor-pointer ${
                activeTab === 'vault'
                  ? 'bg-zinc-900 text-white font-medium border border-zinc-800'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-950 border border-transparent'
              }`}
            >
              <Lock className="w-4 h-4" />
              Vault & Survivors
            </button>
          </nav>

          {/* Daily Prompt Card */}
          <section className="rounded-2xl bg-zinc-950 border border-zinc-800/80 p-4 space-y-2.5">
            <div className="flex items-center justify-between font-mono text-[11px] text-zinc-500 uppercase tracking-wider">
              <span>{cycleLabel}</span>
              <span className="flex items-center gap-1 text-emerald-400">
                <Radio className="w-3 h-3" /> live
              </span>
            </div>
            <p className="text-sm font-medium leading-relaxed text-zinc-100">
              {promptText}
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => openComposer('daily-prompt')}
                className="font-mono text-[11px] text-zinc-400 hover:text-white transition cursor-pointer"
              >
                answer #daily-prompt {'->'}
              </button>
            </div>
          </section>
        </div>

        {/* Bottom Account Controls */}
        <div className="pt-4 border-t border-zinc-900">
          {isSignedIn ? (
            <>
              {isAdmin && (
                <a
                  href="/admin"
                  className="mb-2 w-full px-3 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 hover:bg-amber-500/20 flex items-center justify-center gap-2 font-mono text-xs transition"
                >
                  <Shield className="w-3.5 h-3.5" />
                  admin console
                </a>
              )}
              <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                <button
                  type="button"
                  onClick={handleOpenActivity}
                  className="relative px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700 flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5" />
                  activity
                  {unreadCount > 0 && (
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSettings(true)}
                  className="px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700 flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" />
                  settings
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setShowAuth(true)}
              className="w-full py-2.5 rounded-xl bg-zinc-100 text-black font-mono text-xs font-semibold hover:bg-zinc-200 transition cursor-pointer"
            >
              sign in with google
            </button>
          )}

          <footer className="mt-4 pt-3 border-t border-zinc-900/80 flex items-center justify-between font-mono text-[10px] text-zinc-600">
            <span>© {new Date().getFullYear()} kyt</span>
            <div className="flex items-center gap-2.5">
              <a href="/privacy" className="hover:text-zinc-300 transition">
                privacy
              </a>
              <span>·</span>
              <a href="/terms" className="hover:text-zinc-300 transition">
                terms
              </a>
            </div>
          </footer>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile & Tablet Header */}
        <header className="lg:hidden sticky top-0 z-30 bg-[#09090B]/90 backdrop-blur-md border-b border-zinc-900 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src="/logo.svg" alt="kyt" className="w-7 h-7 rounded-md" />
            <span
              className={`text-[11px] font-mono px-2 py-0.5 rounded-full border ${
                isFinalHour
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400'
              }`}
            >
              {isFinalHour ? 'FINAL HR ' : 'WIPE '}
              {formatCountdown(remainingMs)}
            </span>
          </div>

          {isSignedIn ? (
            <div className="flex items-center gap-1.5">
              {isAdmin && (
                <a
                  href="/admin"
                  className="p-2 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 hover:text-amber-200 transition"
                  aria-label="Open admin console"
                >
                  <Shield className="w-3.5 h-3.5" />
                </a>
              )}
              <button
                type="button"
                onClick={handleOpenActivity}
                className="relative p-2 rounded-full bg-zinc-900/80 border border-zinc-800 text-zinc-400 hover:text-white transition cursor-pointer"
                aria-label="Open activity"
              >
                <Bell className="w-3.5 h-3.5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowSettings(true)}
                className="p-2 rounded-full bg-zinc-900/80 border border-zinc-800 text-zinc-400 hover:text-white transition cursor-pointer"
                aria-label="Open settings"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowAuth(true)}
              className="text-xs font-mono px-3 py-1.5 rounded-full bg-zinc-100 text-black font-medium hover:bg-zinc-200 cursor-pointer"
            >
              sign in
            </button>
          )}
        </header>

        <main className="flex-1 px-4 pt-4 pb-24 lg:px-8 lg:py-7 lg:pb-12 space-y-5">
          {activeTab === 'feed' && (
            <>
              {/* Mobile/Tablet Prompt Card (Desktop displays this in sidebar) */}
              <section className="lg:hidden rounded-2xl bg-zinc-950 border border-zinc-800/80 p-4 space-y-2.5">
                <div className="flex items-center justify-between font-mono text-[11px] text-zinc-500 uppercase tracking-wider">
                  <span>{cycleLabel}</span>
                  <span className="flex items-center gap-1 text-emerald-400">
                    <Radio className="w-3 h-3" /> live
                  </span>
                </div>
                <p className="text-base font-medium leading-snug text-zinc-100">
                  {promptText}
                </p>
                <div className="pt-0.5">
                  <button
                    type="button"
                    onClick={() => openComposer('daily-prompt')}
                    className="font-mono text-[11px] text-zinc-400 hover:text-white transition cursor-pointer"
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
                          ? 'bg-zinc-100 text-black border-zinc-100 font-medium'
                          : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:border-zinc-700'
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
                    <div className="inline-flex p-0.5 rounded-lg bg-zinc-950 border border-zinc-800/80 font-mono text-[11px]">
                      <button
                        type="button"
                        onClick={() => setSortBy('fresh')}
                        className={`px-2.5 py-1 rounded-md flex items-center gap-1 transition cursor-pointer ${
                          sortBy === 'fresh'
                            ? 'bg-zinc-800 text-white font-medium'
                            : 'text-zinc-500 hover:text-zinc-300'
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
                            ? 'bg-zinc-800 text-white font-medium'
                            : 'text-zinc-500 hover:text-zinc-300'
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
              <div className="rounded-2xl border border-dashed border-zinc-800 p-10 text-center space-y-3">
                <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">
                  {activeFilter === 'all'
                    ? 'Board is fresh'
                    : `Nothing in ${FREQUENCY_MAP[activeFilter].label} yet`}
                </p>
                <p className="text-sm text-zinc-400">
                  {activeFilter === 'all'
                    ? `Be the first to drop a thought in ${cycleLabel}.`
                    : 'Start this frequency before the board wipes at 00:00 UTC.'}
                </p>
                <button
                  onClick={() => openComposer()}
                  className="inline-flex items-center gap-1.5 text-xs font-mono px-4 py-2 rounded-full bg-zinc-100 text-black font-medium cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {activeFilter === 'all'
                    ? 'Key your first thought'
                    : `Post in ${FREQUENCY_MAP[activeFilter].label}`}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-start">
                {visibleThoughts.map((t) => (
                  <ThoughtCard
                    key={t.id}
                    thought={t}
                    isLeader={t.id === leaderId}
                    onRequireAuth={requireAuth}
                    onOpenReplies={(selected) => setActiveThread(selected)}
                    onShare={(selected) => setShareThought(selected)}
                    onEchoChange={handleEchoChange}
                    onDelete={handleVaultDelete}
                    onBlocked={(id) =>
                      setThoughts((prev) => prev.filter((item) => item.id !== id))
                    }
                  />
                ))}
              </div>
            )
          ) : (
            <VaultView
              isSignedIn={isSignedIn}
              vaultThoughts={vaultThoughts}
              survivors={initialSurvivors}
              onOpenAuth={() => setShowAuth(true)}
              onDeleted={handleVaultDelete}
            />
          )}

          <footer className="lg:hidden pt-6 pb-2 flex items-center justify-center gap-3 font-mono text-[10px] text-zinc-600">
            <span>© {new Date().getFullYear()} kyt</span>
            <span>·</span>
            <a href="/privacy" className="hover:text-zinc-300 transition">
              privacy
            </a>
            <span>·</span>
            <a href="/terms" className="hover:text-zinc-300 transition">
              terms
            </a>
          </footer>
        </main>
      </div>

      {/* Mobile & Tablet Bottom Bar */}
      <nav className="lg:hidden fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] md:max-w-3xl bg-[#09090B]/95 backdrop-blur-md border-t border-zinc-900 px-6 py-3 flex items-center justify-between z-30">
        <button
          onClick={() => setActiveTab('feed')}
          className={`flex flex-col items-center gap-1 text-[11px] font-mono cursor-pointer ${
            activeTab === 'feed' ? 'text-white' : 'text-zinc-500'
          }`}
        >
          <Flame className="w-5 h-5" />
          feed
        </button>

        <button
          onClick={() => openComposer()}
          className="flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white text-black font-mono text-xs font-semibold hover:bg-zinc-200 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          key
        </button>

        <button
          onClick={() => {
            setActiveTab('vault')
            router.refresh()
          }}
          className={`flex flex-col items-center gap-1 text-[11px] font-mono cursor-pointer ${
            activeTab === 'vault' ? 'text-white' : 'text-zinc-500'
          }`}
        >
          <Lock className="w-5 h-5" />
          vault
        </button>
      </nav>

      <SignInModal open={showAuth} onClose={() => setShowAuth(false)} />

      <ComposerDrawer
        open={showComposer}
        defaultFrequency={composerFrequency}
        defaultSurface={settings.default_surface}
        defaultFont={settings.default_font}
        newsprintUnlocked={newsprintUnlocked}
        soundOn={settings.sound_on}
        remainingInCycle={remainingInCycle}
        onClose={() => setShowComposer(false)}
        onToggleSound={handleToggleSound}
        onCreated={handleThoughtCreated}
        onRemainingChange={setRemainingInCycle}
      />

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

      <ShareModal
        thought={shareThought}
        cycleNumber={initialCycle?.cycle_number ?? 1}
        onClose={() => setShareThought(null)}
      />

      <ActivityDrawer
        open={showActivity}
        items={activity}
        onClose={() => setShowActivity(false)}
        onMarkedRead={handleMarkedRead}
        onSelectThought={handleSelectNotificationThought}
      />

      <SettingsDrawer
        open={showSettings}
        userEmail={userEmail}
        settings={settings}
        newsprintUnlocked={newsprintUnlocked}
        isFoundingCohort={isFoundingCohort}
        survivorWinCount={survivorWinCount}
        onClose={() => setShowSettings(false)}
        onSettingsChange={setSettings}
        onSignOut={handleSignOut}
        onUnblocked={() => router.refresh()}
        onAccountDeleted={() => {
          setShowSettings(false)
          router.refresh()
        }}
      />
    </div>
  )
}