import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { computeIdentityHashes, getSafeRedirectOrigin } from '@/lib/security'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const redirectOrigin = getSafeRedirectOrigin(request)

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      // Re-apply shadowban automatically if this Google identity was previously banned
      if (data.user) {
        try {
          const hashes = computeIdentityHashes(data.user)
          if (hashes.length > 0) {
            const admin = createAdminClient()
            const { data: banMatch } = await admin
              .from('banned_identities')
              .select('reason')
              .in('identity_hash', hashes)
              .limit(1)
              .maybeSingle()

            if (banMatch) {
              await admin.from('user_flags').upsert(
                {
                  user_id: data.user.id,
                  is_shadowbanned: true,
                  reason: banMatch.reason || 'Persistent ban re-applied',
                  updated_at: new Date().toISOString(),
                },
                { onConflict: 'user_id' }
              )
            }
          }
        } catch (err) {
          console.error('[kyt] Ban check on login failed:', err)
        }
      }

      return NextResponse.redirect(`${redirectOrigin}/`)
    }
  }

  return NextResponse.redirect(`${redirectOrigin}/?auth_error=true`)
}
