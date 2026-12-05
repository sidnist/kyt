'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'
import { AnimatePresence, motion, type PanInfo } from 'framer-motion'
import { Bell, Heart, MessageCircle, Sparkles, Trophy, X } from 'lucide-react'
import { findSkinForNotificationTitle } from '@/lib/unlocks'
import type { ActivityItem } from '@/lib/types'
import BrandLoader from './BrandLoader'

function timeAgo(iso: string) {
  const mins = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000))
  if (mins < 60) return `${mins}m`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h`
  return `${Math.floor(hrs / 24)}d`
}

function subscribeCoarsePointer(onStoreChange: () => void) {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {}
  const mq = window.matchMedia('(pointer: coarse)')
  mq.addEventListener('change', onStoreChange)
  return () => mq.removeEventListener('change', onStoreChange)
}

function getCoarsePointerSnapshot() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(pointer: coarse)').matches
}

function getServerCoarsePointer() {
  return false
}

export default function ActivityDrawer({
  open,
  items,
  loading = false,
  onClose,
  onMarkedRead,
  onSelectThought,
  onSelectSkin,
  onDismiss,
  onClearAll,
}: {
  open: boolean
  items: ActivityItem[]
  loading?: boolean
  onClose: () => void
  onMarkedRead: () => void
  onSelectThought: (thoughtId: string) => void
  onSelectSkin?: () => void
  onDismiss: (id: string) => void
  onClearAll: () => void
}) {
  const hasUnread = items.some((item) => !item.is_read)
  const isDevMock =
    process.env.NODE_ENV === 'development' &&
    items.some((item) => item.id.startsWith('dev-mock-'))
  const isTouchPointer = useSyncExternalStore(
    subscribeCoarsePointer,
    getCoarsePointerSnapshot,
    getServerCoarsePointer
  )
  const draggedIdRef = useRef<string | null>(null)

  useEffect(() => {
    if (!open || !hasUnread || isDevMock) return
    fetch('/api/notifications', { method: 'PATCH' })
      .then((res) => {
        if (res.ok) onMarkedRead()
      })
      .catch(() => {})
  }, [open, hasUnread, isDevMock, onMarkedRead])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  function handleDragEnd(itemId: string, info: PanInfo) {
    if (info.offset.x < -75 || info.velocity.x < -500) {
      onDismiss(itemId)
    }
    setTimeout(() => {
      if (draggedIdRef.current === itemId) {
        draggedIdRef.current = null
      }
    }, 120)
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/45 dark:bg-black/80 backdrop-blur-sm flex items-end md:items-center justify-center pt-[max(1rem,env(safe-area-inset-top))] md:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[430px] md:max-w-lg max-h-[80dvh] bg-[#FAF9F6] dark:bg-[#0E0E11] border-t md:border border-stone-300/90 dark:border-zinc-800 rounded-t-3xl md:rounded-3xl flex flex-col shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-stone-200/90 dark:border-zinc-900 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                <span className="font-mono text-xs uppercase tracking-widest text-zinc-800 dark:text-zinc-300">
                  Activity
                </span>
              </div>
              <div className="flex items-center gap-3">
                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearAll}
                    className="text-[11px] font-mono text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 transition cursor-pointer"
                  >
                    clear all
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 p-1 cursor-pointer"
                  aria-label="Close activity"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-w-0 overflow-y-auto px-5 py-4">
              {loading && items.length === 0 ? (
                <BrandLoader fullScreen={false} label="loading..." />
              ) : items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 dark:border-zinc-800 bg-white/60 dark:bg-transparent p-8 text-center space-y-1.5">
                  <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">
                    All quiet
                  </p>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    Replies, echo milestones, rare skin unlocks, and Cycle Survivor wins appear here.
                  </p>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {items.map((item) => {
                    const unlockedSkin =
                      item.type === 'milestone'
                        ? findSkinForNotificationTitle(item.title)
                        : null
                    const Icon = unlockedSkin
                      ? Sparkles
                      : item.type === 'survivor'
                        ? Trophy
                        : item.type === 'milestone'
                          ? Heart
                          : MessageCircle
                    const iconColor = unlockedSkin
                      ? 'text-violet-600 dark:text-violet-400'
                      : item.type === 'survivor'
                        ? 'text-amber-600 dark:text-amber-400'
                        : item.type === 'milestone'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-zinc-600 dark:text-zinc-300'
                    const isClickable = Boolean(
                      item.thought_id || (unlockedSkin && onSelectSkin)
                    )

                    return (
                      <motion.div
                        key={item.id}
                        layout="position"
                        initial={{ opacity: 1, x: 0 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -40, height: 0, marginBottom: 0 }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        drag={isTouchPointer ? 'x' : false}
                        dragDirectionLock={isTouchPointer}
                        dragConstraints={{ left: -120, right: 0 }}
                        dragElastic={{ left: 0.2, right: 0.05 }}
                        dragSnapToOrigin
                        onDragStart={() => {
                          draggedIdRef.current = item.id
                        }}
                        onDragEnd={(_, info) => handleDragEnd(item.id, info)}
                        className="mb-2.5 last:mb-0 overflow-hidden"
                      >
                        <div
                          className={`group relative min-w-0 max-w-full rounded-2xl border transition ${
                            isClickable
                              ? 'hover:border-stone-400 dark:hover:border-zinc-700'
                              : ''
                          } ${
                            !item.is_read
                              ? 'bg-white border-stone-300 shadow-xs dark:shadow-none dark:bg-zinc-900/80 dark:border-zinc-700'
                              : 'bg-[#F4F2EC] border-stone-200 dark:bg-[#141418] dark:border-zinc-800/70'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              if (draggedIdRef.current === item.id) return
                              if (item.thought_id) {
                                onSelectThought(item.thought_id)
                              } else if (unlockedSkin && onSelectSkin) {
                                onSelectSkin()
                              }
                            }}
                            className={`w-full min-w-0 max-w-full text-left p-3.5 pr-10 ${
                              isClickable ? 'cursor-pointer' : 'cursor-default'
                            }`}
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              {unlockedSkin && (
                                <span
                                  className={`mt-0.5 w-8 h-8 rounded-lg border shrink-0 ${unlockedSkin.swatch}`}
                                  aria-hidden="true"
                                />
                              )}
                              <div className="flex-1 min-w-0 space-y-1.5">
                                <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                                  <span className="flex items-center gap-1.5 text-zinc-900 dark:text-zinc-100 font-medium min-w-0">
                                    <Icon className={`w-3.5 h-3.5 shrink-0 ${iconColor}`} />
                                    <span className="truncate">{item.title}</span>
                                    {!item.is_read && (
                                      <span
                                        className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"
                                        aria-label="Unread"
                                      />
                                    )}
                                  </span>
                                  <span className="text-zinc-500 shrink-0">
                                    {timeAgo(item.created_at)}
                                  </span>
                                </div>
                                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed line-clamp-2 whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                                  {item.body}
                                </p>
                              </div>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              onDismiss(item.id)
                            }}
                            aria-label="Dismiss notification"
                            className="absolute top-2.5 right-2.5 p-1 rounded-full text-zinc-500 opacity-60 sm:opacity-40 sm:group-hover:opacity-100 hover:opacity-100 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-stone-200/70 dark:hover:bg-zinc-800 transition cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </motion.div>
                    )
                  })}
                </AnimatePresence>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
