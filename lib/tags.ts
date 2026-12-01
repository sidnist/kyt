import type { SurfaceId } from './surfaces'
import type { PublicThought } from './types'

export type ThoughtTagId = 'surviving' | 'amplified' | 'resonating' | 'sparking'

export const TAG_CONFIG = {
  surviving: {
    minBoardThoughts: 1,
    minEchoes: 3,
    maxWinners: 1,
  },
  amplified: {
    minBoardThoughts: 50,
    minEchoes: 10,
    topFraction: 0.01,
  },
  resonating: {
    minBoardThoughts: 10,
    minEchoes: 3,
    topFraction: 0.1,
  },
  sparking: {
    minBoardThoughts: 10,
    minReplies: 3,
    topFraction: 0.1,
  },
} as const

export const THOUGHT_TAG_META: Record<
  ThoughtTagId,
  {
    id: ThoughtTagId
    label: string
    title: string
  }
> = {
  surviving: {
    id: 'surviving',
    label: 'Surviving',
    title: 'Current Cycle Survivor',
  },
  amplified: {
    id: 'amplified',
    label: 'Amplified',
    title: 'Top 1% echoed in this cycle',
  },
  resonating: {
    id: 'resonating',
    label: 'Resonating',
    title: 'Top 10% echoed in this cycle',
  },
  sparking: {
    id: 'sparking',
    label: 'Sparking',
    title: 'Top 10% most discussed in this cycle',
  },
}

const SURFACE_TONE: Record<SurfaceId, 'dark' | 'light'> = {
  obsidian: 'dark',
  dusk: 'dark',
  terminal: 'dark',
  gilded: 'dark',
  ember: 'dark',
  blueprint: 'dark',
  static: 'dark',
  monolith: 'dark',
  receipt: 'light',
  sticky: 'light',
  newsprint: 'light',
  kraft: 'light',
}

const TAG_BADGE_STYLES: Record<ThoughtTagId, { dark: string; light: string }> = {
  surviving: {
    dark: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    light: 'bg-amber-500/20 text-amber-950 border-amber-700/40',
  },
  amplified: {
    dark: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
    light: 'bg-orange-500/15 text-orange-800 border-orange-600/35',
  },
  resonating: {
    dark: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    light: 'bg-emerald-500/15 text-emerald-900 border-emerald-600/35',
  },
  sparking: {
    dark: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
    light: 'bg-sky-500/15 text-sky-900 border-sky-600/35',
  },
}

export function getThoughtTagBadgeClass(
  tag: ThoughtTagId,
  surface: SurfaceId
): string {
  const tone = SURFACE_TONE[surface] ?? 'dark'
  return TAG_BADGE_STYLES[tag][tone]
}

function compareCreatedAtAsc(a: PublicThought, b: PublicThought): number {
  const diff = new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  if (diff !== 0) return diff
  return a.id.localeCompare(b.id)
}

function compareByEchoPriority(a: PublicThought, b: PublicThought): number {
  if (b.echo_count !== a.echo_count) return b.echo_count - a.echo_count
  if (b.reply_count !== a.reply_count) return b.reply_count - a.reply_count
  return compareCreatedAtAsc(a, b)
}

function compareByReplyPriority(a: PublicThought, b: PublicThought): number {
  if (b.reply_count !== a.reply_count) return b.reply_count - a.reply_count
  if (b.echo_count !== a.echo_count) return b.echo_count - a.echo_count
  return compareCreatedAtAsc(a, b)
}

export function computeThoughtTags(
  thoughts: PublicThought[]
): Map<string, ThoughtTagId> {
  const tags = new Map<string, ThoughtTagId>()
  const total = thoughts.length
  if (total === 0) return tags

  const byEcho = [...thoughts].sort(compareByEchoPriority)

  // 1. Surviving — single #1 echoed thought in the cycle (floor: echo_count >= 3)
  if (total >= TAG_CONFIG.surviving.minBoardThoughts) {
    const leader = byEcho[0]
    if (leader && leader.echo_count >= TAG_CONFIG.surviving.minEchoes) {
      tags.set(leader.id, 'surviving')
    }
  }

  // 2. Amplified — top 1% by echo_count when >= 50 live thoughts (floor: echo_count >= 10)
  if (total >= TAG_CONFIG.amplified.minBoardThoughts) {
    const cutoff = Math.max(1, Math.ceil(total * TAG_CONFIG.amplified.topFraction))
    let assigned = 0
    for (let i = 0; i < byEcho.length && assigned < cutoff; i++) {
      const t = byEcho[i]
      if (t.echo_count < TAG_CONFIG.amplified.minEchoes) break
      if (tags.has(t.id)) continue
      tags.set(t.id, 'amplified')
      assigned++
    }
  }

  // 3. Resonating — top 10% by echo_count when >= 10 live thoughts (floor: echo_count >= 3)
  if (total >= TAG_CONFIG.resonating.minBoardThoughts) {
    const cutoff = Math.max(1, Math.ceil(total * TAG_CONFIG.resonating.topFraction))
    for (let i = 0; i < cutoff && i < byEcho.length; i++) {
      const t = byEcho[i]
      if (t.echo_count < TAG_CONFIG.resonating.minEchoes) break
      if (!tags.has(t.id)) {
        tags.set(t.id, 'resonating')
      }
    }
  }

  // 4. Sparking — top 10% by reply_count when >= 10 live thoughts (floor: reply_count >= 3)
  if (total >= TAG_CONFIG.sparking.minBoardThoughts) {
    const byReply = [...thoughts].sort(compareByReplyPriority)
    const cutoff = Math.max(1, Math.ceil(total * TAG_CONFIG.sparking.topFraction))
    for (let i = 0; i < cutoff && i < byReply.length; i++) {
      const t = byReply[i]
      if (t.reply_count < TAG_CONFIG.sparking.minReplies) break
      if (!tags.has(t.id)) {
        tags.set(t.id, 'sparking')
      }
    }
  }

  return tags
}
