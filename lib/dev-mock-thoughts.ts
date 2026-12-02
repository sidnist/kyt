import type { FrequencyId } from './frequencies'
import type { FontId, SurfaceId } from './surfaces'
import type { ActivityItem, PublicThought } from './types'
import { RARE_SKINS, formatSkinUnlockNotification } from './unlocks'

const SURFACES: SurfaceId[] = [
  'obsidian',
  'receipt',
  'sticky',
  'dusk',
  'terminal',
  'newsprint',
  'gilded',
  'ember',
  'blueprint',
  'static',
  'kraft',
  'monolith',
]

const FONTS: FontId[] = ['clean', 'mono', 'serif', 'loud']
const FREQS: FrequencyId[] = ['daily-prompt', '3am', 'hot-takes', 'unfiltered']

export function getDevMockThoughts(): PublicThought[] {
  if (
    process.env.NODE_ENV !== 'development' ||
    process.env.VERCEL ||
    process.env.VERCEL_ENV
  ) {
    return []
  }

  const now = Date.now()
  const isoMinsAgo = (mins: number) => new Date(now - mins * 60_000).toISOString()

  // Top 12 showcase cards across all 6 surfaces, 4 fonts, and 4 frequencies.
  // Note: Card #2 was created 1m BEFORE Card #1 and sits 1 echo behind (53 vs 54),
  // so clicking Heart on Card #2 ties at 54 and flips it from Amplified -> Surviving!
  const showcase: PublicThought[] = [
    {
      id: 'dev-mock-01',
      content:
        'Almost sent "never mind, forget I asked" and realized I was apologizing for caring. Glad it burns at midnight.',
      surface: 'gilded',
      font: 'clean',
      frequency: 'daily-prompt',
      echo_count: 54,
      reply_count: 6,
      created_at: isoMinsAgo(2),
      is_mine: false,
      has_echoed: false,
    },
    {
      id: 'dev-mock-02',
      content:
        'Click the heart on this kraft card once (53 -> 54) to watch it overtake #1 and swap Amplified <-> Surviving live.',
      surface: 'kraft',
      font: 'serif',
      frequency: '3am',
      echo_count: 53,
      reply_count: 4,
      created_at: isoMinsAgo(3),
      is_mine: false,
      has_echoed: false,
    },
    {
      id: 'dev-mock-03',
      content:
        'Ember rare skin preview — warm radial glow unlocked at 25+ lifetime echoes.',
      surface: 'ember',
      font: 'clean',
      frequency: 'hot-takes',
      echo_count: 26,
      reply_count: 2,
      created_at: isoMinsAgo(5),
      is_mine: false,
      has_echoed: false,
    },
    {
      id: 'dev-mock-04',
      content:
        'Blueprint rare skin preview — architectural grid unlocked by 10+ replies on a single thought.',
      surface: 'blueprint',
      font: 'mono',
      frequency: '3am',
      echo_count: 21,
      reply_count: 1,
      created_at: isoMinsAgo(7),
      is_mine: false,
      has_echoed: false,
    },
    {
      id: 'dev-mock-05',
      content:
        'Newsprint rare skin preview: Founding Cohort surface with subtle paper grain.',
      surface: 'newsprint',
      font: 'serif',
      frequency: 'daily-prompt',
      echo_count: 18,
      reply_count: 2,
      created_at: isoMinsAgo(9),
      is_mine: false,
      has_echoed: false,
    },
    {
      id: 'dev-mock-06',
      content:
        'Static rare skin preview — CRT scanlines unlocked by posting in the final hour before 00:00 UTC.',
      surface: 'static',
      font: 'mono',
      frequency: 'unfiltered',
      echo_count: 14,
      reply_count: 1,
      created_at: isoMinsAgo(11),
      is_mine: false,
      has_echoed: false,
    },
    {
      id: 'dev-mock-07',
      content: 'MONOLITH RARE SKIN — 3X CYCLE SURVIVOR OBSIDIAN SHEEN',
      surface: 'monolith',
      font: 'loud',
      frequency: 'hot-takes',
      echo_count: 2,
      reply_count: 15,
      created_at: isoMinsAgo(13),
      is_mine: false,
      has_echoed: false,
    },
    {
      id: 'dev-mock-08',
      content:
        'What is one habit you dropped quietly that improved your life overnight? Drop replies.',
      surface: 'newsprint',
      font: 'clean',
      frequency: 'daily-prompt',
      echo_count: 1,
      reply_count: 11,
      created_at: isoMinsAgo(15),
      is_mine: false,
      has_echoed: false,
    },
    {
      id: 'dev-mock-09',
      content:
        'Unpopular take: voice notes over 45 seconds should automatically convert into a podcast RSS feed.',
      surface: 'sticky',
      font: 'mono',
      frequency: 'hot-takes',
      echo_count: 2,
      reply_count: 9,
      created_at: isoMinsAgo(17),
      is_mine: false,
      has_echoed: false,
    },
    {
      id: 'dev-mock-10',
      content:
        'Still wide awake debating something from 2019 in the shower.',
      surface: 'dusk',
      font: 'serif',
      frequency: '3am',
      echo_count: 1,
      reply_count: 7,
      created_at: isoMinsAgo(19),
      is_mine: false,
      has_echoed: false,
    },
    {
      id: 'dev-mock-11',
      content:
        'Baseline untagged card (2 echoes — click heart once to hit 3 echoes and earn Resonating!).',
      surface: 'receipt',
      font: 'clean',
      frequency: 'daily-prompt',
      echo_count: 2,
      reply_count: 1,
      created_at: isoMinsAgo(21),
      is_mine: true,
      has_echoed: false,
    },
    {
      id: 'dev-mock-12',
      content: 'quiet fresh thought with zero traction yet.',
      surface: 'terminal',
      font: 'mono',
      frequency: 'unfiltered',
      echo_count: 0,
      reply_count: 0,
      created_at: isoMinsAgo(23),
      is_mine: false,
      has_echoed: false,
    },
  ]

  // Pad cycle to 110 total live thoughts so the 50-post Amplified gate (and ceil(110 * 0.01) = 2) is active
  const fillers: PublicThought[] = Array.from({ length: 98 }, (_, idx) => {
    const n = idx + 13
    return {
      id: `dev-mock-${String(n).padStart(3, '0')}`,
      content: `Background cycle thought #${n} — testing cycle-wide percentile math across 110 live posts.`,
      surface: SURFACES[idx % SURFACES.length],
      font: FONTS[idx % FONTS.length],
      frequency: FREQS[idx % FREQS.length],
      echo_count: idx % 3,
      reply_count: idx % 2,
      created_at: isoMinsAgo(25 + idx * 3),
      is_mine: false,
      has_echoed: false,
    }
  })

  return [...showcase, ...fillers]
}

