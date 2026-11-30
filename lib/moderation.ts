import { createAdminClient } from '@/lib/supabase/admin'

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

export async function moderateText(text: string): Promise<ModerationResult> {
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
      input: text,
    }),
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