import { lightingProfile, supplies, type Lighting } from '../shared/lighting.ts'
import type { Product } from '../shared/model.ts'
import { requireValue as check } from './files.ts'

export function readLighting(input: Lighting | undefined, product: Product, version: string) {
  if (input === undefined) return
  check(input && typeof input === 'object' && !Array.isArray(input), 'Invalid lighting settings.')
  const { dimmer, channels } = lightingProfile(product, version)
  const result: Lighting = {}
  if (input.supply !== undefined) {
    check(
      dimmer && (input.supply === '' || supplies.includes(input.supply)),
      'Invalid dimmer supply.',
    )
    result.supply = input.supply
  }
  if (input.channels !== undefined) {
    check(input.channels && typeof input.channels === 'object' && !Array.isArray(input.channels))
    for (const [channel, target] of Object.entries(input.channels)) {
      check(
        channels.some((c) => c === channel) && typeof target === 'string' && target.length < 200,
        'Invalid LED channel assignment.',
      )
    }
    result.channels = input.channels
  }
  return result
}
