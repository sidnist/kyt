'use client'

import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, Heart, MessageCircle, Sparkles, Trophy, X } from 'lucide-react'
import { findSkinForNotificationTitle } from '@/lib/unlocks'
import type { ActivityItem } from '@/lib/types'

function timeAgo(iso: string) {
  const mins = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000))
  if (mins < 60) return `${mins}m`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h`
  return `${Math.floor(hrs / 24)}d`
}

export default function ActivityDrawer({
  open,
  items,
  onClose,
  onMarkedRead,
  onSelectThought,
  onSelectSkin,
}: {
  open: boolean
  items: ActivityItem[]
  onClose: () => void
  onMarkedRead: () => void
  onSelectThought: (thoughtId: string) => void
  onSelectSkin?: () => void
}) {
  const hasUnread = items.some((item) => !item.is_read)
  const isDevMock =
    process.env.NODE_ENV === 'development' &&
    items.some((item) => item.id.startsWith('dev-mock-'))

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
            className="w-full max-w-[430px] md:max-w-lg max-h-[80dvh] bg-[#FAF9F6] dark:bg-[#0E0E11] border-t md:border border-stone-300/90 dark:border-zinc-800 rounded-t-3xl md:rounded-3xl flex flex-col shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-stone-200/90 dark:border-zinc-900 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                <span className="font-mono text-xs uppercase tracking-widest text-zinc-800 dark:text-zinc-300">
                  Activity
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 p-1 cursor-pointer"
                aria-label="Close activity"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2.5">
              {items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 dark:border-zinc-800 bg-white/60 dark:bg-transparent p-8 text-center space-y-1.5">
                  <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">
                    All quiet
                  </p>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    Replies, echo milestones, rare skin unlocks, and Cycle Survivor wins appear here.
                  </p>
                </div>
              ) : (
                items.map((item) => {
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
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (item.thought_id) {
                          onSelectThought(item.thought_id)
                        } else if (unlockedSkin && onSelectSkin) {
                          onSelectSkin()
                        }
                      }}
                      className={`w-full text-left rounded-2xl border p-3.5 transition ${
                        isClickable
                          ? 'cursor-pointer hover:border-stone-400 dark:hover:border-zinc-700'
                          : 'cursor-default'
                      } ${
                        !item.is_read
                          ? 'bg-white border-stone-300 shadow-xs dark:shadow-none dark:bg-zinc-900/80 dark:border-zinc-700'
                          : 'bg-[#F4F2EC] border-stone-200 dark:bg-[#141418] dark:border-zinc-800/70'
                      }`}
                    >
                      <div className="flex items-start gap-3">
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
                          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed line-clamp-2">
                            {item.body}
                          </p>
                        </div>
                      </div>
                    </button>
                  )
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}