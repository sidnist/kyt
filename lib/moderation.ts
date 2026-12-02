import { createAdminClient } from '@/lib/supabase/admin'
import { stripInlineFormat } from '@/lib/inlineFormat'

export type ModerationDecision = 'allow' | 'quarantine' | 'block'

export type ModerationResult = {
  decision: ModerationDecision
  triggeredCategory: string | null
  maxScore: number
  scores: Record<string, number>
  reason?: string
}

// Tune these anytime based on real entries in public.moderation_logs.
// Scores run from 0.00 to 1.00.
export const MODERATION_THRESHOLDS: Record<
  string,
  { quarantine: number; block: number }
> = {
  // Zero-tolerance categories
  'sexual/minors': { quarantine: 0.05, block: 0.15 },
  'self-harm/instructions': { quarantine: 0.25, block: 0.45 },
  'self-harm/intent': { quarantine: 0.35, block: 0.60 },
  'hate/threatening': { quarantine: 0.30, block: 0.55 },
  'violence/graphic': { quarantine: 0.40, block: 0.65 },
  'illicit/violent': { quarantine: 0.40, block: 0.65 },

  // Relaxed categories to allow normal slang, venting, and hyperbole
  'harassment/threatening': { quarantine: 0.50, block: 0.75 },
  hate: { quarantine: 0.55, block: 0.80 },
  'self-harm': { quarantine: 0.70, block: 0.88 },
  harassment: { quarantine: 0.72, block: 0.90 },
  illicit: { quarantine: 0.75, block: 0.90 },
  violence: { quarantine: 0.78, block: 0.92 },
  sexual: { quarantine: 0.78, block: 0.92 },
}

// Strip zero-width, BiDi override, and non-printable control characters
const INVISIBLE_AND_CONTROL_RE =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g

export function sanitizeUserText(raw: string): string {
  return raw.normalize('NFKC').replace(INVISIBLE_AND_CONTROL_RE, '').trim()
}

