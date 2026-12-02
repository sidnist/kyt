import {
  COMPOSER_SURFACES,
  SURFACE_STYLES,
  type RareSurfaceId,
  type SurfaceId,
} from './surfaces'

export const FOUNDING_COHORT_MAX_CYCLE = 10
export const EMBER_ECHO_TARGET = 25
export const BLUEPRINT_REPLY_TARGET = 10
export const KRAFT_CYCLE_TARGET = 7
export const GILDED_SURVIVOR_TARGET = 1
export const MONOLITH_SURVIVOR_TARGET = 3

export type UnlockProgress = {
  isFoundingCohort: boolean
  survivorWins: number
  totalEchoes: number
  maxReplies: number
  hasFinalHourPost: boolean
  distinctCycles: number
}

export type UnlockStatus = UnlockProgress & {
  unlockedSurfaces: RareSurfaceId[]
}

export const EMPTY_UNLOCK_STATUS: UnlockStatus = {
  unlockedSurfaces: [],
  isFoundingCohort: false,
  survivorWins: 0,
  totalEchoes: 0,
  maxReplies: 0,
  hasFinalHourPost: false,
  distinctCycles: 0,
}

export type RareSkinDefinition = {
  id: RareSurfaceId
  label: string
  milestone: string
  description: string
  swatch: string
  isUnlocked: (progress: UnlockProgress) => boolean
  formatProgress: (progress: UnlockProgress) => string
}

export const RARE_SKINS: RareSkinDefinition[] = [
  {
    id: 'newsprint',
    label: 'Newsprint',
    milestone: 'Founding Cohort',
    description: 'Post during Cycles #001–#010',
    swatch: SURFACE_STYLES.newsprint.swatch,
    isUnlocked: (p) => p.isFoundingCohort,
    formatProgress: () => 'Cycles 1–10',
  },
  {
    id: 'gilded',
    label: 'Gilded',
    milestone: 'Cycle Survivor',
    description: 'Win 1 Cycle Survivor',
    swatch: SURFACE_STYLES.gilded.swatch,
    isUnlocked: (p) => p.survivorWins >= GILDED_SURVIVOR_TARGET,
    formatProgress: () => '0 / 1 win',
  },
  {
    id: 'ember',
    label: 'Ember',
    milestone: 'Resonance',
    description: '25+ total echoes across your thoughts',
    swatch: SURFACE_STYLES.ember.swatch,
    isUnlocked: (p) => p.totalEchoes >= EMBER_ECHO_TARGET,
    formatProgress: (p) =>
      `${Math.min(EMBER_ECHO_TARGET, p.totalEchoes)} / ${EMBER_ECHO_TARGET} echoes`,
  },
  {
    id: 'blueprint',
    label: 'Blueprint',
    milestone: 'Conversation Starter',
    description: '10+ replies from others on a single thought',
    swatch: SURFACE_STYLES.blueprint.swatch,
    isUnlocked: (p) => p.maxReplies >= BLUEPRINT_REPLY_TARGET,
    formatProgress: (p) =>
      `${Math.min(BLUEPRINT_REPLY_TARGET, p.maxReplies)} / ${BLUEPRINT_REPLY_TARGET} replies`,
  },
  {
    id: 'static',
    label: 'Static',
    milestone: 'Final Hour',
    description: 'Post in the final hour before 00:00 UTC',
    swatch: SURFACE_STYLES.static.swatch,
    isUnlocked: (p) => p.hasFinalHourPost,
    formatProgress: () => '0 / 1 final hr',
  },
  {
    id: 'kraft',
    label: 'Kraft',
    milestone: 'Regular',
    description: 'Post across 7 distinct cycles',
    swatch: SURFACE_STYLES.kraft.swatch,
    isUnlocked: (p) => p.distinctCycles >= KRAFT_CYCLE_TARGET,
    formatProgress: (p) =>
      `${Math.min(KRAFT_CYCLE_TARGET, p.distinctCycles)} / ${KRAFT_CYCLE_TARGET} cycles`,
  },
  {
    id: 'monolith',
    label: 'Monolith',
    milestone: '3× Survivor',
    description: 'Win 3 Cycle Survivors',
    swatch: SURFACE_STYLES.monolith.swatch,
    isUnlocked: (p) => p.survivorWins >= MONOLITH_SURVIVOR_TARGET,
    formatProgress: (p) =>
      `${Math.min(MONOLITH_SURVIVOR_TARGET, p.survivorWins)} / ${MONOLITH_SURVIVOR_TARGET} wins`,
  },
]

const RARE_SURFACE_SET = new Set<string>(RARE_SKINS.map((s) => s.id))

export function isRareSurfaceId(value: unknown): value is RareSurfaceId {
  return typeof value === 'string' && RARE_SURFACE_SET.has(value)
}

export function computeUnlockedSurfaces(progress: UnlockProgress): RareSurfaceId[] {
  return RARE_SKINS.filter((skin) => skin.isUnlocked(progress)).map((skin) => skin.id)
}

export function getAvailableSurfaces(
  unlockedSurfaces: readonly SurfaceId[]
): { id: SurfaceId; label: string; dot: string }[] {
  const unlockedSet = new Set<SurfaceId>(unlockedSurfaces)
  const unlockedRare = RARE_SKINS.filter((skin) => unlockedSet.has(skin.id)).map(
    (skin) => ({
      id: skin.id as SurfaceId,
      label: skin.label,
      dot: skin.swatch,
    })
  )

  return [...COMPOSER_SURFACES, ...unlockedRare]
}

export function formatSkinUnlockNotification(skin: RareSkinDefinition): {
  title: string
  body: string
} {
  return {
    title: `Unlocked ${skin.label} skin`,
    body: `${skin.milestone} — ${skin.description}. Equip it anytime in the composer or settings.`,
  }
}

const SKIN_BY_NOTIFICATION_TITLE = new Map<string, RareSkinDefinition>(
  RARE_SKINS.map((skin) => [formatSkinUnlockNotification(skin).title, skin])
)

export function findSkinForNotificationTitle(
  title: string
): RareSkinDefinition | null {
  return SKIN_BY_NOTIFICATION_TITLE.get(title) ?? null
}
