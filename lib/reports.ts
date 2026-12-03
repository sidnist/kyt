export type ReportReasonId =
  | 'harassment'
  | 'hate_or_threats'
  | 'doxxing'
  | 'spam'
  | 'self_harm'
  | 'other'

export type ReportReasonOption = {
  id: ReportReasonId
  label: string
  description: string
  urgent: boolean
}

export const REPORT_REASON_MAX_NOTE_LENGTH = 160

export const REPORT_REASONS: readonly ReportReasonOption[] = [
  {
    id: 'harassment',
    label: 'Harassment or bullying',
    description: 'Targeting, insulting, or piling on someone',
    urgent: false,
  },
  {
    id: 'hate_or_threats',
    label: 'Hate speech or threats',
    description: 'Slurs, violence, or promoting harm',
    urgent: true,
  },
  {
    id: 'doxxing',
    label: 'Personal info or doxxing',
    description: 'Names, numbers, addresses, or exposing identities',
    urgent: true,
  },
  {
    id: 'spam',
    label: 'Spam or self-promotion',
    description: 'Ads, links, bots, or repeated junk',
    urgent: false,
  },
  {
    id: 'self_harm',
    label: 'Self-harm or crisis',
    description: 'Suicide or self-injury content',
    urgent: true,
  },
  {
    id: 'other',
    label: 'Something else',
    description: 'Add a short note explaining the issue',
    urgent: false,
  },
] as const

const REPORT_REASON_MAP: Record<ReportReasonId, ReportReasonOption> =
  Object.fromEntries(
    REPORT_REASONS.map((option) => [option.id, option])
  ) as Record<ReportReasonId, ReportReasonOption>

const URGENT_REASON_LABELS = new Set(
  REPORT_REASONS.filter((option) => option.urgent).map((option) =>
    option.label.toLowerCase()
  )
)

export function isReportReasonId(value: unknown): value is ReportReasonId {
  return typeof value === 'string' && value in REPORT_REASON_MAP
}

export function sanitizeReportDetails(details?: string | null): string {
  if (!details) return ''
  return details
    .replace(/[\u0000-\u001F\u007F]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, REPORT_REASON_MAX_NOTE_LENGTH)
}

export function formatReportReason(reasonId: ReportReasonId, details?: string): string {
  if (reasonId === 'other') {
    const cleanDetails = sanitizeReportDetails(details)
    return cleanDetails ? `Other: ${cleanDetails}` : REPORT_REASON_MAP.other.label
  }
  return REPORT_REASON_MAP[reasonId].label
}

export function isUrgentReportReason(reason?: string | null): boolean {
  if (!reason) return false
  return URGENT_REASON_LABELS.has(reason.trim().toLowerCase())
}
