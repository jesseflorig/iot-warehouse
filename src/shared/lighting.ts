import type { Part } from './builds.ts'
import type { Profile, Check } from './connections.ts'
import type { Product } from './model.ts'
import { sheet, type Spec } from './technical.ts'

export type Channel = 'Warm' | 'Cool' | 'Red' | 'LED'
export const supplies = ['12V', '24V', 'PoE'] as const
export type Supply = (typeof supplies)[number]
export type Lighting = {
  channels?: Partial<Record<Channel, string>>
  supply?: Supply | ''
}

// A PWM pin alone could be a servo input. Only offer switched lighting loads.
export function lightingProfile(product: Product, version: string) {
  const rows = sheet(product, version).specs
  const has = (key: Spec['key']) => rows.some((r) => r.key === key)
  const dimmer =
    product.id === 'dimmer' ||
    (product.category.split(' / ')[0] === 'Lighting' && has('PWM') && has('Switching'))
  const channels: Channel[] = []
  if (product.id === 'sunwave') channels.push('Warm', 'Cool')
  else if (product.id === 'yuji-red') channels.push('Red')
  else if (!dimmer && has('LED density')) {
    if (rows.some((r) => r.key === 'Color temperature' && r.upper !== undefined))
      channels.push('Warm', 'Cool')
    else channels.push('LED')
  }
  return { dimmer, channels }
}

export function partKey(part: Pick<Part, 'uid' | 'link'>) {
  return part.link ? part.link.instance + '/' + part.link.member : part.uid
}

export function localDefaults(instance: string, lighting?: Lighting): Lighting | undefined {
  if (!lighting) return
  return {
    ...lighting,
    channels:
      lighting.channels &&
      Object.fromEntries(
        Object.entries(lighting.channels).map(([channel, key]) => [
          channel,
          key && instance + '/' + key,
        ]),
      ),
  }
}

export function effectiveLighting(part: Part) {
  return {
    channels: { ...part.defaults?.channels, ...part.lighting?.channels },
    supply: part.lighting?.supply ?? part.defaults?.supply,
  }
}

export function lightingName(p: Pick<Part, 'role' | 'link'>, index: number) {
  return [p.link?.name, p.role || 'Dimmer', '#' + (index + 1)].filter(Boolean).join(' · ')
}

function voltage(source: Supply, profiles: Profile[]) {
  if (source === '12V') return 12
  if (source === '24V') return 24
  const wings = profiles.filter((p) => p.product.id === 'poe')
  if (wings.length !== 1) return
  const rows = wings[0].rows.filter(
    (r) => r.key === 'Custom number' && r.label === 'Nominal PoE output to USB pin',
  )
  const r = rows[0]
  if (
    rows.length === 1 &&
    r.reviewed &&
    r.unit === 'V' &&
    typeof r.value === 'number' &&
    r.value > 0 &&
    r.upper === undefined
  )
    return r.value
}

function supplyRating(rows: Spec[]) {
  const specs = rows.filter((r) => r.key === 'Supply voltage')
  const spec = specs[0]
  if (specs.length !== 1 || typeof spec.value !== 'number') return
  const min = spec.value,
    max = spec.upper ?? min
  return { min, max, spec, label: (min === max ? min : min + '–' + max) + ' V' }
}

// The dimmer switches a DC rail. PWM duty cycle does not change its nominal voltage.
export function lightingChecks(parts: Part[], profiles: Profile[]): Check[] {
  const checks: Check[] = []
  const sources = new Map<string, number>()
  const assigned = new Set<number>()
  const compare = (part: number, path: string, volts: number) => {
    const rating = supplyRating(profiles[part].rows)
    const known = rating?.spec.reviewed
    const matches = rating && volts >= rating.min && volts <= rating.max
    checks.push({
      part,
      result: !known ? 'Unknown' : matches ? 'Pass' : 'Conflict',
      message:
        path +
        (rating ? ' · requires ' + rating.label : ' · missing voltage rating') +
        (rating && !known ? ' (unreviewed)' : ''),
      source: rating?.spec,
    })
  }
  for (const [i, part] of parts.entries()) {
    const key = partKey(part)
    if (key && profiles[i].lighting.dimmer) {
      if (sources.has(key))
        checks.push({ part: i, result: 'Conflict', message: 'Duplicate dimmer identifier.' })
      sources.set(key, i)
    }
    if (!profiles[i].lighting.dimmer) continue
    const source = effectiveLighting(part).supply
    const volts = source && voltage(source, profiles)
    if (!volts)
      checks.push({
        part: i,
        result: 'Unknown',
        unassigned: !source,
        message: source
          ? 'PoE · no unique reviewed DC output in this build.'
          : 'Choose a dimmer power source.',
      })
    else compare(i, 'Dimmer supply · ' + (source === 'PoE' ? 'PoE · ' : '') + volts + ' V', volts)
  }
  for (const [i, part] of parts.entries()) {
    const routing = effectiveLighting(part)
    for (const channel of profiles[i].lighting.channels) {
      const input = channel + ' input'
      const target = routing.channels[channel]
      const dimmer = target && sources.get(target)
      if (typeof dimmer !== 'number') {
        checks.push({
          part: i,
          result: target ? 'Conflict' : 'Unknown',
          unassigned: !target,
          message:
            input +
            (target ? ' · selected dimmer is unavailable.' : ' · choose a dimmer output.'),
        })
        continue
      }
      if (assigned.has(dimmer)) {
        checks.push({
          part: i,
          result: 'Conflict',
          message: input + ' · dimmer #' + (dimmer + 1) + ' is already assigned.',
        })
        continue
      }
      assigned.add(dimmer)
      const power = effectiveLighting(parts[dimmer]).supply
      const volts = power && voltage(power, profiles)
      const path = ' → ' + lightingName(parts[dimmer], dimmer) + ' → ' + input
      if (!volts) {
        checks.push({
          part: i,
          result: 'Unknown',
          message: (power || 'No supply') + path + ' · source voltage unknown.',
        })
        continue
      }
      const route = (power === 'PoE' ? 'PoE · ' : '') + volts + ' V' + path
      compare(i, 'Strip voltage · ' + route, volts)
      const driver = supplyRating(profiles[dimmer].rows)
      if (!driver?.spec.reviewed) {
        checks.push({
          part: i,
          result: 'Unknown',
          message: input + ' · dimmer voltage rating unverified.',
        })
      } else if (volts < driver.min || volts > driver.max) {
        checks.push({
          part: i,
          result: 'Conflict',
          message: input + ' · outside dimmer range ' + driver.label + '.',
        })
      }
    }
  }
  return checks
}
