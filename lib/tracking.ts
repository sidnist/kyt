export const SHARE_CHANNELS = ['copy_link', 'native_share', 'download_png'] as const
export type ShareChannel = (typeof SHARE_CHANNELS)[number]

export const LINK_REFS = ['copy', 'share', 'story', 'direct', 'other'] as const
export type LinkRef = (typeof LINK_REFS)[number]

export const LINK_EVENT_TYPES = ['view', 'enter_board', 'sign_in'] as const
export type LinkEventType = (typeof LINK_EVENT_TYPES)[number]

export const DAILY_METRIC_EVENTS = [
  'info_modal_shown',
  'sign_in_opened',
  'first_post_created',
  'daily_prompt_clicked',
  'reload_pill_clicked',
  'reload_pill_dismissed',
] as const
export type DailyMetricEvent = (typeof DAILY_METRIC_EVENTS)[number]

export const LINK_ATTRIBUTION_STORAGE_KEY = 'kyt_link_attribution'
export const LINK_ATTRIBUTION_TTL_MS = 30 * 60 * 1000

const SHARE_CHANNEL_SET = new Set<string>(SHARE_CHANNELS)
const LINK_REF_SET = new Set<string>(LINK_REFS)
const CLIENT_LINK_EVENT_SET = new Set<string>(['enter_board', 'sign_in'])
const DAILY_METRIC_EVENT_SET = new Set<string>(DAILY_METRIC_EVENTS)

const PREVIEW_BOT_RE =
  /bot|crawler|spider|whatsapp|telegrambot|slackbot|twitterbot|discordbot|facebookexternalhit|linkedinbot|applebot|preview/i

export type StoredLinkAttribution = {
  thoughtId: string | null
  ref: LinkRef
  referrerDomain: string
  ts: number
}

export type TrackPayload =
  | {
      kind: 'share'
      thoughtId?: string | null
      channel: ShareChannel
    }
  | {
      kind: 'link_click'
      thoughtId?: string | null
      ref?: LinkRef | string | null
      referrerDomain?: string | null
      eventType: 'enter_board' | 'sign_in'
    }
  | {
      kind: 'metric'
      event: DailyMetricEvent
    }

export function isShareChannel(value: unknown): value is ShareChannel {
  return typeof value === 'string' && SHARE_CHANNEL_SET.has(value)
}

export function isClientLinkEventType(
  value: unknown
): value is 'enter_board' | 'sign_in' {
  return typeof value === 'string' && CLIENT_LINK_EVENT_SET.has(value)
}

export function isDailyMetricEvent(value: unknown): value is DailyMetricEvent {
  return typeof value === 'string' && DAILY_METRIC_EVENT_SET.has(value)
}

export function normalizeRef(raw?: string | null): LinkRef {
  if (!raw) return 'direct'
  const cleaned = raw.trim().toLowerCase()
  if (!cleaned) return 'direct'
  if (LINK_REF_SET.has(cleaned)) {
    return cleaned as LinkRef
  }
  return 'other'
}

function normalizeHost(host?: string | null): string {
  if (!host) return ''
  return host
    .trim()
    .toLowerCase()
    .split(':')[0]
    .replace(/^www\./, '')
}

export function extractReferrerDomain(
  refererHeader?: string | null,
  ownHost?: string | null
): string {
  if (!refererHeader) return 'direct'
  const trimmed = refererHeader.trim()
  if (!trimmed || trimmed.toLowerCase() === 'direct') return 'direct'

  let hostname = ''
  try {
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    hostname = new URL(candidate).hostname.toLowerCase().replace(/^www\./, '')
  } catch {
    return 'direct'
  }

  if (!hostname || !/^[a-z0-9.-]+$/.test(hostname)) {
    return 'direct'
  }

  const normalizedOwn = normalizeHost(ownHost)
  if (
    (normalizedOwn && hostname === normalizedOwn) ||
    hostname === 'kyt.today' ||
    hostname.endsWith('.kyt.today') ||
    hostname === 'localhost' ||
    hostname === '127.0.0.1'
  ) {
    return 'direct'
  }

  return hostname.slice(0, 80)
}

export function isPreviewBot(userAgent?: string | null): boolean {
  if (!userAgent) return false
  return PREVIEW_BOT_RE.test(userAgent)
}

export function trackEvent(payload: TrackPayload): void {
  if (typeof window === 'undefined') return
  try {
    void fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {})
  } catch {
    // Never block or throw in UI flows
  }
}