export function getDevMockNotifications(): ActivityItem[] {
  if (
    process.env.NODE_ENV !== 'development' ||
    process.env.VERCEL ||
    process.env.VERCEL_ENV
  ) {
    return []
  }

  const now = Date.now()
  const isoMinsAgo = (mins: number) => new Date(now - mins * 60_000).toISOString()

  const skinMap = new Map(RARE_SKINS.map((s) => [s.id, s]))
  const makeSkinNotif = (
    skinId: (typeof RARE_SKINS)[number]['id'],
    idx: number,
    minsAgo: number,
    isRead: boolean
  ): ActivityItem => {
    const skin = skinMap.get(skinId)!
    const { title, body } = formatSkinUnlockNotification(skin)
    return {
      id: `dev-mock-notif-skin-${idx}`,
      type: 'milestone',
      thought_id: null,
      title,
      body,
      is_read: isRead,
      created_at: isoMinsAgo(minsAgo),
    }
  }

  return [
    makeSkinNotif('gilded', 1, 2, false),
    {
      id: 'dev-mock-notif-reply',
      type: 'reply',
      thought_id: 'dev-mock-11',
      title: '#01 replied to your thought',
      body: 'honestly needed to read this tonight, thank you for keying it before midnight.',
      is_read: false,
      created_at: isoMinsAgo(9),
    },
    {
      id: 'dev-mock-notif-echo',
      type: 'milestone',
      thought_id: 'dev-mock-01',
      title: 'Your thought reached 25 echoes',
      body: 'Almost sent "never mind, forget I asked" and realized I was apologizing for caring.',
      is_read: false,
      created_at: isoMinsAgo(28),
    },
    {
      id: 'dev-mock-notif-survivor',
      type: 'survivor',
      thought_id: null,
      title: 'Cycle #004 Survivor',
      body: 'Your thought survived the 00:00 UTC wipe with 54 echoes and is immortalized forever.',
      is_read: true,
      created_at: isoMinsAgo(95),
    },
    makeSkinNotif('newsprint', 2, 180, true),
    makeSkinNotif('ember', 3, 260, true),
    makeSkinNotif('blueprint', 4, 340, true),
    makeSkinNotif('static', 5, 480, true),
    makeSkinNotif('kraft', 6, 720, true),
    makeSkinNotif('monolith', 7, 1440, true),
  ]
}
