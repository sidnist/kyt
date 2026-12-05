'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Copy, Download, Share2, X } from 'lucide-react'
import type { PublicThought } from '@/lib/types'
import type { FontId, SurfaceId } from '@/lib/surfaces'
import { parseInlineFormat } from '@/lib/inlineFormat'
import { drawLogoMark, getContrastInk } from '@/lib/logoMark'
import { trackEvent } from '@/lib/tracking'

const CANVAS_THEMES: Record<
  SurfaceId,
  { bg: string; bgEnd?: string; card: string; border: string; text: string; muted: string }
> = {
  obsidian: {
    bg: '#050507',
    card: '#111114',
    border: '#27272A',
    text: '#F4F4F5',
    muted: '#71717A',
  },
  receipt: {
    bg: '#141311',
    card: '#F4F1EA',
    border: '#D8D1C2',
    text: '#18181B',
    muted: '#71717A',
  },
  sticky: {
    bg: '#161409',
    card: '#FEF08A',
    border: '#EAB308',
    text: '#18181B',
    muted: '#713F12',
  },
  dusk: {
    bg: '#090714',
    bgEnd: '#07121E',
    card: '#161126',
    border: '#4F46E5',
    text: '#F4F4F5',
    muted: '#A5B4FC',
  },
  terminal: {
    bg: '#020704',
    card: '#050D07',
    border: '#10B981',
    text: '#6EE7B7',
    muted: '#059669',
  },
  newsprint: {
    bg: '#141311',
    card: '#F3EFE6',
    border: '#A8A29E',
    text: '#1C1917',
    muted: '#57534E',
  },
  gilded: {
    bg: '#070604',
    bgEnd: '#120D05',
    card: '#0E0C09',
    border: '#D97706',
    text: '#FFFBEB',
    muted: '#FDE68A',
  },
  ember: {
    bg: '#090504',
    bgEnd: '#170A05',
    card: '#130B08',
    border: '#F97316',
    text: '#FFF7ED',
    muted: '#FDBA74',
  },
  blueprint: {
    bg: '#040D1A',
    bgEnd: '#071930',
    card: '#0A2240',
    border: '#7DD3FC',
    text: '#F0F9FF',
    muted: '#BAE6FD',
  },
  static: {
    bg: '#06050B',
    bgEnd: '#100B1F',
    card: '#0B0A14',
    border: '#A78BFA',
    text: '#F5F3FF',
    muted: '#C4B5FD',
  },
  kraft: {
    bg: '#14100B',
    card: '#D4BC9B',
    border: '#8C6A43',
    text: '#231A10',
    muted: '#5A432B',
  },
  monolith: {
    bg: '#030304',
    bgEnd: '#0B0B0E',
    card: '#060608',
    border: '#A1A1AA',
    text: '#FFFFFF',
    muted: '#A1A1AA',
  },
}

type CanvasFontConfig = {
  weight: string
  size: number
  family: string
  lineHeight: number
  uppercase: boolean
}

type CanvasRun = {
  text: string
  italic: boolean
  strike: boolean
  width: number
}

function getCanvasFont(font: FontId): CanvasFontConfig {
  switch (font) {
    case 'mono':
      return { weight: '500', size: 44, family: 'monospace', lineHeight: 66, uppercase: false }
    case 'serif':
      return { weight: '400', size: 62, family: 'Georgia, serif', lineHeight: 82, uppercase: false }
    case 'loud':
      return { weight: '700', size: 60, family: 'sans-serif', lineHeight: 74, uppercase: true }
    default:
      return { weight: '500', size: 48, family: 'system-ui, sans-serif', lineHeight: 68, uppercase: false }
  }
}

function buildCanvasFont(typo: CanvasFontConfig, italic: boolean): string {
  return `${italic ? 'italic ' : ''}${typo.weight} ${typo.size}px ${typo.family}`
}

