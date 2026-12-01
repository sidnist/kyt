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

export async function requireAdmin() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user?.email || !user.email_confirmed_at) return null

  const allowed = getAllowedAdminEmails()
  if (!allowed.has(user.email.toLowerCase())) {
    return null
  }

  return user
}