'use client'

import { Fragment, useMemo, type ReactNode } from 'react'
import { balanceTwoColumns, estimateThoughtHeight } from '@/lib/masonry'

export { estimateThoughtHeight }

export default function MasonryColumns<T extends { id: string }>({
  items,
  estimateHeight,
  renderItem,
}: {
  items: readonly T[]
  estimateHeight: (item: T) => number
  renderItem: (item: T) => ReactNode
}) {
  const { left, right } = useMemo(
    () => balanceTwoColumns(items, estimateHeight),
    [items, estimateHeight]
  )

  return (
    <>
      {/* Single-column mobile stack preserves exact chronological / ranked order */}
      <div className="flex flex-col gap-3.5 min-w-0 max-w-full md:hidden">
        {items.map((item) => (
          <Fragment key={item.id}>{renderItem(item)}</Fragment>
        ))}
      </div>

      {/* Staggered 2-column masonry on md+ screens without overflow clipping */}
      <div className="hidden md:grid md:grid-cols-2 md:gap-3.5 md:items-start min-w-0 max-w-full">
        <div className="flex flex-col gap-3.5 min-w-0 max-w-full">
          {left.map((item) => (
            <Fragment key={item.id}>{renderItem(item)}</Fragment>
          ))}
        </div>
        <div className="flex flex-col gap-3.5 min-w-0 max-w-full">
          {right.map((item) => (
            <Fragment key={item.id}>{renderItem(item)}</Fragment>
          ))}
        </div>
      </div>
    </>
  )
}