function wrapFormattedLines(
  ctx: CanvasRenderingContext2D,
  content: string,
  typo: CanvasFontConfig,
  maxWidth: number
): CanvasRun[][] {
  const segments = parseInlineFormat(content)
  const paragraphs: { text: string; italic: boolean; strike: boolean }[][] = [[]]

  for (const seg of segments) {
    const parts = seg.text.split('\n')
    for (let i = 0; i < parts.length; i++) {
      if (i > 0) {
        paragraphs.push([])
      }
      if (parts[i].length > 0) {
        paragraphs[paragraphs.length - 1].push({
          text: typo.uppercase ? parts[i].toUpperCase() : parts[i],
          italic: seg.italic,
          strike: seg.strike,
        })
      }
    }
  }

  const lines: CanvasRun[][] = []

  for (const paragraph of paragraphs) {
    if (paragraph.length === 0) {
      lines.push([])
      continue
    }

    let currentLine: CanvasRun[] = []
    let currentWidth = 0

    for (const seg of paragraph) {
      const pieces = seg.text.split(/(\s+)/)
      ctx.font = buildCanvasFont(typo, seg.italic)

      for (const piece of pieces) {
        if (!piece) continue
        const isSpace = /^\s+$/.test(piece)
        if (currentLine.length === 0 && isSpace) continue

        const width = ctx.measureText(piece).width
        if (!isSpace && width > maxWidth) {
          if (currentLine.length > 0) {
            while (
              currentLine.length > 0 &&
              /^\s+$/.test(currentLine[currentLine.length - 1].text)
            ) {
              currentLine.pop()
            }
            if (currentLine.length > 0) {
              lines.push(currentLine)
            }
            currentLine = []
            currentWidth = 0
          }

          let chunk = ''
          let chunkWidth = 0
          for (const ch of Array.from(piece)) {
            const candidate = chunk + ch
            const candidateWidth = ctx.measureText(candidate).width
            if (chunk.length > 0 && candidateWidth > maxWidth) {
              lines.push([
                {
                  text: chunk,
                  italic: seg.italic,
                  strike: seg.strike,
                  width: chunkWidth,
                },
              ])
              chunk = ch
              chunkWidth = ctx.measureText(ch).width
            } else {
              chunk = candidate
              chunkWidth = candidateWidth
            }
          }

          if (chunk.length > 0) {
            currentLine = [
              {
                text: chunk,
                italic: seg.italic,
                strike: seg.strike,
                width: chunkWidth,
              },
            ]
            currentWidth = chunkWidth
          }
          continue
        }

        if (currentLine.length > 0 && currentWidth + width > maxWidth && !isSpace) {
          while (
            currentLine.length > 0 &&
            /^\s+$/.test(currentLine[currentLine.length - 1].text)
          ) {
            currentLine.pop()
          }
          lines.push(currentLine)
          currentLine = [{ text: piece, italic: seg.italic, strike: seg.strike, width }]
          currentWidth = width
        } else {
          currentLine.push({ text: piece, italic: seg.italic, strike: seg.strike, width })
          currentWidth += width
        }
      }
    }

    while (
      currentLine.length > 0 &&
      /^\s+$/.test(currentLine[currentLine.length - 1].text)
    ) {
      currentLine.pop()
    }
    lines.push(currentLine)
  }

  return lines.slice(0, 12)
}

function wrapPromptLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim()
  if (!normalized) return []

  const words = normalized.split(' ')
  const lines: string[] = []
  let current = ''
  let overflowed = false

  for (let i = 0; i < words.length; i++) {
    const word = words[i]
    const candidate = current ? `${current} ${word}` : word

    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate
      continue
    }

    if (current) {
      if (lines.length + 1 >= maxLines) {
        overflowed = true
        break
      }
      lines.push(current)
      current = ''
    }

    if (ctx.measureText(word).width > maxWidth) {
      let chunk = ''
      for (const ch of Array.from(word)) {
        if (ctx.measureText(chunk + ch).width <= maxWidth) {
          chunk += ch
        } else {
          if (lines.length + 1 >= maxLines) {
            current = chunk
            overflowed = true
            break
          }
          if (chunk) lines.push(chunk)
          chunk = ch
        }
      }
      if (overflowed) break
      current = chunk
    } else {
      current = word
    }
  }

  if (current) {
    lines.push(current)
  }

  const capped = lines.slice(0, maxLines)
  if (overflowed && capped.length > 0) {
    const lastIdx = capped.length - 1
    let chars = Array.from(capped[lastIdx].replace(/[.,;:!?\s]+$/, ''))
    while (chars.length > 1 && ctx.measureText(`${chars.join('')}...`).width > maxWidth) {
      chars = chars.slice(0, -1)
      while (chars.length > 1 && /\s/.test(chars[chars.length - 1])) {
        chars.pop()
      }
    }
    capped[lastIdx] = `${chars.join('')}...`
  }

  return capped
}

