import { Fragment } from 'react'
import { parseInlineFormat } from '@/lib/inlineFormat'

const STRIKE_CLASS = 'line-through decoration-current/60 opacity-75'

export default function FormattedText({ text }: { text: string }) {
  const segments = parseInlineFormat(text)

  return (
    <>
      {segments.map((segment, index) => {
        if (segment.strike && segment.italic) {
          return (
            <del key={index} className={STRIKE_CLASS}>
              <em className="italic">{segment.text}</em>
            </del>
          )
        }
        if (segment.strike) {
          return (
            <del key={index} className={STRIKE_CLASS}>
              {segment.text}
            </del>
          )
        }
        if (segment.italic) {
          return (
            <em key={index} className="italic">
              {segment.text}
            </em>
          )
        }
        return <Fragment key={index}>{segment.text}</Fragment>
      })}
    </>
  )
}
