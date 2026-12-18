import type { Action, Hat, Outfit, PetId, swatches } from "@web/components/pets/model"

export interface PetsCopy {
  eyebrow: string
  title: string
  intro: string
  roster: string
  official: string
  previous: string
  next: string
  play: string
  pause: string
  reset: string
  action: string
  outfit: string
  outfits: Record<Outfit, string>
  hat: string
  color: string
  custom: string
  original: string
  download: string
  preparing: string
  failed: string
  retry: string
  instructions: string
  still: string
  niaOriginal: string
  niaError: string
  names: Record<PetId, string>
  actions: Record<Action, string>
  hats: Record<Hat, string>
  colors: Record<keyof typeof swatches, string>
}
