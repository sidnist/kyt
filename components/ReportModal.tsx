'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Flag, X } from 'lucide-react'
import {
  REPORT_REASON_MAX_NOTE_LENGTH,
  REPORT_REASONS,
  type ReportReasonId,
} from '@/lib/reports'

export type ReportTarget = {
  thoughtId: string
  replyId?: string | null
}

function ReportModalContent({
  target,
  onClose,
  onSubmitted,
}: {
  target: ReportTarget
  onClose: () => void
  onSubmitted: (target: ReportTarget) => void
}) {
  const [selectedId, setSelectedId] = useState<ReportReasonId | null>(null)
  const [details, setDetails] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [submitting, onClose])

  async function handleSubmit() {
    if (!selectedId || submitting) return

    if (
      process.env.NODE_ENV === 'development' &&
      target.thoughtId.startsWith('dev-mock-')
    ) {
      onSubmitted(target)
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          thoughtId: target.thoughtId,
          replyId: target.replyId ?? undefined,
          reasonId: selectedId,
          details: selectedId === 'other' ? details : undefined,
        }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        setError(data?.error ?? 'Could not submit report. Please try again.')
        return
      }
      onSubmitted(target)
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const isReply = Boolean(target.replyId)

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/45 dark:bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))] sm:p-4"
      onClick={() => {
        if (!submitting) onClose()
      }}
    >
      <motion.div
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 24, opacity: 0 }}
        transition={{ type: 'spring', damping: 28, stiffness: 320 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[400px] max-h-[88dvh] overflow-y-auto bg-[#FAF9F6] dark:bg-[#0E0E11] border border-stone-300/90 dark:border-zinc-800 rounded-3xl p-6 space-y-4 shadow-2xl"
      >
        {/* Header */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Flag className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <h2 className="text-base font-semibold tracking-tight text-zinc-950 dark:text-white">
                {isReply ? 'Report reply' : 'Report thought'}
              </h2>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 p-1 cursor-pointer disabled:opacity-40"
              aria-label="Close report dialog"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Pick the reason that fits best. Reports stay anonymous.
          </p>
        </div>

        {/* Reason list */}
        <div role="radiogroup" aria-label="Report reason" className="space-y-2">
          {REPORT_REASONS.map((option) => {
            const isSelected = selectedId === option.id
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={submitting}
                onClick={() => {
                  setSelectedId(option.id)
                  setError(null)
                }}
                className={`w-full text-left rounded-2xl border px-3.5 py-2.5 flex items-start gap-3 transition cursor-pointer disabled:opacity-50 ${
                  isSelected
                    ? 'bg-white border-zinc-900 ring-1 ring-zinc-900/15 dark:bg-zinc-900 dark:border-zinc-200 dark:ring-white/15'
                    : 'bg-white/70 border-stone-200/90 hover:border-stone-300 dark:bg-zinc-950/60 dark:border-zinc-800/90 dark:hover:border-zinc-700'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition ${
                    isSelected
                      ? 'border-zinc-900 dark:border-zinc-100'
                      : 'border-stone-400 dark:border-zinc-600'
                  }`}
                >
                  {isSelected && (
                    <span className="w-2 h-2 rounded-full bg-zinc-900 dark:bg-zinc-100" />
                  )}
                </span>
                <span className="min-w-0 flex-1 space-y-0.5">
                  <span className="block text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {option.label}
                  </span>
                  <span className="block text-[11px] text-zinc-600 dark:text-zinc-400 leading-snug">
                    {option.description}
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        {/* Conditional note field */}
        {selectedId === 'other' && (
          <div className="space-y-1">
            <textarea
              value={details}
              onChange={(e) =>
                setDetails(e.target.value.slice(0, REPORT_REASON_MAX_NOTE_LENGTH))
              }
              rows={2}
              maxLength={REPORT_REASON_MAX_NOTE_LENGTH}
              disabled={submitting}
              placeholder="Optional details..."
              className="w-full rounded-xl bg-white dark:bg-zinc-950 border border-stone-300 dark:border-zinc-800 px-3 py-2 text-base md:text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 outline-none focus:border-zinc-500 dark:focus:border-zinc-600 resize-none"
            />
            <div className="flex justify-end font-mono text-[10px] text-zinc-500">
              {details.length}/{REPORT_REASON_MAX_NOTE_LENGTH}
            </div>
          </div>
        )}

        {error && (
          <p className="text-xs font-mono text-rose-700 dark:text-rose-400">{error}</p>
        )}

        {/* Footer actions */}
        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl font-mono text-xs text-zinc-600 hover:text-zinc-950 hover:bg-stone-200/60 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800/80 transition cursor-pointer disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!selectedId || submitting}
            onClick={handleSubmit}
            className="px-4 py-2 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 font-mono text-xs font-semibold transition cursor-pointer disabled:opacity-40"
          >
            {submitting ? 'Submitting...' : 'Submit report'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

export default function ReportModal({
  open,
  target,
  onClose,
  onSubmitted,
}: {
  open: boolean
  target: ReportTarget | null
  onClose: () => void
  onSubmitted: (target: ReportTarget) => void
}) {
  return (
    <AnimatePresence>
      {open && target && (
        <ReportModalContent
          key={`${target.thoughtId}:${target.replyId ?? ''}`}
          target={target}
          onClose={onClose}
          onSubmitted={onSubmitted}
        />
      )}
    </AnimatePresence>
  )
}
