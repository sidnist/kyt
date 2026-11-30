import type { FontId, SurfaceId } from './surfaces'
import type { FrequencyId } from './frequencies'

export type Cycle = {
  id: number
  cycle_number: number
  prompt: string
  ends_at: string
}

export type PublicThought = {
  id: string
  content: string
  surface: SurfaceId
  font: FontId
  frequency: FrequencyId
  echo_count: number
  reply_count: number
  created_at: string
  is_mine: boolean
  has_echoed: boolean
}

export type VaultThought = {
  id: string
  content: string
  surface: SurfaceId
  font: FontId
  frequency: FrequencyId
  echo_count: number
  reply_count: number
  is_live: boolean
  created_at: string
  cycle_number: number
  prompt: string | null
}

export type Survivor = {
  id: string
  cycle_number: number
  prompt: string
  content: string
  surface: SurfaceId
  font: FontId
  frequency: FrequencyId
  echo_count: number
  archived_at: string
}

export type UserSettings = {
  default_surface: SurfaceId
  default_font: FontId
  sound_on: boolean
}

export type ActivityItem = {
  id: string
  type: 'reply' | 'milestone' | 'survivor'
  thought_id: string | null
  title: string
  body: string
  is_read: boolean
  created_at: string
}