export default function ShareModal({
  thought,
  cycleNumber,
  promptText,
  onClose,
}: {
  thought: PublicThought | null
  cycleNumber: number
  promptText?: string | null
  onClose: () => void
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [promptOverride, setPromptOverride] = useState<{
    thoughtId: string
    include: boolean
  } | null>(null)

  const trimmedPrompt = promptText?.trim() ?? ''
  const canShowPrompt = Boolean(
    thought && thought.frequency === 'daily-prompt' && trimmedPrompt
  )
  const includePrompt =
    thought && promptOverride?.thoughtId === thought.id
      ? promptOverride.include
      : true

  function handleClose() {
    setPromptOverride(null)
    onClose()
  }

  useEffect(() => {
    if (!thought) {
      setPreviewUrl(null)
      return
    }

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const W = 1080
    const H = 1920
    canvas.width = W
    canvas.height = H

    const theme = CANVAS_THEMES[thought.surface] ?? CANVAS_THEMES.obsidian

    // Background
    if (theme.bgEnd) {
      const grad = ctx.createLinearGradient(0, 0, W, H)
      grad.addColorStop(0, theme.bg)
      grad.addColorStop(1, theme.bgEnd)
      ctx.fillStyle = grad
    } else {
      ctx.fillStyle = theme.bg
    }
    ctx.fillRect(0, 0, W, H)

    // Top brand bar
    const backdropInk = getContrastInk(theme.bg)
    drawLogoMark(ctx, {
      x: 96,
      y: 152,
      height: 62,
      color: backdropInk,
    })

    ctx.fillStyle = '#71717A'
    ctx.font = '500 28px monospace'
    const cycleLabel = `CYCLE #${String(cycleNumber).padStart(3, '0')} · WIPES AT 00:00 UTC`
    ctx.fillText(cycleLabel, 96, 265)

    // Main thought card geometry (shifted cleanly when daily prompt is enabled)
    const cardX = 88
    const cardW = W - 176
    const cardH = 980
    let cardY = 420

    if (canShowPrompt && includePrompt) {
      const promptFont = '500 36px system-ui, sans-serif'
      const promptLineHeight = 48
      const kickerHeight = 22
      const kickerGap = 16
      const promptToCardGap = 44

      ctx.save()
      ctx.font = promptFont
      const promptLines = wrapPromptLines(ctx, trimmedPrompt, cardW - 32, 3)
      ctx.restore()

      if (promptLines.length > 0) {
        const promptBlockHeight =
          kickerHeight + kickerGap + promptLines.length * promptLineHeight
        const totalGroupHeight = promptBlockHeight + promptToCardGap + cardH
        const safeTop = 320
        const safeBottom = 1545
        const safeHeight = safeBottom - safeTop
        const groupStartY = Math.max(
          safeTop,
          Math.round(safeTop + (safeHeight - totalGroupHeight) / 2)
        )
        const promptX = cardX + 8

        ctx.save()
        ctx.textBaseline = 'top'
        ctx.textAlign = 'left'
        ctx.fillStyle = backdropInk

        // Kicker
        ctx.save()
        ctx.font = '600 22px monospace'
        ctx.globalAlpha = 0.55
        if ('letterSpacing' in ctx) {
          ;(ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '3px'
        }
        ctx.fillText('DAILY PROMPT', promptX, groupStartY)
        ctx.restore()

        // Wrapped prompt lines
        ctx.font = promptFont
        ctx.globalAlpha = 0.88
        const promptTextStartY = groupStartY + kickerHeight + kickerGap
        for (let i = 0; i < promptLines.length; i++) {
          ctx.fillText(promptLines[i], promptX, promptTextStartY + i * promptLineHeight)
        }
        ctx.restore()

        cardY = groupStartY + promptBlockHeight + promptToCardGap
      }
    }

    ctx.fillStyle = theme.card
    ctx.strokeStyle = theme.border
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.roundRect(cardX, cardY, cardW, cardH, 44)
    ctx.fill()
    ctx.stroke()

    // Thought content
    const typo = getCanvasFont(thought.font)
    const lines = wrapFormattedLines(ctx, thought.content, typo, cardW - 128)
    const blockHeight = lines.length * typo.lineHeight
    let startY = cardY + Math.max(150, (cardH - 180 - blockHeight) / 2 + 50)
    const strikeOffsetY = typo.size * (typo.uppercase ? 0.36 : 0.32)
    const strikeLineWidth = Math.max(2, Math.round(typo.size * 0.055))

    for (const line of lines) {
      let cursorX = cardX + 64
      for (const run of line) {
        ctx.save()
        ctx.font = buildCanvasFont(typo, run.italic)
        ctx.fillStyle = theme.text
        ctx.globalAlpha = run.strike ? 0.75 : 1
        ctx.fillText(run.text, cursorX, startY)

        if (run.strike) {
          ctx.globalAlpha = 0.65
          ctx.strokeStyle = theme.text
          ctx.lineWidth = strikeLineWidth
          const strikeY = startY - strikeOffsetY
          ctx.beginPath()
          ctx.moveTo(cursorX, strikeY)
          ctx.lineTo(cursorX + run.width, strikeY)
          ctx.stroke()
        }

        ctx.restore()
        cursorX += run.width
      }
      startY += typo.lineHeight
    }

    // Card divider & meta
    ctx.strokeStyle = theme.border
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(cardX + 64, cardY + cardH - 130)
    ctx.lineTo(cardX + cardW - 64, cardY + cardH - 130)
    ctx.stroke()

    ctx.fillStyle = theme.muted
    ctx.font = '500 30px monospace'
    ctx.fillText(`${thought.echo_count} echoes · ${thought.reply_count} replies`, cardX + 64, cardY + cardH - 65)
    ctx.textAlign = 'right'
    ctx.fillText('anonymous', cardX + cardW - 64, cardY + cardH - 65)
    ctx.textAlign = 'left'

    // Bottom CTA
    ctx.fillStyle = '#A1A1AA'
    ctx.font = '500 30px monospace'
    ctx.textAlign = 'center'
    ctx.fillText('vanishes in 24h · key yours before midnight', W / 2, 1620)
    ctx.fillStyle = '#52525B'
    ctx.font = '500 26px monospace'
    ctx.fillText(window.location.host, W / 2, 1675)
    ctx.textAlign = 'left'

    setPreviewUrl(canvas.toDataURL('image/png'))
  }, [thought, cycleNumber, promptText, trimmedPrompt, canShowPrompt, includePrompt])

  async function handleCopyLink() {
    if (!thought) return
    const url = `${window.location.origin}/t/${thought.id}?ref=copy`
    await navigator.clipboard.writeText(url)
    if (!thought.id.startsWith('dev-mock-')) {
      trackEvent({ kind: 'share', thoughtId: thought.id, channel: 'copy_link' })
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  async function handleShareOrDownload() {
    if (!canvasRef.current || !thought) return
    setSharing(true)

    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvasRef.current?.toBlob(resolve, 'image/png')
      )
      if (!blob) return

      const file = new File([blob], `kyt-${thought.id.slice(0, 8)}.png`, {
        type: 'image/png',
      })
      const shareUrl = `${window.location.origin}/t/${thought.id}?ref=share`
      const isMockThought = thought.id.startsWith('dev-mock-')

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'kyt - key your thoughts',
          text: 'Vanishes in 24h. Drop yours before midnight:',
          url: shareUrl,
        })
        if (!isMockThought) {
          trackEvent({ kind: 'share', thoughtId: thought.id, channel: 'native_share' })
        }
      } else {
        const link = document.createElement('a')
        link.download = `kyt-${thought.id.slice(0, 8)}.png`
        link.href = URL.createObjectURL(blob)
        link.click()
        URL.revokeObjectURL(link.href)
        if (!isMockThought) {
          trackEvent({ kind: 'share', thoughtId: thought.id, channel: 'download_png' })
        }
      }
    } catch {
      // User dismissed native share sheet
    } finally {
      setSharing(false)
    }
  }

  return (
    <AnimatePresence>
      {thought && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/45 dark:bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))] sm:p-4"
          onClick={handleClose}
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[390px] bg-[#FAF9F6] dark:bg-[#0E0E11] border border-stone-300/90 dark:border-zinc-800 rounded-3xl p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-widest text-zinc-600 dark:text-zinc-400">
                Share to Story
              </span>
              <button
                type="button"
                onClick={handleClose}
                className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 p-1 cursor-pointer"
                aria-label="Close share modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <canvas ref={canvasRef} className="hidden" />

            {previewUrl && (
              <div className="flex justify-center">
                <img
                  src={previewUrl}
                  alt="kyt Story card preview"
                  className="h-[340px] w-auto rounded-2xl border border-stone-300 dark:border-zinc-800 shadow-2xl"
                />
              </div>
            )}

            {canShowPrompt && (
              <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-zinc-900/70 border border-stone-200/90 dark:border-zinc-800/90">
                <span className="font-mono text-[11px] text-zinc-700 dark:text-zinc-300">
                  Include daily prompt
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={includePrompt}
                  aria-label="Include daily prompt"
                  onClick={() => {
                    if (!thought) return
                    setPromptOverride({ thoughtId: thought.id, include: !includePrompt })
                  }}
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                    includePrompt
                      ? 'bg-zinc-900 border-zinc-900 dark:bg-white dark:border-white'
                      : 'bg-stone-200 border-stone-300 dark:bg-zinc-800 dark:border-zinc-700'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 rounded-full transition-transform ${
                      includePrompt
                        ? 'translate-x-[18px] bg-white dark:bg-zinc-950'
                        : 'translate-x-0.5 bg-white dark:bg-zinc-400'
                    }`}
                  />
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopyLink}
                className="py-2.5 px-3 rounded-xl bg-white border border-stone-300 text-zinc-800 hover:bg-stone-100 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-800 font-mono text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copied ? 'copied link' : 'copy link'}
              </button>

              <button
                type="button"
                disabled={sharing}
                onClick={handleShareOrDownload}
                className="py-2.5 px-3 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 font-mono text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
              >
                {typeof navigator !== 'undefined' && 'share' in navigator ? (
                  <Share2 className="w-3.5 h-3.5" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                {sharing
                  ? 'preparing...'
                  : typeof navigator !== 'undefined' && 'share' in navigator
                    ? 'share story'
                    : 'save image'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}