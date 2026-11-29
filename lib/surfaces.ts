export type SurfaceId =
  | 'obsidian'
  | 'receipt'
  | 'sticky'
  | 'dusk'
  | 'terminal'
  | 'newsprint'

export type FontId = 'clean' | 'mono' | 'serif' | 'loud'

export const COMPOSER_SURFACES: { id: SurfaceId; label: string; dot: string }[] = [
  { id: 'obsidian', label: 'Obsidian', dot: 'bg-zinc-900 border-zinc-600' },
  { id: 'receipt', label: 'Receipt', dot: 'bg-[#F4F1EA] border-zinc-400' },
  { id: 'sticky', label: 'Sticky', dot: 'bg-[#FEF08A] border-amber-400' },
  { id: 'dusk', label: 'Dusk', dot: 'bg-indigo-950 border-indigo-400' },
  { id: 'terminal', label: 'Terminal', dot: 'bg-emerald-950 border-emerald-400' },
]

export const SURFACE_STYLES: Record<
  SurfaceId,
  { card: string; muted: string; divider: string; placeholder: string; badge: string }
> = {
  obsidian: {
    card: 'bg-[#111114] border-zinc-800/80 text-zinc-100',
    muted: 'text-zinc-500',
    divider: 'border-zinc-800/80',
    placeholder: 'placeholder:text-zinc-600',
    badge: 'bg-zinc-900 text-zinc-300 border-zinc-800',
  },
  receipt: {
    card: 'bg-[#F4F1EA] border-[#D8D1C2] text-zinc-900',
    muted: 'text-zinc-500',
    divider: 'border-dashed border-zinc-300',
    placeholder: 'placeholder:text-zinc-400',
    badge: 'bg-black/5 text-zinc-700 border-zinc-300',
  },
  sticky: {
    card: 'bg-[#FEF08A] border-[#EAB308]/40 text-zinc-900',
    muted: 'text-zinc-700/70',
    divider: 'border-amber-900/15',
    placeholder: 'placeholder:text-amber-900/40',
    badge: 'bg-amber-950/10 text-amber-950 border-amber-900/15',
  },
  dusk: {
    card: 'bg-gradient-to-br from-[#1C1329] via-[#13111E] to-[#0B1724] border-indigo-500/25 text-zinc-100',
    muted: 'text-indigo-200/60',
    divider: 'border-indigo-400/15',
    placeholder: 'placeholder:text-indigo-200/35',
    badge: 'bg-indigo-500/15 text-indigo-200 border-indigo-400/25',
  },
  terminal: {
    card: 'bg-[#050D07] border-emerald-500/35 text-emerald-300',
    muted: 'text-emerald-500/70',
    divider: 'border-emerald-500/20',
    placeholder: 'placeholder:text-emerald-700',
    badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
  },
  newsprint: {
    card: 'bg-[#E7E5DF] border-zinc-400 text-zinc-900',
    muted: 'text-zinc-600',
    divider: 'border-zinc-400/70',
    placeholder: 'placeholder:text-zinc-500',
    badge: 'bg-black/10 text-zinc-800 border-zinc-400',
  },
}

export const FONTS: { id: FontId; label: string; className: string }[] = [
  { id: 'clean', label: 'Clean', className: 'font-sans text-[15px] leading-relaxed' },
  { id: 'mono', label: 'Mono', className: 'font-mono text-[13.5px] leading-relaxed tracking-tight' },
  { id: 'serif', label: 'Serif', className: 'font-serif text-[21px] leading-snug' },
  { id: 'loud', label: 'LOUD', className: 'font-loud uppercase tracking-wide text-[21px] leading-tight font-semibold' },
]

export const FONT_CLASS: Record<FontId, string> = Object.fromEntries(
  FONTS.map((f) => [f.id, f.className])
) as Record<FontId, string>