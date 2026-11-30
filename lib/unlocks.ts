import { COMPOSER_SURFACES, type SurfaceId } from './surfaces'

export const FOUNDING_COHORT_MAX_CYCLE = 10

export const NEWSPRINT_SURFACE_OPTION: {
  id: SurfaceId
  label: string
  dot: string
} = {
  id: 'newsprint',
  label: 'Newsprint',
  dot: 'bg-[#E7E5DF] border-zinc-400',
}

export function getAvailableSurfaces(newsprintUnlocked: boolean) {
  return newsprintUnlocked
    ? [...COMPOSER_SURFACES, NEWSPRINT_SURFACE_OPTION]
    : COMPOSER_SURFACES
}