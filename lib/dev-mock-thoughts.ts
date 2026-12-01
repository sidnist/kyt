import type { FrequencyId } from './frequencies'
import type { FontId, SurfaceId } from './surfaces'
import type { PublicThought } from './types'

const SURFACES: SurfaceId[] = [
  'obsidian',
  'receipt',
  'sticky',
  'dusk',
  'terminal',
  'newsprint',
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
      surface: 'obsidian',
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
        'Click the heart on this sticky note once (53 -> 54) to watch it overtake #1 and swap Amplified <-> Surviving live.',
      surface: 'sticky',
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
        'Most "networking" is just mutual anxiety dressed up in calendar invites.',
      surface: 'receipt',
      font: 'mono',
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
        'Nobody warns you how quiet your phone gets once you stop being the one who texts first.',
      surface: 'dusk',
      font: 'clean',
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
        'Newsprint surface check: top 10% echoed post testing light-surface emerald badge contrast.',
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
        '> deployed on friday, closed laptop, walked into the woods. zero regrets.',
      surface: 'terminal',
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
      content: 'CEREAL IS SOUP AND I AM DONE PRETENDING OTHERWISE',
      surface: 'obsidian',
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
