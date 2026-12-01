import crypto from 'node:crypto'
import { NextResponse } from 'next/server'

export const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isValidUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value.trim())
}

const PRODUCTION_ORIGINS = ['https://kyt.today', 'https://www.kyt.today']

export function getAllowedOrigins(): Set<string> {
  const origins = new Set<string>(PRODUCTION_ORIGINS)

  if (process.env.NEXT_PUBLIC_SITE_URL) {
    try {
      origins.add(new URL(process.env.NEXT_PUBLIC_SITE_URL).origin)
    } catch {
      // Ignore malformed env value
    }
  }

  if (process.env.VERCEL_URL) {
    origins.add(`https://${process.env.VERCEL_URL}`)
  }

  if (process.env.NODE_ENV !== 'production') {
    origins.add('http://localhost:3000')
    origins.add('http://127.0.0.1:3000')
  }

  return origins
}

/**
 * Verifies that a mutating API request came from an allowed same-site origin
 * and (by default) carries an application/json Content-Type header to block
 * simple cross-site POST/text-plain CSRF requests.
 */
export function verifySameOriginRequest(
  request: Request,
  options: { requireJson?: boolean } = {}
): NextResponse | null {
  const { requireJson = true } = options
  const origin = request.headers.get('origin')
  const allowed = getAllowedOrigins()

  if (!origin || !allowed.has(origin)) {
    return NextResponse.json({ error: 'Forbidden request origin.' }, { status: 403 })
  }

  if (requireJson) {
    const contentType = request.headers.get('content-type')?.toLowerCase() ?? ''
    if (!contentType.includes('application/json')) {
      return NextResponse.json(
        { error: 'Content-Type must be application/json.' },
        { status: 415 }
      )
    }
  }

  return null
}

/**
 * Returns a validated redirect origin for OAuth callbacks, preventing Host-header
 * or reverse-proxy redirect misrouting.
 */
export function getSafeRedirectOrigin(request: Request): string {
  const allowed = getAllowedOrigins()

  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim()
  const forwardedProto =
    request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() || 'https'

  if (forwardedHost) {
    const candidate = `${forwardedProto}://${forwardedHost}`
    if (allowed.has(candidate)) {
      return candidate
    }
  }

  try {
    const reqOrigin = new URL(request.url).origin
    if (allowed.has(reqOrigin)) {
      return reqOrigin
    }
  } catch {
    // Fall through to canonical production origin
  }

  return process.env.NEXT_PUBLIC_SITE_URL || 'https://kyt.today'
}

function normalizeEmailForBan(email: string): string {
  const trimmed = email.trim().toLowerCase()
  const atIdx = trimmed.lastIndexOf('@')
  if (atIdx <= 0) return trimmed

  let local = trimmed.slice(0, atIdx)
  let domain = trimmed.slice(atIdx + 1)

  if (domain === 'googlemail.com') {
    domain = 'gmail.com'
  }
  if (domain === 'gmail.com') {
    const plusIdx = local.indexOf('+')
    if (plusIdx >= 0) local = local.slice(0, plusIdx)
    local = local.replace(/\./g, '')
  }

  return `${local}@${domain}`
}

function hmacHash(value: string): string {
  const secret = process.env.BAN_HASH_SECRET || process.env.SUPABASE_SECRET_KEY
  if (!secret) {
    throw new Error('Missing secret for identity hashing')
  }
  return crypto.createHmac('sha256', secret).update(value).digest('hex')
}

/**
 * Produces salted HMAC-SHA256 identity hashes for persistent shadowbanning
 * across account deletion/re-creation without storing raw PII in banned_identities.
 */
export function computeIdentityHashes(user: {
  email?: string | null
  identities?: Array<{ provider?: string; id?: string }> | null
}): string[] {
  const hashes = new Set<string>()

  if (user.email) {
    hashes.add(hmacHash(`email:${normalizeEmailForBan(user.email)}`))
  }

  for (const identity of user.identities ?? []) {
    if (identity.provider && identity.id) {
      hashes.add(hmacHash(`provider:${identity.provider}:${identity.id}`))
    }
  }

  return Array.from(hashes)
}
