'use client'

import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { trackEvent } from '@/lib/tracking'

export default function SignInModal({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const [loading, setLoading] = useState(false)
  const wasOpenRef = useRef(false)

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      wasOpenRef.current = true
      trackEvent({ kind: 'metric', event: 'sign_in_opened' })
    } else if (!open) {
      wasOpenRef.current = false
    }
  }, [open])

  if (!open) return null

  async function handleGoogleSignIn() {
    setLoading(true)
    const supabase = createClient()
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/45 dark:bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))] sm:p-4">
      <div className="w-full max-w-[390px] bg-[#FAF9F6] dark:bg-[#0E0E11] border border-stone-300/90 dark:border-zinc-800 rounded-2xl p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs tracking-widest text-zinc-600 dark:text-zinc-400 uppercase">
            Enter the board
          </span>
          <button
            onClick={onClose}
            className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 p-1 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1.5">
          <h2 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
            Anonymous publicly. Saved privately.
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Your name is never shown on any post or reply. Sign in to post, echo,
            and keep your own Private Vault after the 24h wipe.
          </p>
        </div>

        <button
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="w-full py-3 px-4 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 font-medium text-sm transition disabled:opacity-60 cursor-pointer"
        >
          {loading ? 'Redirecting to Google...' : 'Continue with Google'}
        </button>
      </div>
    </div>
  )
}