import { createClient } from '@/lib/supabase/server'

function getAllowedAdminEmails(): Set<string> {
  const raw = process.env.ADMIN_EMAILS ?? ''
  return new Set(
    raw
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean)
  )
}

export function isAdminUser(
  user: { email?: string | null; email_confirmed_at?: string | null } | null | undefined
): boolean {
  if (!user?.email || !user.email_confirmed_at) return false
  return getAllowedAdminEmails().has(user.email.toLowerCase())
}

export async function requireAdmin() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!isAdminUser(user)) {
    return null
  }

  return user
}