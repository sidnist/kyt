import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { verifySameOriginRequest } from '@/lib/security'

export async function GET() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 })
  }

  const { data: rows, error } = await supabase
    .from('thoughts')
    .select(
      'id, content, surface, font, frequency, echo_count, reply_count, is_live, created_at, cycles(cycle_number, prompt)'
    )
    .eq('author_id', user.id)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(500)

  if (error) {
    console.error('[kyt] Vault export error:', error)
    return NextResponse.json({ error: 'Could not export vault.' }, { status: 500 })
  }

  const thoughts = (rows ?? []).map((row) => {
    const joined = Array.isArray(row.cycles) ? row.cycles[0] : row.cycles
    return {
      id: row.id,
      cycle_number: joined?.cycle_number ?? null,
      prompt: joined?.prompt ?? null,
      frequency: row.frequency,
      surface: row.surface,
      font: row.font,
      content: row.content,
      echo_count: row.echo_count,
      reply_count: row.reply_count,
      status: row.is_live ? 'live' : 'wiped',
      created_at: row.created_at,
    }
  })

  const payload = {
    app: 'kyt — key your thoughts',
    exported_at: new Date().toISOString(),
    total_thoughts: thoughts.length,
    thoughts,
  }

  const dateStamp = new Date().toISOString().slice(0, 10)
  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="kyt-vault-${dateStamp}.json"`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

export async function DELETE(request: Request) {
  const originError = verifySameOriginRequest(request)
  if (originError) return originError

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  if (body?.confirm !== 'DELETE') {
    return NextResponse.json(
      { error: 'Type DELETE to confirm permanent account removal.' },
      { status: 400 }
    )
  }

  const admin = createAdminClient()

  // Clean up any reports submitted by this user in case reports has no cascade rule
  await admin.from('reports').delete().eq('reporter_id', user.id)

  const { error } = await admin.auth.admin.deleteUser(user.id)
  if (error) {
    console.error('[kyt] Delete account error:', error)
    return NextResponse.json({ error: 'Could not delete account.' }, { status: 500 })
  }

  await supabase.auth.signOut()
  return NextResponse.json({ ok: true })
}
