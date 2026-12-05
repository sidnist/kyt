'use client'

import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Award,
  Ban,
  Check,
  ChevronDown,
  Download,
  Lock,
  LogOut,
  Moon,
  Settings,
  Smartphone,
  Sun,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { FONTS, type FontId, type SurfaceId } from '@/lib/surfaces'
import { useTheme } from '@/lib/theme'
import type { InstallPlatformMode } from '@/lib/useInstallPrompt'
import {
  RARE_SKINS,
  getAvailableSurfaces,
  type UnlockStatus,
} from '@/lib/unlocks'
import type { UserSettings } from '@/lib/types'

type BlockedEntry = {
  id: string
  label: string
  created_at: string
}

export default function SettingsDrawer({
  open,
  userEmail,
  settings,
  unlockStatus,
  canShowInstall = false,
  installPlatformMode = 'none',
  onInstallAction,
  onClose,
  onSettingsChange,
  onSignOut,
  onUnblocked,
  onAccountDeleted,
}: {
  open: boolean
  userEmail: string | null
  settings: UserSettings
  unlockStatus: UnlockStatus
  canShowInstall?: boolean
  installPlatformMode?: InstallPlatformMode
  onInstallAction?: () => void
  onClose: () => void
  onSettingsChange: (next: UserSettings) => void
  onSignOut: () => void
  onUnblocked: () => void
  onAccountDeleted: () => void
}) {
  const surfaces = useMemo(
    () => getAvailableSurfaces(unlockStatus.unlockedSurfaces),
    [unlockStatus.unlockedSurfaces]
  )
  const unlockedSet = useMemo(
    () => new Set<SurfaceId>(unlockStatus.unlockedSurfaces),
    [unlockStatus.unlockedSurfaces]
  )

  const { theme, setTheme } = useTheme()
  const [showRareSkins, setShowRareSkins] = useState(false)
  const [blocks, setBlocks] = useState<BlockedEntry[]>([])
  const [loadingBlocks, setLoadingBlocks] = useState(false)
  const [savingPreset, setSavingPreset] = useState(false)
  const [showDeleteBox, setShowDeleteBox] = useState(false)
  const [deleteInput, setDeleteInput] = useState('')
  const [deletingAccount, setDeletingAccount] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) {
      setShowRareSkins(false)
      setShowDeleteBox(false)
      setDeleteInput('')
      setError(null)
      return
    }

    setLoadingBlocks(true)
    fetch('/api/settings')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.blocks)) setBlocks(data.blocks)
      })
      .catch(() => {})
      .finally(() => setLoadingBlocks(false))
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  async function updateSettings(patch: Partial<UserSettings>) {
    const next: UserSettings = { ...settings, ...patch }
    onSettingsChange(next)
    setSavingPreset(true)
    setError(null)

    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      })
      if (!res.ok) {
        setError('Could not save preferences.')
      }
    } catch {
      setError('Network error saving preferences.')
    } finally {
      setSavingPreset(false)
    }
  }

  async function handleUnblock(blockId: string) {
    const res = await fetch('/api/settings', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ blockId }),
    })
    if (res.ok) {
      setBlocks((prev) => prev.filter((b) => b.id !== blockId))
      onUnblocked()
    }
  }

  async function handleClearAllBlocks() {
    const res = await fetch('/api/settings', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clearAll: true }),
    })
    if (res.ok) {
      setBlocks([])
      onUnblocked()
    }
  }

  async function handleDeleteAccount() {
    if (deleteInput.trim() !== 'DELETE' || deletingAccount) return
    setDeletingAccount(true)
    setError(null)

    try {
      const res = await fetch('/api/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: 'DELETE' }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Could not delete account.')
        setDeletingAccount(false)
        return
      }
      onAccountDeleted()
    } catch {
      setError('Network error.')
      setDeletingAccount(false)
    }
  }

  const unlockedCount = unlockStatus.unlockedSurfaces.length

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
            className="w-full max-w-[430px] md:max-w-lg max-h-[85dvh] bg-[#FAF9F6] dark:bg-[#0E0E11] border-t md:border border-stone-300/90 dark:border-zinc-800 rounded-t-3xl md:rounded-3xl flex flex-col shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-stone-200/90 dark:border-zinc-900 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Settings className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                <span className="font-mono text-xs uppercase tracking-widest text-zinc-800 dark:text-zinc-300">
                  Settings
                </span>
                {savingPreset && (
                  <span className="font-mono text-[10px] text-zinc-500">saving...</span>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 p-1 cursor-pointer"
                aria-label="Close settings"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              {/* Private Identity Strip */}
              <section className="rounded-2xl bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800/80 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    Private Account (never shown publicly)
                  </span>
                </div>
                <p className="font-mono text-xs text-zinc-900 dark:text-zinc-200 truncate">
                  {userEmail ?? 'Signed in with Google'}
                </p>
                {(unlockStatus.isFoundingCohort || unlockStatus.survivorWins > 0) && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {unlockStatus.isFoundingCohort && (
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] px-2 py-0.5 rounded-full bg-stone-100 text-zinc-800 border border-stone-300 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700">
                        <Award className="w-3 h-3" />
                        Founding Cohort
                      </span>
                    )}
                    {unlockStatus.survivorWins > 0 && (
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-900 border border-amber-600/35 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30">
                        <Trophy className="w-3 h-3" />
                        Cycle Survivor x{unlockStatus.survivorWins}
                      </span>
                    )}
                  </div>
                )}
              </section>

              {/* Appearance */}
              <section className="space-y-2.5">
                <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                  Appearance
                </p>
                <div className="grid grid-cols-2 p-1 rounded-xl bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800/80 font-mono text-xs">
                  <button
                    type="button"
                    onClick={() => setTheme('dark')}
                    className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      theme === 'dark'
                        ? 'bg-zinc-900 text-white dark:bg-zinc-800 dark:text-white font-medium'
                        : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    Dark
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme('light')}
                    className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      theme === 'light'
                        ? 'bg-zinc-900 text-white dark:bg-zinc-800 dark:text-white font-medium'
                        : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    Light
                  </button>
                </div>
              </section>

              {/* Default Card Preset */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                    Default Card Style
                  </p>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {surfaces.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => updateSettings({ default_surface: s.id as SurfaceId })}
                      className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono border transition cursor-pointer ${
                        settings.default_surface === s.id
                          ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-black dark:border-white font-medium'
                          : 'bg-white text-zinc-600 border-stone-200 hover:border-stone-300 hover:text-zinc-900 dark:bg-zinc-900/80 dark:text-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-700'
                      }`}
                    >
                      <span className={`w-2.5 h-2.5 rounded-full border ${s.dot}`} />
                      {s.label}
                    </button>
                  ))}
                </div>

                {/* Tucked-away Rare Skins Disclosure */}
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setShowRareSkins((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200 transition cursor-pointer"
                  >
                    <Lock className="w-3 h-3 text-zinc-500" />
                    <span>
                      Rare skins · {unlockedCount}/{RARE_SKINS.length} unlocked
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-zinc-500 transition-transform duration-150 ${
                        showRareSkins ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {showRareSkins && (
                    <div className="rounded-2xl bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800/80 p-2 space-y-1.5">
                      {RARE_SKINS.map((skin) => {
                        const unlocked = unlockedSet.has(skin.id)
                        const isSelected = settings.default_surface === skin.id

                        if (unlocked) {
                          return (
                            <button
                              key={skin.id}
                              type="button"
                              onClick={() =>
                                updateSettings({ default_surface: skin.id })
                              }
                              className={`w-full text-left flex items-start justify-between gap-3 rounded-xl px-2.5 py-2 border transition cursor-pointer ${
                                isSelected
                                  ? 'bg-stone-200/70 border-stone-400 dark:bg-zinc-900 dark:border-zinc-700'
                                  : 'bg-[#FAF9F6] border-stone-200 hover:border-stone-300 dark:bg-[#111114] dark:border-zinc-800/70 dark:hover:border-zinc-700'
                              }`}
                            >
                              <div className="flex items-start gap-2.5 min-w-0">
                                <span
                                  className={`mt-0.5 w-7 h-7 rounded-lg border shrink-0 ${skin.swatch}`}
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
                                {isSelected ? 'Default' : 'Unlocked'}
                              </span>
                            </button>
                          )
                        }

                        return (
                          <div
                            key={skin.id}
                            className="flex items-start justify-between gap-3 rounded-xl px-2.5 py-2 bg-[#F4F2EC] border border-stone-200/90 dark:bg-[#0B0B0E] dark:border-zinc-900 opacity-85 dark:opacity-80"
                          >
                            <div className="flex items-start gap-2.5 min-w-0">
                              <span
                                className={`mt-0.5 w-7 h-7 rounded-lg border shrink-0 ${skin.swatch}`}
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
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {FONTS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => updateSettings({ default_font: f.id as FontId })}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-mono border transition cursor-pointer ${
                        settings.default_font === f.id
                          ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-800 dark:text-white dark:border-zinc-600'
                          : 'bg-white text-zinc-600 border-stone-200 hover:text-zinc-900 dark:bg-zinc-950 dark:text-zinc-500 dark:border-zinc-800/80 dark:hover:text-zinc-300'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Typing Sound Toggle */}
              <section className="flex items-center justify-between rounded-2xl bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800/80 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  {settings.sound_on ? (
                    <Volume2 className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-zinc-500" />
                  )}
                  <div>
                    <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                      Keystroke sound
                    </p>
                    <p className="font-mono text-[10px] text-zinc-500">
                      Soft clicks while typing
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => updateSettings({ sound_on: !settings.sound_on })}
                  className={`px-3 py-1 rounded-full font-mono text-[11px] border transition cursor-pointer ${
                    settings.sound_on
                      ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-black dark:border-zinc-100 font-medium'
                      : 'bg-stone-100 text-zinc-600 border-stone-200 dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-800'
                  }`}
                >
                  {settings.sound_on ? 'on' : 'off'}
                </button>
              </section>

              {/* Mobile PWA Install Row */}
              {canShowInstall && onInstallAction && (
                <section className="md:hidden flex items-center justify-between gap-3 rounded-2xl bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800/80 px-4 py-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Smartphone className="w-4 h-4 text-zinc-700 dark:text-zinc-300 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                        {installPlatformMode === 'android-native'
                          ? 'Install kyt app'
                          : 'Add to Home Screen'}
                      </p>
                      <p className="font-mono text-[10px] text-zinc-500 truncate">
                        {installPlatformMode === 'android-native'
                          ? 'One-tap full-screen shortcut'
                          : 'Quick guide for Apple devices'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onInstallAction}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 font-mono text-[11px] font-semibold transition cursor-pointer"
                  >
                    {installPlatformMode === 'android-native' ? 'install' : 'how to add'}
                  </button>
                </section>
              )}

              {/* Vault Export */}
              <section className="flex items-center justify-between rounded-2xl bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800/80 px-4 py-3">
                <div>
                  <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                    Export Private Vault
                  </p>
                  <p className="font-mono text-[10px] text-zinc-500">
                    Download a backup copy of your thoughts
                  </p>
                </div>
                <a
                  href="/api/account"
                  download
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-100 border border-stone-300 font-mono text-[11px] text-zinc-800 hover:bg-stone-200 dark:bg-zinc-900 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  export
                </a>
              </section>

              {/* Blocked Authors */}
              <section className="rounded-2xl bg-white dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800/80 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                    <Ban className="w-3.5 h-3.5" />
                    Blocked Authors ({blocks.length})
                  </span>
                  {blocks.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearAllBlocks}
                      className="font-mono text-[11px] text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white underline cursor-pointer"
                    >
                      unblock all
                    </button>
                  )}
                </div>

                {loadingBlocks ? (
                  <p className="font-mono text-[11px] text-zinc-500">loading...</p>
                ) : blocks.length === 0 ? (
                  <p className="font-mono text-[11px] text-zinc-500">
                    You have not blocked anyone.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {blocks.map((b) => (
                      <div
                        key={b.id}
                        className="flex items-center justify-between text-xs font-mono bg-[#F4F2EC] border border-stone-200 dark:bg-[#111114] dark:border-zinc-800/80 rounded-xl px-3 py-2"
                      >
                        <span className="text-zinc-800 dark:text-zinc-300">{b.label}</span>
                        <button
                          type="button"
                          onClick={() => handleUnblock(b.id)}
                          className="text-[11px] text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white cursor-pointer"
                        >
                          unblock
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Sign Out & Account Deletion */}
              <section className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={onSignOut}
                  className="w-full py-2.5 rounded-xl bg-white border border-stone-300 text-zinc-800 hover:bg-stone-100 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-800 font-mono text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </button>

                {!showDeleteBox ? (
                  <button
                    type="button"
                    onClick={() => setShowDeleteBox(true)}
                    className="w-full py-2.5 rounded-xl bg-transparent border border-rose-300 text-rose-700 hover:bg-rose-50 dark:border-rose-950 dark:text-rose-400 dark:hover:bg-rose-950/30 font-mono text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete account permanently
                  </button>
                ) : (
                  <div className="rounded-2xl bg-rose-50 border border-rose-200 dark:bg-rose-950/25 dark:border-rose-900/60 p-3.5 space-y-2.5">
                    <p className="text-xs text-rose-900 dark:text-rose-200 leading-relaxed">
                      This permanently deletes your account, live posts, replies, and Private Vault.
                      Type <span className="font-mono font-bold">DELETE</span> to confirm.
                    </p>
                    <input
                      value={deleteInput}
                      onChange={(e) => setDeleteInput(e.target.value)}
                      placeholder="Type DELETE"
                      className="w-full rounded-xl bg-white border border-rose-300 text-zinc-900 placeholder:text-zinc-400 dark:bg-zinc-950 dark:border-rose-900/60 dark:text-zinc-100 dark:placeholder:text-zinc-600 px-3 py-2 font-mono text-base md:text-xs outline-none"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowDeleteBox(false)
                          setDeleteInput('')
                        }}
                        className="flex-1 py-2 rounded-xl bg-white border border-stone-300 text-zinc-700 hover:bg-stone-100 dark:bg-zinc-900 dark:border-transparent dark:text-zinc-300 font-mono text-xs cursor-pointer"
                      >
                        cancel
                      </button>
                      <button
                        type="button"
                        disabled={deleteInput.trim() !== 'DELETE' || deletingAccount}
                        onClick={handleDeleteAccount}
                        className="flex-1 py-2 rounded-xl bg-rose-600 text-white font-mono text-xs font-semibold disabled:opacity-40 cursor-pointer"
                      >
                        {deletingAccount ? 'deleting...' : 'confirm delete'}
                      </button>
                    </div>
                  </div>
                )}
              </section>

              {error && (
                <p className="text-xs font-mono text-rose-700 bg-rose-50 border border-rose-200 dark:text-rose-400 dark:bg-rose-950/40 dark:border-rose-900/60 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
