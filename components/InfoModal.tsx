'use client'

import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Clock, EyeOff, Lock, Trophy, X } from 'lucide-react'
import { trackEvent } from '@/lib/tracking'
import LogoMark from './LogoMark'

const INFO_ITEMS = [
  {
    icon: Clock,
    title: '24-hour cycles',
    copy: 'Each day gets a new prompt and a fresh board. At 00:00 UTC, public posts wipe clean.',
  },
  {
    icon: EyeOff,
    title: 'Actually anonymous',
    copy: 'Your name and email never show up anywhere on the site. Replies only use thread numbers like OP, #01, and #02.',
  },
  {
    icon: Trophy,
    title: 'One survivor per cycle',
    copy: 'The most-echoed post at 00:00 UTC moves to the Survivors archive instead of getting wiped.',
  },
  {
    icon: Lock,
    title: 'Private Vault and rare skins',
    copy: 'Sign in with Google to post, echo, and keep a private copy of your own thoughts. You also unlock extra card skins as you use the board.',
  },
] as const

export default function InfoModal({
  open,
  isSignedIn,
  openedManually,
  showWelcomeNote = false,
  onClose,
  onSignIn,
}: {
  open: boolean
  isSignedIn: boolean
  openedManually: boolean
  showWelcomeNote?: boolean
  onClose: () => void
  onSignIn: () => void
}) {
  const wasOpenRef = useRef(false)

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      wasOpenRef.current = true
      trackEvent({ kind: 'metric', event: 'info_modal_shown' })
    } else if (!open) {
      wasOpenRef.current = false
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/45 dark:bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))] sm:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[400px] max-h-[85dvh] overflow-y-auto bg-[#FAF9F6] dark:bg-[#0E0E11] border border-stone-300/90 dark:border-zinc-800 rounded-3xl p-6 space-y-5 shadow-2xl"
          >
            {/* Header */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <LogoMark
                    aria-label="kyt"
                    className="h-5 w-auto shrink-0 text-zinc-950 dark:text-white"
                  />
                  <span className="font-mono text-[11px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                    key your thoughts
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 p-1 cursor-pointer"
                  aria-label="Close info"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1">
                <h2 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-white">
                  Everything clears at midnight.
                </h2>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  kyt is an anonymous text board that resets every 24 hours. No profiles or follower counts.
                </p>
              </div>
            </div>

            {/* First-visit maker note */}
            {showWelcomeNote && (
              <div className="rounded-2xl bg-[#F4F2EC] dark:bg-zinc-950/70 border border-stone-200/90 dark:border-zinc-800/80 px-4 py-3 space-y-2">
                <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                  hey, welcome to kyt. posting anything online feels weirdly permanent now, so i built a small corner of the internet where everything disappears every 24 hours. enjoy!
                </p>
                <p className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 text-right">
                  - sid
                </p>
              </div>
            )}

            {/* 4 Key Points */}
            <div className="space-y-3">
              {INFO_ITEMS.map((item) => {
                const Icon = item.icon
                return (
                  <div key={item.title} className="flex items-start gap-3">
                    <span className="mt-0.5 w-8 h-8 rounded-xl bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 flex items-center justify-center shrink-0 text-zinc-700 dark:text-zinc-300">
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                        {item.title}
                      </p>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                        {item.copy}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Footer Actions */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 px-4 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 font-mono text-xs font-semibold transition cursor-pointer"
              >
                {openedManually ? 'Got it' : 'Start reading'}
              </button>

              {!isSignedIn && (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="w-full py-1.5 font-mono text-[11px] text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition cursor-pointer"
                >
                  Sign in with Google to post
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
