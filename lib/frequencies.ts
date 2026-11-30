export type FrequencyId = 'daily-prompt' | '3am' | 'hot-takes' | 'unfiltered'
export type FeedFilter = 'all' | FrequencyId

export const MAX_THOUGHTS_PER_CYCLE = 10
export const MAX_THOUGHTS_PER_HOUR = 4
export const POST_COOLDOWN_SECONDS = 60
export const LOW_ALLOWANCE_THRESHOLD = 3

export const FREQUENCIES: {
  id: FrequencyId
  label: string
  placeholder: string
}[] = [
  {
    id: 'daily-prompt',
    label: '#daily-prompt',
    placeholder: "Answer today's prompt before the board wipes...",
  },
  {
    id: '3am',
    label: '#3am',
    placeholder: 'Drop a late-night thought you would never put on main...',
  },
  {
    id: 'hot-takes',
    label: '#hot-takes',
    placeholder: 'State an unpopular opinion anonymously...',
  },
  {
    id: 'unfiltered',
    label: '#unfiltered',
    placeholder: 'Key whatever is on your mind right now...',
  },
]

export const FEED_FILTERS: { id: FeedFilter; label: string }[] = [
  { id: 'all', label: 'all' },
  ...FREQUENCIES.map((f) => ({ id: f.id, label: f.label })),
]

export const FREQUENCY_MAP: Record<FrequencyId, { id: FrequencyId; label: string; placeholder: string }> =
  Object.fromEntries(FREQUENCIES.map((f) => [f.id, f])) as Record<
    FrequencyId,
    { id: FrequencyId; label: string; placeholder: string }
  >