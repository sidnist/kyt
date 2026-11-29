export async function moderateText(
  text: string
): Promise<{ flagged: boolean; reason?: string }> {
  const apiKey = process.env.OPENAI_API_KEY

  if (!apiKey) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('OPENAI_API_KEY is missing in production')
    }
    console.warn('[kyt] OPENAI_API_KEY not set — skipping moderation in local dev')
    return { flagged: false }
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
  if (data.results?.[0]?.flagged) {
    return {
      flagged: true,
      reason: 'This post tripped our safety filter. Keep it real, not harmful.',
    }
  }

  return { flagged: false }
}