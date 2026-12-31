import type { Product } from './model.ts'

export type Part = { id: string; version: string; pin: string }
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

export function hasPart(parts: Part[], id: string) {
  return parts.some((part) => part.id === id && part.version === '1')
}

// Fixed wiring of the v1 stack with the factory jumpers and polling.
export function stacked(parts: Part[]) {
  return hasPart(parts, 'feather') && hasPart(parts, 'poe')
}

export const digitalPins = [
  'GP6',
  'GP7',
  'GP8',
  'GP9',
  'GP10',
  'GP11',
  'GP12',
  'GP13',
  'GP24',
  'GP25',
]

export function pinConflict(parts: Part[]) {
  const used = new Set<string>()
  const host = hasPart(parts, 'feather')
  if (parts.filter((part) => part.id === 'feather').length > 1)
    return 'Choose one Feather host per build.'
  if (host && parts.filter((p) => p.id === 'poe' && p.version === '1').length > 1)
    return 'Both PoE wings would use GP10 and EEPROM address 0x50.'
  if (stacked(parts)) used.add('GP10')
  for (const part of parts) {
    if (!part.pin) continue
    if (!host || !digitalPins.includes(part.pin) || ['poe', 'feather'].includes(part.id))
      return 'Clear manual GPIO assignments before changing the Feather host.'
    if (used.has(part.pin)) return part.pin + ' is already reserved. Choose another GPIO.'
    used.add(part.pin)
  }
  return ''
}
