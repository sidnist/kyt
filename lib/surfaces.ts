export type BaseSurfaceId =
  | 'obsidian'
  | 'receipt'
  | 'sticky'
  | 'dusk'
  | 'terminal'

export type RareSurfaceId =
  | 'newsprint'
  | 'gilded'
  | 'ember'
  | 'blueprint'
  | 'static'
  | 'kraft'
  | 'monolith'

export type SurfaceId = BaseSurfaceId | RareSurfaceId

export type FontId = 'clean' | 'mono' | 'serif' | 'loud'

export type SurfaceStyle = {
  card: string
  text: string
  muted: string
  divider: string
  placeholder: string
  badge: string
  swatch: string
}

export const COMPOSER_SURFACES: { id: BaseSurfaceId; label: string; dot: string }[] = [
  { id: 'obsidian', label: 'Obsidian', dot: 'bg-zinc-900 border-zinc-600' },
  { id: 'receipt', label: 'Receipt', dot: 'bg-[#F4F1EA] border-zinc-400' },
  { id: 'sticky', label: 'Sticky', dot: 'bg-[#FEF08A] border-amber-400' },
  { id: 'dusk', label: 'Dusk', dot: 'bg-indigo-950 border-indigo-400' },
  { id: 'terminal', label: 'Terminal', dot: 'bg-emerald-950 border-emerald-400' },
]

export const SURFACE_STYLES: Record<SurfaceId, SurfaceStyle> = {
  obsidian: {
    card: 'bg-[#111114] border-zinc-800/80 text-zinc-100',
    text: 'text-zinc-100',
    muted: 'text-zinc-500',
    divider: 'border-zinc-800/80',
    placeholder: 'placeholder:text-zinc-600',
    badge: 'bg-zinc-900 text-zinc-300 border-zinc-800',
    swatch: 'bg-zinc-900 border-zinc-600',
  },
  receipt: {
    card: 'bg-[#F4F1EA] border-[#D8D1C2] text-zinc-900',
    text: 'text-zinc-900',
    muted: 'text-zinc-500',
    divider: 'border-dashed border-zinc-300',
    placeholder: 'placeholder:text-zinc-400',
    badge: 'bg-black/5 text-zinc-700 border-zinc-300',
    swatch: 'bg-[#F4F1EA] border-zinc-400',
  },
  sticky: {
    card: 'bg-[#FEF08A] border-[#EAB308]/40 text-zinc-900',
    text: 'text-zinc-900',
    muted: 'text-zinc-700/70',
    divider: 'border-amber-900/15',
    placeholder: 'placeholder:text-amber-900/40',
    badge: 'bg-amber-950/10 text-amber-950 border-amber-900/15',
    swatch: 'bg-[#FEF08A] border-amber-400',
  },
  dusk: {
    card: 'bg-gradient-to-br from-[#1C1329] via-[#13111E] to-[#0B1724] border-indigo-500/25 text-zinc-100',
    text: 'text-zinc-100',
    muted: 'text-indigo-200/60',
    divider: 'border-indigo-400/15',
    placeholder: 'placeholder:text-indigo-200/35',
    badge: 'bg-indigo-500/15 text-indigo-200 border-indigo-400/25',
    swatch: 'bg-indigo-950 border-indigo-400',
  },
  terminal: {
    card: 'bg-[#050D07] border-emerald-500/35 text-emerald-300',
    text: 'text-emerald-300',
    muted: 'text-emerald-500/70',
    divider: 'border-emerald-500/20',
    placeholder: 'placeholder:text-emerald-700',
    badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
    swatch: 'bg-emerald-950 border-emerald-400',
  },
  // Rare unlockable surfaces
  newsprint: {
    card: 'surface-newsprint border-stone-400/70 text-stone-900',
    text: 'text-stone-900',
    muted: 'text-stone-600',
    divider: 'border-stone-400/50',
    placeholder: 'placeholder:text-stone-500',
    badge: 'bg-stone-900/5 border-stone-500/35 text-stone-800',
    swatch: 'surface-newsprint border-stone-400',
  },
  gilded: {
    card: 'surface-gilded border-amber-400/45 text-amber-50',
    text: 'text-amber-50',
    muted: 'text-amber-200/70',
    divider: 'border-amber-400/20',
    placeholder: 'placeholder:text-amber-200/40',
    badge: 'bg-amber-400/10 border-amber-400/35 text-amber-200',
    swatch: 'surface-gilded border-amber-400/70',
  },
  ember: {
    card: 'surface-ember border-orange-500/45 text-orange-50',
    text: 'text-orange-50',
    muted: 'text-orange-200/70',
    divider: 'border-orange-500/20',
    placeholder: 'placeholder:text-orange-200/40',
    badge: 'bg-orange-500/12 border-orange-500/35 text-orange-200',
    swatch: 'surface-ember border-orange-500/70',
  },
  blueprint: {
    card: 'surface-blueprint border-sky-300/40 text-sky-50',
    text: 'text-sky-50',
    muted: 'text-sky-200/75',
    divider: 'border-sky-300/20',
    placeholder: 'placeholder:text-sky-200/45',
    badge: 'bg-sky-300/10 border-sky-300/35 text-sky-100',
    swatch: 'surface-blueprint border-sky-300/70',
  },
  static: {
    card: 'surface-static border-violet-400/40 text-violet-50',
    text: 'text-violet-50',
    muted: 'text-violet-200/70',
    divider: 'border-violet-400/20',
    placeholder: 'placeholder:text-violet-200/40',
    badge: 'bg-violet-400/12 border-violet-400/35 text-violet-200',
    swatch: 'surface-static border-violet-400/70',
  },
  kraft: {
    card: 'surface-kraft border-[#8C6A43]/55 text-[#231A10]',
    text: 'text-[#231A10]',
    muted: 'text-[#5A432B]',
    divider: 'border-[#8C6A43]/35',
    placeholder: 'placeholder:text-[#5A432B]/65',
    badge: 'bg-[#231A10]/8 border-[#8C6A43]/40 text-[#3B2B1A]',
    swatch: 'surface-kraft border-[#8C6A43]',
  },
  monolith: {
    card: 'surface-monolith border-zinc-300/40 text-white',
    text: 'text-white',
    muted: 'text-zinc-400',
    divider: 'border-zinc-500/25',
    placeholder: 'placeholder:text-zinc-500',
    badge: 'bg-white/8 border-zinc-400/35 text-zinc-100',
    swatch: 'surface-monolith border-zinc-300/70',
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
