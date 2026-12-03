import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { isValidUuid, verifySameOriginRequest } from '@/lib/security'

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const originError = verifySameOriginRequest(request, { requireJson: false })
  if (originError) return originError

  const { id } = await context.params
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: 'Invalid thought id.' }, { status: 400 })
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 })
  }

  const admin = createAdminClient()
  const { error } = await admin
    .from('thoughts')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
    .eq('author_id', user.id)
    .is('deleted_at', null)

  if (error) {
    console.error('[kyt] Failed to soft-delete thought:', error)
    return NextResponse.json({ error: 'Could not delete thought.' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
