import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin'
import { createAdminClient } from '@/lib/supabase/admin'
import { verifySameOriginRequest } from '@/lib/security'

export async function POST(request: Request) {
  const originError = verifySameOriginRequest(request)
  if (originError) return originError

  const adminUser = await requireAdmin()
  if (!adminUser) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const body = await request.json().catch(() => null)
  const rawPrompts = typeof body?.prompts === 'string' ? body.prompts : ''

  const lines = rawPrompts
    .split(/\r?\n/)
    .map((line: string) => line.trim())
    .filter((line: string) => line.length >= 5 && line.length <= 200)
    .slice(0, 100)

  if (lines.length === 0) {
    return NextResponse.json(
      { error: 'Enter at least one prompt (5 to 200 characters per line).' },
      { status: 400 }
    )
  }

  const admin = createAdminClient()
  const rows = lines.map((prompt: string) => ({ prompt, sort_order: 100 }))

  const { data, error } = await admin
    .from('prompt_queue')
    .insert(rows)
    .select('id, prompt, sort_order, used_at')

  if (error) {
    console.error('[kyt] Insert prompts error:', error)
    return NextResponse.json({ error: 'Could not add prompts.' }, { status: 500 })
  }

  return NextResponse.json({ prompts: data ?? [] }, { status: 201 })
}

export async function PATCH(request: Request) {
  const originError = verifySameOriginRequest(request)
  if (originError) return originError

  const adminUser = await requireAdmin()
  if (!adminUser) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const body = await request.json().catch(() => null)
  const id = Number(body?.id)
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: 'Invalid prompt id' }, { status: 400 })
  }

  const admin = createAdminClient()

  // Pin this prompt to run next by setting sort_order below current minimum
  if (body?.action === 'pin_next') {
    const { data: first } = await admin
      .from('prompt_queue')
      .select('sort_order')
      .is('used_at', null)
      .order('sort_order', { ascending: true })
      .limit(1)
      .maybeSingle()

    const nextOrder = (first?.sort_order ?? 100) - 1

    const { error } = await admin
      .from('prompt_queue')
      .update({ sort_order: nextOrder })
      .eq('id', id)
      .is('used_at', null)

    if (error) {
      console.error('[kyt] Pin prompt error:', error)
      return NextResponse.json({ error: 'Could not pin prompt.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true, sort_order: nextOrder })
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 })
}

export async function DELETE(request: Request) {
  const originError = verifySameOriginRequest(request, { requireJson: false })
  if (originError) return originError

  const adminUser = await requireAdmin()
  if (!adminUser) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const idParam = new URL(request.url).searchParams.get('id')
  const id = Number(idParam)
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: 'Invalid prompt id' }, { status: 400 })
  }

  const admin = createAdminClient()
  const { error } = await admin
    .from('prompt_queue')
    .delete()
    .eq('id', id)
    .is('used_at', null)

  if (error) {
    console.error('[kyt] Delete prompt error:', error)
    return NextResponse.json({ error: 'Could not delete prompt.' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
