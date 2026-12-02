export type InlineSegment = {
  text: string
  italic: boolean
  strike: boolean
}

function isWhitespace(ch: string | undefined): boolean {
  return ch === undefined || /\s/.test(ch)
}

function pushSegment(
  out: InlineSegment[],
  text: string,
  italic: boolean,
  strike: boolean
) {
  if (!text) return
  const prev = out[out.length - 1]
  if (prev && prev.italic === italic && prev.strike === strike) {
    prev.text += text
  } else {
    out.push({ text, italic, strike })
  }
}

function findClosingSingleAsterisk(line: string, openIdx: number): number {
  const len = line.length
  for (let j = openIdx + 2; j < len; j++) {
    if (line[j] !== '*') continue
    // Disallow multi-asterisk runs such as **bold**
    if (line[j - 1] === '*' || line[j + 1] === '*') continue
    // Require non-whitespace immediately before closing delimiter
    if (isWhitespace(line[j - 1])) continue
    return j
  }
  return -1
}

function findClosingDoubleTilde(line: string, openIdx: number): number {
  const len = line.length
  for (let j = openIdx + 3; j + 1 < len; j++) {
    if (line[j] !== '~' || line[j + 1] !== '~') continue
    // Disallow 3+ tilde runs
    if (line[j - 1] === '~' || line[j + 2] === '~') continue
    // Require non-whitespace immediately before closing delimiter
    if (isWhitespace(line[j - 1])) continue
    return j
  }
  return -1
}

function parseLine(
  line: string,
  italic: boolean,
  strike: boolean,
  depth: number,
  out: InlineSegment[]
) {
  const len = line.length
  let i = 0
  let plainStart = 0
  let noClosingItalic = false
  let noClosingStrike = false

  const flushPlain = (end: number) => {
    if (end > plainStart) {
      pushSegment(out, line.slice(plainStart, end), italic, strike)
    }
  }

  while (i < len) {
    const ch = line[i]

    // Strikethrough: ~~text~~
    if (
      !strike &&
      depth <= 1 &&
      !noClosingStrike &&
      ch === '~' &&
      line[i + 1] === '~' &&
      line[i - 1] !== '~' &&
      line[i + 2] !== '~' &&
      !isWhitespace(line[i + 2])
    ) {
      const closeIdx = findClosingDoubleTilde(line, i)
      if (closeIdx !== -1) {
        flushPlain(i)
        const inner = line.slice(i + 2, closeIdx)
        parseLine(inner, italic, true, depth + 1, out)
        i = closeIdx + 2
        plainStart = i
        continue
      }
      noClosingStrike = true
    }

    // Italics: *text* (never **bold**)
    if (
      !italic &&
      depth <= 1 &&
      !noClosingItalic &&
      ch === '*' &&
      line[i - 1] !== '*' &&
      line[i + 1] !== '*' &&
      !isWhitespace(line[i + 1])
    ) {
      const closeIdx = findClosingSingleAsterisk(line, i)
      if (closeIdx !== -1) {
        flushPlain(i)
        const inner = line.slice(i + 1, closeIdx)
        parseLine(inner, true, strike, depth + 1, out)
        i = closeIdx + 1
        plainStart = i
        continue
      }
      noClosingItalic = true
    }

    i++
  }

  flushPlain(len)
}

export function parseInlineFormat(input: string): InlineSegment[] {
  if (!input) return []

  const out: InlineSegment[] = []
  const lines = input.split('\n')

  for (let idx = 0; idx < lines.length; idx++) {
    if (idx > 0) {
      pushSegment(out, '\n', false, false)
    }
    if (lines[idx].length > 0) {
      parseLine(lines[idx], false, false, 0, out)
    }
  }

  return out
}

export function stripInlineFormat(input: string): string {
  if (!input) return ''
  return parseInlineFormat(input)
    .map((segment) => segment.text)
    .join('')
}