const PROTOCOL_URL_RE = /\b(?:https?|ftp|mailto|javascript):\/\/|\b(?:mailto|javascript):/i
const WWW_URL_RE = /\bwww\.[a-z0-9-]+(?:\.[a-z0-9-]+)+/i
const BARE_DOMAIN_RE =
  /(?<![@\w/])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:com|net|org|io|co|app|dev|ai|gg|me|tv|xyz|info|biz|site|online|store|shop|link|today|ly|gl|to|cc|live|club|news|pro|tech|cloud|page|gov|edu|uk|ca|au|de|fr|jp|in|br|sg|nl|ru|cn)(?=$|[\s/\\?#.,!?;:)\]"'])/i

const EMAIL_RE = /\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b/i
const SSN_RE = /\b\d{3}-\d{2}-\d{4}\b/
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const PHONE_CANDIDATE_RE = /(?:\+?\d[\d\s().-]{7,}\d)/g
const CARD_CANDIDATE_RE = /(?:\d[\d\s-]{11,22}\d)/g

function passesLuhn(digits: string): boolean {
  let sum = 0
  let doubleNext = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = digits.charCodeAt(i) - 48
    if (digit < 0 || digit > 9) return false
    if (doubleNext) {
      digit *= 2
      if (digit > 9) digit -= 9
    }
    sum += digit
    doubleNext = !doubleNext
  }
  return sum % 10 === 0
}

function containsPhoneNumber(text: string): boolean {
  const matches = text.match(PHONE_CANDIDATE_RE)
  if (!matches) return false

  for (const raw of matches) {
    const trimmed = raw.trim()
    if (ISO_DATE_RE.test(trimmed)) continue

    const digits = trimmed.replace(/\D/g, '')
    // Require 10-15 digits, or 8+ digits when prefixed with an international '+'
    if ((trimmed.startsWith('+') && digits.length >= 8 && digits.length <= 15) ||
        (digits.length >= 10 && digits.length <= 15)) {
      return true
    }
  }
  return false
}

function containsPaymentCard(text: string): boolean {
  const matches = text.match(CARD_CANDIDATE_RE)
  if (!matches) return false

  for (const raw of matches) {
    const digits = raw.replace(/\D/g, '')
    if (digits.length >= 13 && digits.length <= 19 && passesLuhn(digits)) {
      return true
    }
  }
  return false
}

function checkUrlsAndPiiSingle(text: string): ModerationResult | null {
  if (EMAIL_RE.test(text) || SSN_RE.test(text) || containsPaymentCard(text) || containsPhoneNumber(text)) {
    return {
      decision: 'block',
      triggeredCategory: 'policy/pii',
      maxScore: 1,
      scores: {},
      reason: 'Personal info (emails, phone numbers, or IDs) is not allowed on kyt.',
    }
  }

  if (PROTOCOL_URL_RE.test(text) || WWW_URL_RE.test(text) || BARE_DOMAIN_RE.test(text)) {
    return {
      decision: 'block',
      triggeredCategory: 'policy/url',
      maxScore: 1,
      scores: {},
      reason: 'Links and URLs are not allowed — keep it pure text.',
    }
  }

  return null
}

export function checkUrlsAndPii(text: string): ModerationResult | null {
  const directMatch = checkUrlsAndPiiSingle(text)
  if (directMatch) return directMatch

  const stripped = stripInlineFormat(text)
  if (stripped !== text) {
    return checkUrlsAndPiiSingle(stripped)
  }

  return null
}

export async function moderateText(text: string): Promise<ModerationResult> {
  const cleanText = sanitizeUserText(text)
  const policyBlock = checkUrlsAndPii(cleanText)
  if (policyBlock) {
    return policyBlock
  }

  const apiKey = process.env.OPENAI_API_KEY

  if (!apiKey) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('OPENAI_API_KEY is missing in production')
    }
    console.warn('[kyt] OPENAI_API_KEY not set — skipping moderation in local dev')
    return {
      decision: 'allow',
      triggeredCategory: null,
      maxScore: 0,
      scores: {},
    }
  }

  const res = await fetch('https://api.openai.com/v1/moderations', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'omni-moderation-latest',
      input: cleanText,
    }),
    signal: AbortSignal.timeout(6000),
  })

  if (!res.ok) {
    throw new Error(`Moderation API error (${res.status})`)
  }

  const data = await res.json()
  const rawScores = (data.results?.[0]?.category_scores ?? {}) as Record<string, number>

  let decision: ModerationDecision = 'allow'
  let triggeredCategory: string | null = null
  let highestExceededScore = 0

  for (const [category, limits] of Object.entries(MODERATION_THRESHOLDS)) {
    const score = rawScores[category]
    if (typeof score !== 'number') continue

    if (score >= limits.block) {
      if (decision !== 'block' || score > highestExceededScore) {
        decision = 'block'
        triggeredCategory = category
        highestExceededScore = score
      }
    } else if (score >= limits.quarantine && decision !== 'block') {
      if (score > highestExceededScore) {
        decision = 'quarantine'
        triggeredCategory = category
        highestExceededScore = score
      }
    }
  }

  if (decision === 'block') {
    return {
      decision,
      triggeredCategory,
      maxScore: highestExceededScore,
      scores: rawScores,
      reason: 'This post crossed our safety line. Keep it unfiltered, not harmful.',
    }
  }

  if (decision === 'quarantine') {
    return {
      decision,
      triggeredCategory,
      maxScore: highestExceededScore,
      scores: rawScores,
      reason: 'Borderline check triggered — sent for quick review before going live.',
    }
  }

  return {
    decision: 'allow',
    triggeredCategory: null,
    maxScore: 0,
    scores: rawScores,
  }
}

export async function logModerationEvent(params: {
  authorId: string
  contentType: 'thought' | 'reply'
  thoughtId?: string | null
  replyId?: string | null
  content: string
  result: ModerationResult
}) {
  if (params.result.decision === 'allow') return

  try {
    const admin = createAdminClient()
    await admin.from('moderation_logs').insert({
      author_id: params.authorId,
      content_type: params.contentType,
      thought_id: params.thoughtId ?? null,
      reply_id: params.replyId ?? null,
      content: params.content,
      decision: params.result.decision,
      triggered_category: params.result.triggeredCategory ?? 'unknown',
      max_score: params.result.maxScore,
      scores: params.result.scores,
    })
  } catch (err) {
    console.error('[kyt] Failed to write moderation log:', err)
  }
}