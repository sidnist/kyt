'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import {
  LINK_ATTRIBUTION_STORAGE_KEY,
  trackEvent,
  type LinkRef,
  type StoredLinkAttribution,
} from '@/lib/tracking'

export default function SharedThoughtCta({
  thoughtId,
  refSource,
  referrerDomain,
  className,
  children,
}: {
  thoughtId: string | null
  refSource: LinkRef
  referrerDomain: string
  className: string
  children: ReactNode
}) {
  function handleClick() {
    trackEvent({
      kind: 'link_click',
      thoughtId,
      ref: refSource,
      referrerDomain,
      eventType: 'enter_board',
    })

    try {
      const payload: StoredLinkAttribution = {
        thoughtId,
        ref: refSource,
        referrerDomain,
        ts: Date.now(),
      }
      sessionStorage.setItem(LINK_ATTRIBUTION_STORAGE_KEY, JSON.stringify(payload))
    } catch {
      // Ignore storage blocks in private browsing
    }
  }

  return (
    <Link href="/" onClick={handleClick} className={className}>
      {children}
    </Link>
  )
}
