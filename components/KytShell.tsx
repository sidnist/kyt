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
  TrendingUp,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import {
  FEED_FILTERS,
  FREQUENCY_MAP,
  MAX_THOUGHTS_PER_CYCLE,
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
    const target = vaultThoughts.find((item) => item.id === deletedId)
    setVaultThoughts((prev) => prev.filter((item) => item.id !== deletedId))
    setThoughts((prev) => prev.filter((item) => item.id !== deletedId))
    if (target?.is_live && remainingInCycle !== null) {
      setRemainingInCycle((prev) =>
        prev === null ? null : Math.min(MAX_THOUGHTS_PER_CYCLE, prev + 1)
      )
    }
  }

  return (
    <>
      <header className="sticky top-0 z-30 bg-[#09090B]/90 backdrop-blur-md border-b border-zinc-900 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="font-mono font-bold tracking-tighter text-lg">kyt</span>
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

      <main className="flex-1 px-4 pt-4 pb-24 space-y-4">
        {activeTab === 'feed' && (
          <>
            <section className="rounded-2xl bg-zinc-950 border border-zinc-800/80 p-4 space-y-2.5">
              <div className="flex items-center justify-between font-mono text-[11px] text-zinc-500 uppercase tracking-wider">
                <span>
                  Cycle #{String(initialCycle?.cycle_number ?? 1).padStart(3, '0')}
                </span>
                <span className="flex items-center gap-1 text-emerald-400">
                  <Radio className="w-3 h-3" /> live
                </span>
              </div>
              <p className="text-base font-medium leading-snug text-zinc-100">
                {initialCycle?.prompt ?? 'Say the thing you almost texted today.'}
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

            {/* Frequency filter bar */}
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
          </>
        )}

        {activeTab === 'feed' ? (
          visibleThoughts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-800 p-8 text-center space-y-3">
              <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">
                {activeFilter === 'all'
                  ? 'Board is fresh'
                  : `Nothing in ${FREQUENCY_MAP[activeFilter].label} yet`}
              </p>
              <p className="text-sm text-zinc-400">
                {activeFilter === 'all'
                  ? `Be the first to drop a thought in Cycle #${String(
                      initialCycle?.cycle_number ?? 1
                    ).padStart(3, '0')}.`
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
            <div className="space-y-3">
              {/* Count + Fresh / Top Sort Bar */}
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] text-zinc-500 uppercase tracking-wider">
                  {visibleThoughts.length}{' '}
                  {visibleThoughts.length === 1 ? 'thought' : 'thoughts'}
                  {activeFilter !== 'all' ? ` in ${FREQUENCY_MAP[activeFilter].label}` : ''}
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
      </main>

      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] bg-[#09090B]/95 backdrop-blur-md border-t border-zinc-900 px-6 py-3 flex items-center justify-between z-30">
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
    </>
  )
}