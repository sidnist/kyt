'use client'

import { useEffect, useRef, useState } from 'react'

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

export default function CycleCountdown({
  endsAt,
  onWipe,
  className = 'px-2.5 py-1',
}: {
  endsAt?: string
  onWipe?: () => void
  className?: string
}) {
  const [remainingMs, setRemainingMs] = useState<number | null>(null)
  const wipedRef = useRef(false)
  const onWipeRef = useRef(onWipe)

  useEffect(() => {
    onWipeRef.current = onWipe
  }, [onWipe])

  useEffect(() => {
    wipedRef.current = false

    const tick = () => {
      const ms = getRemainingMs(endsAt)
      setRemainingMs(ms)
      if (ms === 0 && !wipedRef.current) {
        wipedRef.current = true
        onWipeRef.current?.()
      }
    }

    const initTimer = setTimeout(tick, 0)
    const interval = setInterval(tick, 1000)
    return () => {
      clearTimeout(initTimer)
      clearInterval(interval)
    }
  }, [endsAt])

  const isFinalHour =
    remainingMs !== null && remainingMs > 0 && remainingMs <= 3_600_000

  return (
    <span
      className={`text-[11px] font-mono rounded-full border ${className} ${
        isFinalHour
          ? 'bg-amber-500/15 border-amber-600/35 text-amber-900 dark:bg-amber-500/15 dark:border-amber-500/40 dark:text-amber-300'
          : 'bg-white border-stone-200 text-zinc-600 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400'
      }`}
    >
      {isFinalHour ? 'FINAL HR ' : 'WIPE '}
      {formatCountdown(remainingMs)}
    </span>
  )
}
