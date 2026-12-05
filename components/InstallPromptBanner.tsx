'use client'

import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, MoreHorizontal, PlusSquare, Share, X } from 'lucide-react'
import type { InstallPlatformMode } from '@/lib/useInstallPrompt'
import LogoMark from './LogoMark'

export function IosInstallSheet({
  open,
  mode,
  onClose,
  onGotIt,
}: {
  open: boolean
  mode: 'ios-safari' | 'ios-inapp'
  onClose: () => void
  onGotIt: () => void
}) {
  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  const isInApp = mode === 'ios-inapp'

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="md:hidden fixed inset-0 z-50 bg-black/45 dark:bg-black/80 backdrop-blur-sm flex items-end justify-center px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))]"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 28, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 28, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[400px] bg-[#FAF9F6] dark:bg-[#0E0E11] border border-stone-300/90 dark:border-zinc-800 rounded-3xl p-6 space-y-5 shadow-2xl"
          >
            {/* Header */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <LogoMark
                    aria-label="kyt"
                    className="h-5 w-auto shrink-0 text-zinc-950 dark:text-white"
                  />
                  <span className="font-mono text-[11px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                    Add to Home Screen
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 p-1 cursor-pointer"
                  aria-label="Close install guide"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1">
                <h2 className="text-base font-semibold tracking-tight text-zinc-950 dark:text-white">
                  {isInApp ? 'Open in Safari to add kyt' : 'Install kyt on your home screen'}
                </h2>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {isInApp
                    ? 'In-app browsers cannot pin apps directly. Switch to Safari first.'
                    : 'Launch kyt full-screen with one tap before the 00:00 UTC wipe.'}
                </p>
              </div>
            </div>

            {/* Steps */}
            {isInApp ? (
              <ol className="space-y-3">
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 w-8 h-8 rounded-xl bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 flex items-center justify-center shrink-0 text-zinc-700 dark:text-zinc-300">
                    <MoreHorizontal className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                      Step 1
                    </p>
                    <p className="text-xs text-zinc-800 dark:text-zinc-200 leading-relaxed">
                      Tap the <span className="font-mono font-semibold">...</span> or browser menu
                      icon and choose <span className="font-semibold">Open in Safari</span>.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 w-8 h-8 rounded-xl bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 flex items-center justify-center shrink-0 text-zinc-700 dark:text-zinc-300">
                    <Share className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                      Step 2
                    </p>
                    <p className="text-xs text-zinc-800 dark:text-zinc-200 leading-relaxed">
                      In Safari, tap <span className="font-semibold">Share</span> {'->'}{' '}
                      <span className="font-semibold">Add to Home Screen</span>.
                    </p>
                  </div>
                </li>
              </ol>
            ) : (
              <ol className="space-y-3">
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 w-8 h-8 rounded-xl bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 flex items-center justify-center shrink-0 text-zinc-700 dark:text-zinc-300">
                    <Share className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                      Step 1
                    </p>
                    <p className="text-xs text-zinc-800 dark:text-zinc-200 leading-relaxed">
                      Tap the <span className="font-semibold">Share</span> icon in your browser
                      toolbar.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 w-8 h-8 rounded-xl bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 flex items-center justify-center shrink-0 text-zinc-700 dark:text-zinc-300">
                    <PlusSquare className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                      Step 2
                    </p>
                    <p className="text-xs text-zinc-800 dark:text-zinc-200 leading-relaxed">
                      Scroll down and tap <span className="font-semibold">Add to Home Screen</span>.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 w-8 h-8 rounded-xl bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 flex items-center justify-center shrink-0 text-zinc-700 dark:text-zinc-300">
                    <Check className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                      Step 3
                    </p>
                    <p className="text-xs text-zinc-800 dark:text-zinc-200 leading-relaxed">
                      Tap <span className="font-semibold">Add</span> in the top right to launch kyt
                      full-screen.
                    </p>
                  </div>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={onGotIt}
              className="w-full py-2.5 px-4 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 font-mono text-xs font-semibold transition cursor-pointer"
            >
              Got it
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default function InstallPromptBanner({
  visible,
  platformMode,
  onInstall,
  onOpenIosGuide,
  onDismiss,
}: {
  visible: boolean
  platformMode: InstallPlatformMode
  onInstall: () => void
  onOpenIosGuide: () => void
  onDismiss: () => void
}) {
  const showBanner = visible && platformMode !== 'none'
  const isAndroidNative = platformMode === 'android-native'

  return (
    <AnimatePresence>
      {showBanner && (
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 20, opacity: 0 }}
          transition={{ type: 'spring', damping: 28, stiffness: 320 }}
          className="md:hidden fixed bottom-[calc(5.75rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 w-full max-w-[430px] px-3 z-30 pointer-events-none"
        >
          <div className="pointer-events-auto rounded-2xl bg-[#FAF9F6]/95 dark:bg-[#0E0E11]/95 backdrop-blur-md border border-stone-300/90 dark:border-zinc-800 px-3.5 py-3 shadow-xl flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 flex items-center justify-center shrink-0">
                <LogoMark className="h-3.5 w-auto text-zinc-950 dark:text-white" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-950 dark:text-white leading-tight truncate">
                  Add kyt to your home screen
                </p>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-snug truncate">
                  Faster access before the 00:00 UTC wipe.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={isAndroidNative ? onInstall : onOpenIosGuide}
                className="px-3 py-1.5 rounded-full bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 font-mono text-[11px] font-semibold whitespace-nowrap transition cursor-pointer"
              >
                {isAndroidNative ? 'Install' : 'How to add'}
              </button>
              <button
                type="button"
                onClick={onDismiss}
                className="p-1 rounded-full text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 transition cursor-pointer"
                aria-label="Dismiss install prompt"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
