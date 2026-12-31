import type { Product } from './model.ts'

export type Part = {
  id: string
  version: string
  pin: string
  address?: string
  externalSupply?: boolean
  optionalPins?: string[]
}
export type Build = { id: string; stamp: number; name: string; parts: Part[] }

export const latest = (p: Product) => p.versions.at(-1)!
export const baselineName = 'Feather RP2040 + PoE'

// A template version always resolves to the same hardware revisions.
export function newBuild(baseline = false): Build {
  return {
    id: '',
    stamp: 0,
    name: '',
    parts: baseline ? ['feather', 'poe'].map((id) => ({ id, version: '1', pin: '' })) : [],
  }
}
