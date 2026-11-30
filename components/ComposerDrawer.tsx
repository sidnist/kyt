'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Volume2, VolumeX, X, ArrowUp } from 'lucide-react'
import {
  COMPOSER_SURFACES,
  FONTS,
  FONT_CLASS,
  SURFACE_STYLES,
  type FontId,
} from '@/lib/surfaces'
import {
  FREQUENCIES,
  FREQUENCY_MAP,
  LOW_ALLOWANCE_THRESHOLD,
  MAX_THOUGHTS_PER_CYCLE,
  type FrequencyId,
} from '@/lib/frequencies'
import type { PublicThought } from '@/lib/types'

const SOUND_STORAGE_KEY = 'kyt_sound_on'

export default function ComposerDrawer({
  open,
  defaultFrequency,
  remainingInCycle,
  onClose,
  onCreated,
  onRemainingChange,
}: {
  open: boolean
  defaultFrequency: FrequencyId
  remainingInCycle: number | null
  onClose: () => void
  onCreated: (thought: PublicThought, remaining?: number) => void
  onRemainingChange: (remaining: number) => void
}) {
  const [content, setContent] = useState('')
  const [frequency, setFrequency] = useState<FrequencyId>(defaultFrequency)
  const [surfaceIdx, setSurfaceIdx] = useState(0)
  const [font, setFont] = useState<FontId>('clean')
  const [soundOn, setSoundOn] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const audioRef = useRef<AudioContext | null>(null)
  const touchStartX = useRef<number | null>(null)

  useEffect(() => {
    const saved = window.localStorage.getItem(SOUND_STORAGE_KEY)
    if (saved !== null) {
      setSoundOn(saved === 'true')
    }
  }, [])

  useEffect(() => {
    if (open) {
      setFrequency(defaultFrequency)
      setError(null)
      setNotice(null)
    }
  }, [open, defaultFrequency])

  const surface = COMPOSER_SURFACES[surfaceIdx].id
  const styles = SURFACE_STYLES[surface]
  const freqConfig = FREQUENCY_MAP[frequency] ?? FREQUENCY_MAP['daily-prompt']

  const showQuietLimit =
    remainingInCycle !== null && remainingInCycle <= LOW_ALLOWANCE_THRESHOLD
  const isAtCycleLimit = remainingInCycle !== null && remainingInCycle <= 0

  function toggleSound() {
    setSoundOn((prev) => {
      const next = !prev
      window.localStorage.setItem(SOUND_STORAGE_KEY, String(next))
      return next
    })
  }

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
    setSurfaceIdx((prev) => (prev + delta + COMPOSER_SURFACES.length) % COMPOSER_SURFACES.length)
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

      onCreated(data.thought, data.remainingInCycle)
      setContent('')
      setSurfaceIdx(0)
      setFont('clean')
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
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end justify-center"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[430px] bg-[#0E0E11] border-t border-zinc-800 rounded-t-3xl p-5 space-y-4"
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs uppercase tracking-widest text-zinc-400">
                  Key your thought
                </span>
                <button
                  type="button"
                  onClick={toggleSound}
                  className="text-zinc-500 hover:text-zinc-200 p-1 cursor-pointer"
                  aria-label="Toggle typing sound"
                >
                  {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                </button>
              </div>

              <div className="flex items-center gap-2">
                {showQuietLimit && (
                  <span
                    className={`font-mono text-[11px] ${
                      remainingInCycle <= 1 ? 'text-amber-400' : 'text-zinc-400'
                    }`}
                  >
                    {remainingInCycle} left until wipe
                  </span>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="text-zinc-500 hover:text-zinc-200 p-1 cursor-pointer"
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
                      ? 'bg-zinc-100 text-black border-zinc-100 font-medium'
                      : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:border-zinc-700'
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
              className={`rounded-2xl border p-4 transition-colors duration-200 min-h-[168px] flex flex-col justify-between ${styles.card}`}
            >
              <textarea
                value={content}
                disabled={isAtCycleLimit}
                onChange={(e) => {
                  setContent(e.target.value.slice(0, 280))
                  playClick(760)
                }}
                placeholder={freqConfig.placeholder}
                rows={4}
                autoFocus
                className={`w-full bg-transparent resize-none outline-none disabled:opacity-50 ${FONT_CLASS[font]} ${styles.placeholder}`}
              />

              <div
                className={`pt-3 mt-2 border-t flex items-center justify-between font-mono text-[11px] ${styles.divider} ${styles.muted}`}
              >
                <span>swipe card · {COMPOSER_SURFACES[surfaceIdx].label.toLowerCase()}</span>
                <span>{280 - content.length}</span>
              </div>
            </div>

            {/* Surface switcher */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {COMPOSER_SURFACES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    playClick(520)
                    setSurfaceIdx(idx)
                  }}
                  className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono border transition cursor-pointer ${
                    idx === surfaceIdx
                      ? 'bg-zinc-100 text-black border-zinc-100 font-medium'
                      : 'bg-zinc-900/80 text-zinc-400 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <span className={`w-2.5 h-2.5 rounded-full border ${s.dot}`} />
                  {s.label}
                </button>
              ))}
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
                        ? 'bg-zinc-800 text-white border-zinc-600'
                        : 'bg-zinc-950 text-zinc-500 border-zinc-800/80 hover:text-zinc-300'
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
                className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-black font-mono text-xs font-semibold hover:bg-zinc-200 disabled:opacity-40 transition cursor-pointer"
              >
                {submitting ? 'checking...' : 'post'}
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            </div>

            {isAtCycleLimit && !error && (
              <p className="text-xs font-mono text-amber-300 bg-amber-950/40 border border-amber-800/60 rounded-xl px-3 py-2">
                You reached all {MAX_THOUGHTS_PER_CYCLE} thoughts for this cycle. Fresh slate at 00:00 UTC.
              </p>
            )}

            {error && (
              <p className="text-xs font-mono text-rose-400 bg-rose-950/40 border border-rose-900/60 rounded-xl px-3 py-2">
                {error}
              </p>
            )}

            {notice && (
              <p className="text-xs font-mono text-amber-300 bg-amber-950/40 border border-amber-800/60 rounded-xl px-3 py-2">
                {notice}
              </p>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}