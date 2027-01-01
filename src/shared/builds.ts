import type { Lighting } from './lighting.ts'
import type { AssemblyLink } from './assemblies.ts'
import type { Product } from './model.ts'

export type Part = {
  id: string
  version: string
  pin: string
  uid?: string
  defaults?: Lighting
  lighting?: Lighting
  role?: string
  link?: AssemblyLink
  address?: string
  externalSupply?: boolean
  optionalPins?: string[]
}
export type Build = { id: string; stamp: number; name: string; parts: Part[] }

export const latest = (p: Product) => p.versions.at(-1)!
export const templates = {
  Baseline: {
    host: 'feather',
    name: 'Feather RP2040',
    flash: 8,
    source: 'https://www.adafruit.com/product/4884',
  },
  Slim: {
    host: 'shim',
    name: 'RP2040 Shim',
    flash: 4,
    source: 'https://silicognition.com/Products/rp2040-shim/',
  },
} as const
export type Template = keyof typeof templates

// A template version always resolves to the same hardware revisions.
export function newBuild(template?: Template): Build {
  return {
    id: '',
    stamp: 0,
    name: '',
    parts: template
      ? [templates[template].host, 'poe'].map((id) => ({ id, version: '1', pin: '' }))
      : [],
  }
}
