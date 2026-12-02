'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowUp,
  Check,
  Lock,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import {
  FONTS,
  FONT_CLASS,
  SURFACE_STYLES,
  type FontId,
  type SurfaceId,
} from '@/lib/surfaces'
import {
  RARE_SKINS,
  getAvailableSurfaces,
  type UnlockStatus,
} from '@/lib/unlocks'
import {
  FREQUENCIES,
  FREQUENCY_MAP,
  LOW_ALLOWANCE_THRESHOLD,
  MAX_THOUGHTS_PER_CYCLE,
  type FrequencyId,
} from '@/lib/frequencies'
import type { ActivityItem, PublicThought } from '@/lib/types'

export default function ComposerDrawer({
  open,
  defaultFrequency,
  defaultSurface,
  defaultFont,
  unlockStatus,
  soundOn,
  remainingInCycle,
  onClose,
  onToggleSound,
  onCreated,
  onRemainingChange,
}: {
  open: boolean
  defaultFrequency: FrequencyId
  defaultSurface: SurfaceId
  defaultFont: FontId
  unlockStatus: UnlockStatus
  soundOn: boolean
  remainingInCycle: number | null
  onClose: () => void
  onToggleSound: () => void
  onCreated: (
    thought: PublicThought,
    remaining?: number,
    nextUnlocks?: UnlockStatus,
    newNotifications?: ActivityItem[]
  ) => void
  onRemainingChange: (remaining: number) => void
}) {
  const surfaces = useMemo(
    () => getAvailableSurfaces(unlockStatus.unlockedSurfaces),
    [unlockStatus.unlockedSurfaces]
  )
  const unlockedSet = useMemo(
    () => new Set<SurfaceId>(unlockStatus.unlockedSurfaces),
    [unlockStatus.unlockedSurfaces]
  )

  const [content, setContent] = useState('')
  const [frequency, setFrequency] = useState<FrequencyId>(defaultFrequency)
  const [surfaceIdx, setSurfaceIdx] = useState(() => {
    const idx = surfaces.findIndex((s) => s.id === defaultSurface)
    return idx >= 0 ? idx : 0
  })
  const [font, setFont] = useState<FontId>(defaultFont)
  const [showSkinsMenu, setShowSkinsMenu] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const audioRef = useRef<AudioContext | null>(null)
  const touchStartX = useRef<number | null>(null)

  useEffect(() => {
    if (open) {
      setFrequency(defaultFrequency)
      const idx = surfaces.findIndex((s) => s.id === defaultSurface)
      setSurfaceIdx(idx >= 0 ? idx : 0)
      setFont(defaultFont)
      setShowSkinsMenu(false)
      setError(null)
      setNotice(null)
    } else {
      setShowSkinsMenu(false)
    }
  }, [open, defaultFrequency, defaultSurface, defaultFont, surfaces])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showSkinsMenu) {
          setShowSkinsMenu(false)
        } else {
          onClose()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, showSkinsMenu, onClose])

  const safeIdx = surfaceIdx >= 0 && surfaceIdx < surfaces.length ? surfaceIdx : 0
  const currentSurface = surfaces[safeIdx]
  const surface = currentSurface.id
  const styles = SURFACE_STYLES[surface]
  const freqConfig = FREQUENCY_MAP[frequency] ?? FREQUENCY_MAP['daily-prompt']

  const showQuietLimit =
    remainingInCycle !== null && remainingInCycle <= LOW_ALLOWANCE_THRESHOLD
  const isAtCycleLimit = remainingInCycle !== null && remainingInCycle <= 0
  const unlockedCount = unlockStatus.unlockedSurfaces.length

  function playClick(pitch = 720) {
    if (!soundOn || typeof window === 'undefined') return
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!audioRef.current) audioRef.current = new AudioCtx()
      const ctx = audioRef.current
      if (ctx.state === 'suspended') ctx.resume()

      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(pitch + Math.random() * 70, ctx.currentTime)
      gain.gain.setValueAtTime(0.035, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.025)

      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.028)
    } catch {
      // Ignore audio blocks on restricted browsers
    }
  }

  function cycleSurface(delta: number) {
    playClick(520)
    setSurfaceIdx((prev) => (prev + delta + surfaces.length) % surfaces.length)
  }

  function handleSelectRareSkin(skinId: SurfaceId) {
    const idx = surfaces.findIndex((s) => s.id === skinId)
    if (idx < 0) return
    playClick(600)
    setSurfaceIdx(idx)
    setShowSkinsMenu(false)
  }

  async function handleSubmit() {
    if (!content.trim() || submitting || isAtCycleLimit) return
    setSubmitting(true)
    setError(null)
    setNotice(null)

    try {
      const res = await fetch('/api/thoughts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, surface, font, frequency }),
      })
      const data = await res.json()

      if (typeof data.remainingInCycle === 'number') {
        onRemainingChange(data.remainingInCycle)
      }

      if (res.status === 202 || data.quarantined) {
        setContent('')
        setNotice(data.message ?? 'Sent for quick review before going live.')
        return
      }

      if (!res.ok) {
        setError(data.error ?? 'Could not post thought.')
        return
      }

      onCreated(
        data.thought,
        data.remainingInCycle,
        data.unlockStatus,
        data.newNotifications
      )
      setContent('')
      onClose()
    } catch {
      setError('Network error. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/45 dark:bg-black/80 backdrop-blur-sm flex items-end md:items-center justify-center md:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[430px] md:max-w-lg bg-[#FAF9F6] dark:bg-[#0E0E11] border-t md:border border-stone-300/90 dark:border-zinc-800 rounded-t-3xl md:rounded-3xl p-5 space-y-4 shadow-2xl"
          >
            {showSkinsMenu ? (
              /* Tucked-away Rare Skins Sub-View */
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      playClick(540)
                      setShowSkinsMenu(false)
                    }}
                    className="inline-flex items-center gap-1.5 font-mono text-xs text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white transition cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    back
                  </button>

                  <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                    Rare Skins · {unlockedCount}/{RARE_SKINS.length}
                  </span>

                  <button
                    type="button"
                    onClick={onClose}
                    className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 p-1 cursor-pointer"
                    aria-label="Close composer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="max-h-[340px] overflow-y-auto space-y-1.5 pr-0.5">
                  {RARE_SKINS.map((skin) => {
                    const unlocked = unlockedSet.has(skin.id)
                    const isSelected = surface === skin.id

                    if (unlocked) {
                      return (
                        <button
                          key={skin.id}
                          type="button"
                          onClick={() => handleSelectRareSkin(skin.id)}
                          className={`w-full text-left flex items-start justify-between gap-3 rounded-xl px-3 py-2.5 border transition cursor-pointer ${
                            isSelected
                              ? 'bg-stone-200/70 border-stone-400 dark:bg-zinc-900 dark:border-zinc-700'
                              : 'bg-white border-stone-200 hover:border-stone-300 dark:bg-[#121216] dark:border-zinc-800/80 dark:hover:border-zinc-700'
                          }`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span
                              className={`mt-0.5 w-8 h-8 rounded-lg border shrink-0 ${skin.swatch}`}
                            />
                            <div className="min-w-0 space-y-0.5">
                              <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                                {skin.label}
                              </p>
                              <p className="font-mono text-[10px] text-zinc-600 dark:text-zinc-400 leading-snug">
                                {skin.milestone} · {skin.description}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`mt-0.5 shrink-0 whitespace-nowrap inline-flex items-center gap-1 font-mono text-[10px] uppercase px-2 py-0.5 rounded-full border ${
                              isSelected
                                ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-black dark:border-zinc-100 font-semibold'
                                : 'bg-emerald-500/12 text-emerald-800 border-emerald-600/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                            }`}
                          >
                            {isSelected && <Check className="w-2.5 h-2.5" />}
                            {isSelected ? 'Active' : 'Use'}
                          </span>
                        </button>
                      )
                    }

                    return (
                      <div
                        key={skin.id}
                        className="flex items-start justify-between gap-3 rounded-xl px-3 py-2.5 bg-[#F4F2EC] border border-stone-200/90 dark:bg-zinc-950/80 dark:border-zinc-900 opacity-85 dark:opacity-80"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={`mt-0.5 w-8 h-8 rounded-lg border shrink-0 ${skin.swatch}`}
                          />
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                              {skin.label}
                            </p>
                            <p className="font-mono text-[10px] text-zinc-500 leading-snug">
                              {skin.milestone} · {skin.description}
                            </p>
                          </div>
                        </div>

                        <span className="mt-0.5 shrink-0 whitespace-nowrap inline-flex items-center gap-1 font-mono text-[10px] text-zinc-500">
                          <Lock className="w-3 h-3 shrink-0" />
                          {skin.formatProgress(unlockStatus)}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : (
              /* Main Uncluttered Composer View */
              <>
                {/* Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs uppercase tracking-widest text-zinc-600 dark:text-zinc-400">
                      Key your thought
                    </span>
                    <button
                      type="button"
                      onClick={onToggleSound}
                      className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 p-1 cursor-pointer"
                      aria-label="Toggle typing sound"
                    >
                      {soundOn ? (
                        <Volume2 className="w-3.5 h-3.5" />
                      ) : (
                        <VolumeX className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {showQuietLimit && (
                      <span
                        className={`font-mono text-[11px] ${
                          remainingInCycle <= 1
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-zinc-600 dark:text-zinc-400'
                        }`}
                      >
                        {remainingInCycle} left until wipe
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={onClose}
                      className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 p-1 cursor-pointer"
                      aria-label="Close composer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Frequency picker */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {FREQUENCIES.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        playClick(580)
                        setFrequency(f.id)
                      }}
                      className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-mono border transition cursor-pointer ${
                        frequency === f.id
                          ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-black dark:border-white font-medium'
                          : 'bg-white text-zinc-600 border-stone-200 hover:border-stone-300 hover:text-zinc-900 dark:bg-zinc-950 dark:text-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-700'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {/* Live swipeable card preview */}
                <div
                  onTouchStart={(e) => {
                    touchStartX.current = e.touches[0].clientX
                  }}
                  onTouchEnd={(e) => {
                    if (touchStartX.current === null) return
                    const dx = e.changedTouches[0].clientX - touchStartX.current
                    if (Math.abs(dx) > 48) cycleSurface(dx < 0 ? 1 : -1)
                    touchStartX.current = null
                  }}
                  className={`rounded-2xl border p-4 shadow-sm dark:shadow-none transition-colors duration-200 min-h-[168px] flex flex-col justify-between ${styles.card}`}
                >
                  <textarea
                    value={content}
                    disabled={isAtCycleLimit}
                    onChange={(e) => {
                      setContent(e.target.value.slice(0, 280))
                      playClick(760)
                    }}
                    onKeyDown={(e) => {
                      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                        e.preventDefault()
                        handleSubmit()
                      }
                    }}
                    placeholder={freqConfig.placeholder}
                    rows={4}
                    autoFocus
                    className={`w-full bg-transparent resize-none outline-none disabled:opacity-50 ${FONT_CLASS[font]} ${styles.placeholder}`}
                  />

                  <div
                    className={`pt-3 mt-2 border-t flex items-center justify-between font-mono text-[11px] ${styles.divider} ${styles.muted}`}
                  >
                    <span>
                      <span className="md:hidden">swipe card · </span>
                      {currentSurface.label.toLowerCase()}
                      <span className="hidden md:inline"> · ctrl+enter to post</span>
                    </span>
                    <span>{280 - content.length}</span>
                  </div>
                </div>

                {/* Unlocked Surface Switcher + Subtle Skins Menu Trigger */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex-1 min-w-0 flex items-center gap-2 overflow-x-auto pb-1">
                    {surfaces.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          playClick(520)
                          setSurfaceIdx(idx)
                        }}
                        className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono border transition cursor-pointer ${
                          idx === safeIdx
                            ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-black dark:border-white font-medium'
                            : 'bg-white text-zinc-600 border-stone-200 hover:border-stone-300 hover:text-zinc-900 dark:bg-zinc-900/80 dark:text-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-700'
                        }`}
                      >
                        <span className={`w-2.5 h-2.5 rounded-full border ${s.dot}`} />
                        {s.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      playClick(560)
                      setShowSkinsMenu(true)
                    }}
                    className="shrink-0 mb-1 flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-mono bg-white text-zinc-600 border border-stone-200 hover:border-stone-300 hover:text-zinc-900 dark:bg-zinc-950 dark:text-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-700 dark:hover:text-zinc-200 transition cursor-pointer"
                    aria-label="Open rare skins"
                  >
                    <Sparkles className="w-3 h-3 text-amber-600 dark:text-amber-400/80" />
                    skins {unlockedCount}/{RARE_SKINS.length}
                  </button>
                </div>

                {/* Voice / Typography toggle + Submit */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5">
                    {FONTS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          playClick(620)
                          setFont(f.id)
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-mono border transition cursor-pointer ${
                          font === f.id
                            ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-800 dark:text-white dark:border-zinc-600'
                            : 'bg-white text-zinc-600 border-stone-200 hover:text-zinc-900 dark:bg-zinc-950 dark:text-zinc-500 dark:border-zinc-800/80 dark:hover:text-zinc-300'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={!content.trim() || submitting || isAtCycleLimit}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 font-mono text-xs font-semibold disabled:opacity-40 transition cursor-pointer"
                  >
                    {submitting ? 'checking...' : 'post'}
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                </div>

                {isAtCycleLimit && !error && (
                  <p className="text-xs font-mono text-amber-900 bg-amber-500/15 border border-amber-600/35 dark:text-amber-300 dark:bg-amber-950/40 dark:border-amber-800/60 rounded-xl px-3 py-2">
                    You reached all {MAX_THOUGHTS_PER_CYCLE} thoughts for this cycle. Fresh slate at 00:00 UTC.
                  </p>
                )}

                {error && (
                  <p className="text-xs font-mono text-rose-700 bg-rose-50 border border-rose-200 dark:text-rose-400 dark:bg-rose-950/40 dark:border-rose-900/60 rounded-xl px-3 py-2">
                    {error}
                  </p>
                )}

                {notice && (
                  <p className="text-xs font-mono text-amber-900 bg-amber-500/15 border border-amber-600/35 dark:text-amber-300 dark:bg-amber-950/40 dark:border-amber-800/60 rounded-xl px-3 py-2">
                    {notice}
                  </p>
                )}
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
