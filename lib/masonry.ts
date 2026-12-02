import { stripInlineFormat } from './inlineFormat'

const BASE_CARD_HEIGHT = 120
const CARD_VERTICAL_GAP = 14

export function estimateThoughtHeight(thought: {
  content: string
  font?: string
  prompt?: string | null
}): number {
  const font = thought.font ?? 'clean'
  const charsPerLine = font === 'loud' ? 28 : font === 'mono' ? 32 : 38
  const lineHeight = font === 'loud' ? 28 : 24

  const visibleContent = stripInlineFormat(thought.content)
  const paragraphs = visibleContent.split('\n')
  let totalLines = 0
  for (const paragraph of paragraphs) {
    totalLines += Math.max(1, Math.ceil(paragraph.length / charsPerLine))
  }

  let promptHeight = 0
  if (thought.prompt) {
    const promptLines = Math.max(1, Math.ceil((thought.prompt.length + 10) / 44))
    promptHeight = promptLines * 17 + 12
  }

  return BASE_CARD_HEIGHT + totalLines * lineHeight + promptHeight + CARD_VERTICAL_GAP
}

export function balanceTwoColumns<T>(
  items: readonly T[],
  estimateHeight: (item: T) => number
): { left: T[]; right: T[] } {
  const left: T[] = []
  const right: T[] = []
  let leftHeight = 0
  let rightHeight = 0

  for (const item of items) {
    const height = estimateHeight(item)
    if (leftHeight <= rightHeight) {
      left.push(item)
      leftHeight += height
    } else {
      right.push(item)
      rightHeight += height
    }
  }

  return { left, right }
}
