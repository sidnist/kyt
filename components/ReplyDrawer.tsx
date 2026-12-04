'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUp, X } from 'lucide-react'
import type { PublicThought } from '@/lib/types'
import { useVisualViewport } from '@/lib/useVisualViewport'
import FormattedText from './FormattedText'

type PublicReply = {
  id: string
  thought_id: string
  alias: string
  content: string
  created_at: string
  is_mine: boolean
}

function ReplyDrawerContent({
  thought,
  isSignedIn,
  onClose,
  onRequireAuth,
  onReplyCountChange,
}: {
  thought: PublicThought
  isSignedIn: boolean
  onClose: () => void
  onRequireAuth: (action: () => void) => void
  onReplyCountChange: (thoughtId: string, count: number) => void
}) {
  const [replies, setReplies] = useState<PublicReply[]>([])
  const [loading, setLoading] = useState(true)
  const [unavailable, setUnavailable] = useState(false)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const vv = useVisualViewport(true)
  const keyboardOpen = Boolean(vv?.keyboardOpen)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    fetch(`/api/replies?thoughtId=${encodeURIComponent(thought.id)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = await res.json().catch(() => null)
        if (!active) return
        if (res.status === 404) {
          setUnavailable(true)
          setReplies([])
          return
        }
        if (!res.ok) {
          setError(data?.error ?? 'Could not load thread.')
          setReplies([])
          return
        }
        setReplies(Array.isArray(data?.replies) ? data.replies : [])
      })
      .catch((err) => {
        if (!active || (err instanceof Error && err.name === 'AbortError')) return
        setError('Could not load thread.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [thought.id])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  async function handleSend() {
    if (!text.trim() || sending || unavailable) return
    if (!isSignedIn) {
      onRequireAuth(() => {})
      return
    }

    setSending(true)
    setError(null)
    setNotice(null)

    try {
      const res = await fetch('/api/replies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ thoughtId: thought.id, content: text }),
      })
      const data = await res.json().catch(() => ({}))

      if (res.status === 404) {
        setUnavailable(true)
        setText('')
        return
      }

      if (res.status === 202 || data.quarantined) {
        setText('')
        setNotice(data.message ?? 'Reply sent for quick review.')
        return
      }

      if (!res.ok) {
        setError(data.error ?? 'Could not send reply.')
        return
      }

      setReplies((prev) => [...prev, data.reply])
      onReplyCountChange(thought.id, data.reply_count)
      setText('')
    } catch {
      setError('Network error.')
    } finally {
      setSending(false)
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
        className="w-full max-w-[430px] md:max-w-lg max-h-full md:max-h-[82dvh] bg-[#FAF9F6] dark:bg-[#0E0E11] border-t md:border border-stone-300/90 dark:border-zinc-800 rounded-t-3xl md:rounded-3xl flex flex-col shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-stone-200/90 dark:border-zinc-900 flex items-center justify-between">
          <span className="font-mono text-xs uppercase tracking-widest text-zinc-600 dark:text-zinc-400">
            Anonymous Thread
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 p-1 cursor-pointer"
            aria-label="Close thread"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Original Thought */}
        <div className="min-w-0 px-5 py-3.5 bg-[#F4F2EC] dark:bg-zinc-950/70 border-b border-stone-200/90 dark:border-zinc-900 space-y-1.5">
          <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-zinc-900 text-white dark:bg-zinc-800 dark:text-zinc-200">
            OP
          </span>
          <p className="text-sm text-zinc-900 dark:text-zinc-200 leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
            <FormattedText text={thought.content} />
          </p>
        </div>

        {/* Replies list */}
        <div className="flex-1 min-h-0 min-w-0 overflow-y-auto overscroll-contain px-5 py-4 space-y-3">
          {loading ? (
            <p className="text-xs font-mono text-zinc-500 text-center py-6">
              loading thread...
            </p>
          ) : unavailable ? (
            <p className="text-xs font-mono text-zinc-500 text-center py-6">
              This thought is no longer available.
            </p>
          ) : replies.length === 0 ? (
            <p className="text-xs font-mono text-zinc-500 text-center py-6">
              No replies yet. First reply gets #01.
            </p>
          ) : (
            replies.map((r) => (
              <div
                key={r.id}
                className="min-w-0 max-w-full rounded-xl bg-white dark:bg-[#141418] border border-stone-200 dark:border-zinc-800/70 p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span
                    className={`px-1.5 py-0.5 rounded ${
                      r.alias === 'OP'
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-black font-semibold'
                        : 'bg-stone-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}
                  >
                    {r.alias}
                  </span>
                  {r.is_mine && <span className="text-zinc-500">you</span>}
                </div>
                <p className="text-sm text-zinc-900 dark:text-zinc-200 leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                  <FormattedText text={r.content} />
                </p>
              </div>
            ))
          )}
        </div>

        {/* Reply composer */}
        <div
          className={`shrink-0 px-4 pt-3.5 border-t border-stone-200/90 dark:border-zinc-900 space-y-2 ${
            keyboardOpen
              ? 'pb-3'
              : 'pb-[calc(1rem+env(safe-area-inset-bottom))] md:pb-4'
          }`}
        >
          {error && (
            <p className="text-xs font-mono text-rose-700 dark:text-rose-400">{error}</p>
          )}
          {notice && (
            <p className="text-xs font-mono text-amber-800 dark:text-amber-300">{notice}</p>
          )}
          <div className="flex items-center gap-2">
            <input
              value={text}
              disabled={unavailable || sending}
              onChange={(e) => setText(e.target.value.slice(0, 200))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSend()
              }}
              placeholder={
                unavailable
                  ? 'This thought is no longer available.'
                  : isSignedIn
                    ? 'Reply anonymously...'
                    : 'Sign in to join this thread...'
              }
              className="flex-1 bg-white dark:bg-zinc-950 border border-stone-300 dark:border-zinc-800 rounded-full px-4 py-2.5 text-base md:text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 outline-none focus:border-zinc-500 dark:focus:border-zinc-600 disabled:opacity-50"
            />
            <button
              type="button"
              onClick={handleSend}
              disabled={unavailable || sending || (isSignedIn && !text.trim())}
              className="p-2.5 rounded-full bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 disabled:opacity-40 cursor-pointer"
              aria-label="Send reply"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

export default function ReplyDrawer({
  thought,
  isSignedIn,
  onClose,
  onRequireAuth,
  onReplyCountChange,
}: {
  thought: PublicThought | null
  isSignedIn: boolean
  onClose: () => void
  onRequireAuth: (action: () => void) => void
  onReplyCountChange: (thoughtId: string, count: number) => void
}) {
  return (
    <AnimatePresence>
      {thought && (
        <ReplyDrawerContent
          key={thought.id}
          thought={thought}
          isSignedIn={isSignedIn}
          onClose={onClose}
          onRequireAuth={onRequireAuth}
          onReplyCountChange={onReplyCountChange}
        />
      )}
    </AnimatePresence>
  )
}
