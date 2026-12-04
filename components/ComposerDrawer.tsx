'use client'

import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react'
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
  SURFACE_STYLES,
  type FontId,
  type SurfaceId,
} from '@/lib/surfaces'
import { useVisualViewport } from '@/lib/useVisualViewport'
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

// Keep textarea font size >= 16px on mobile so iOS WebKit never auto-zooms on focus
const COMPOSER_TEXTAREA_FONT_CLASS: Record<FontId, string> = {
  clean: 'font-sans text-base md:text-[15px] leading-relaxed',
  mono: 'font-mono text-base md:text-[13.5px] leading-relaxed tracking-tight',
  serif: 'font-serif text-[21px] leading-snug',
  loud: 'font-loud uppercase tracking-wide text-[21px] leading-tight font-semibold',
}

type ComposerDrawerProps = {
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
}

function ComposerDrawerContent({
  content,
  setContent,
  audioRef,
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
}: Omit<ComposerDrawerProps, 'open'> & {
  content: string
  setContent: (value: string) => void
  audioRef: MutableRefObject<AudioContext | null>
}) {
  const surfaces = useMemo(
    () => getAvailableSurfaces(unlockStatus.unlockedSurfaces),
    [unlockStatus.unlockedSurfaces]
  )
  const unlockedSet = useMemo(
    () => new Set<SurfaceId>(unlockStatus.unlockedSurfaces),
    [unlockStatus.unlockedSurfaces]
  )

  const [frequency, setFrequency] = useState<FrequencyId>(defaultFrequency)
  const [pickedSurfaceId, setPickedSurfaceId] = useState<SurfaceId | null>(null)
  const [pickedFont, setPickedFont] = useState<FontId | null>(null)
  const [showSkinsMenu, setShowSkinsMenu] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const touchStartX = useRef<number | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const scrollBodyRef = useRef<HTMLDivElement | null>(null)
  const vv = useVisualViewport(true)

  useEffect(() => {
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
  }, [showSkinsMenu, onClose])

  const desiredSurfaceId = pickedSurfaceId ?? defaultSurface
  const resolvedIdx = surfaces.findIndex((s) => s.id === desiredSurfaceId)
  const safeIdx = resolvedIdx >= 0 ? resolvedIdx : 0
  const currentSurface = surfaces[safeIdx]
  const surface = currentSurface.id
  const font = pickedFont ?? defaultFont
  const styles = SURFACE_STYLES[surface]
  const freqConfig = FREQUENCY_MAP[frequency] ?? FREQUENCY_MAP['daily-prompt']

  const showQuietLimit =
    remainingInCycle !== null && remainingInCycle <= LOW_ALLOWANCE_THRESHOLD
  const isAtCycleLimit = remainingInCycle !== null && remainingInCycle <= 0
  const unlockedCount = unlockStatus.unlockedSurfaces.length
  const keyboardOpen = Boolean(vv?.keyboardOpen)

  useEffect(() => {
    if (showSkinsMenu || isAtCycleLimit) return
    const timer = window.setTimeout(() => {
      textareaRef.current?.focus({ preventScroll: true })
    }, 180)
    return () => window.clearTimeout(timer)
  }, [showSkinsMenu, isAtCycleLimit])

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
    const nextIdx = (safeIdx + delta + surfaces.length) % surfaces.length
    setPickedSurfaceId(surfaces[nextIdx].id)
  }

  function handleSelectRareSkin(skinId: SurfaceId) {
    const idx = surfaces.findIndex((s) => s.id === skinId)
    if (idx < 0) return
    playClick(600)
    setPickedSurfaceId(skinId)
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
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={
        vv
          ? { top: vv.offsetTop, height: vv.height, bottom: 'auto' }
          : undefined
      }
      className="fixed inset-0 z-50 bg-black/45 dark:bg-black/80 backdrop-blur-sm flex items-end md:items-center justify-center pt-[max(1rem,env(safe-area-inset-top))] md:p-6"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ type: 'spring', damping: 28, stiffness: 320 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[430px] md:max-w-lg max-h-full md:max-h-[88dvh] bg-[#FAF9F6] dark:bg-[#0E0E11] border-t md:border border-stone-300/90 dark:border-zinc-800 rounded-t-3xl md:rounded-3xl flex flex-col overflow-hidden shadow-2xl"
      >
            {showSkinsMenu ? (
              /* Tucked-away Rare Skins Sub-View */
              <div className="flex flex-col min-h-0 flex-1">
                <div className="shrink-0 flex items-center justify-between px-5 pt-5 pb-3">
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

                <div className="flex-1 min-h-0 max-h-[340px] overflow-y-auto overscroll-contain space-y-1.5 px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] md:pb-5">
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
                <div
                  className={`shrink-0 flex items-center justify-between px-5 ${
                    keyboardOpen ? 'pt-3.5 pb-2' : 'pt-5 pb-3'
                  }`}
                >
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

                {/* Scrollable composer body */}
                <div
                  ref={scrollBodyRef}
                  className={`flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 ${
                    keyboardOpen ? 'space-y-2.5 pb-2' : 'space-y-3.5 pb-3'
                  }`}
                >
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
                    className={`rounded-2xl border p-4 shadow-sm dark:shadow-none transition-colors duration-200 flex flex-col justify-between ${
                      keyboardOpen ? 'min-h-[124px]' : 'min-h-[168px]'
                    } ${styles.card}`}
                  >
                    <textarea
                      ref={textareaRef}
                      value={content}
                      disabled={isAtCycleLimit}
                      onFocus={() => {
                        if (scrollBodyRef.current) {
                          scrollBodyRef.current.scrollTop = 0
                        }
                      }}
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
                      rows={keyboardOpen ? 3 : 4}
                      className={`w-full bg-transparent resize-none outline-none disabled:opacity-50 ${COMPOSER_TEXTAREA_FONT_CLASS[font]} ${styles.placeholder}`}
                    />

                    <div
                      className={`pt-2.5 mt-2 border-t flex items-center justify-between font-mono text-[11px] ${styles.divider} ${styles.muted}`}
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
                            setPickedSurfaceId(s.id)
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
                </div>

                {/* Pinned Footer: Voice / Typography toggle + Submit */}
                <div
                  className={`shrink-0 flex items-center justify-between gap-2 px-5 pt-2.5 border-t border-stone-200/70 dark:border-zinc-900 ${
                    keyboardOpen
                      ? 'pb-3'
                      : 'pb-[calc(1.25rem+env(safe-area-inset-bottom))] md:pb-5'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    {FONTS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          playClick(620)
                          setPickedFont(f.id)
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
              </>
            )}
      </motion.div>
    </motion.div>
  )
}

export default function ComposerDrawer({ open, ...rest }: ComposerDrawerProps) {
  const [content, setContent] = useState('')
  const audioRef = useRef<AudioContext | null>(null)

  return (
    <AnimatePresence>
      {open && (
        <ComposerDrawerContent
          {...rest}
          content={content}
          setContent={setContent}
          audioRef={audioRef}
        />
      )}
    </AnimatePresence>
  )
}
