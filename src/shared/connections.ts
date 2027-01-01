import { lightingProfile, lightingChecks } from './lighting.ts'
import { categories, type Product } from './model.ts'
import { sheet, type Spec } from './technical.ts'
import type { Part } from './builds.ts'

type Pin = { label: string; gpio: string; source: Spec }
type Bus = 'I²C' | 'SPI' | 'UART'
type Interface = { bus: Bus; signals: string[]; source: Spec }
type Terminal = { label: string; source: Spec }
const signals: Record<Bus, string[]> = {
  'I²C': ['SDA', 'SCL'],
  SPI: ['SCK', 'MOSI', 'MISO'],
  UART: ['TX', 'RX'],
}

// Interpret only explicit header mappings. Other descriptions remain catalog text.
export function connections(product: Product, version: string) {
  const rows = sheet(product, version).specs
  const host = product.category.split(' / ')[0] === categories[0]
  const pins: Pin[] = []
  const buses: Interface[] = []
  const fixed: Terminal[] = []
  const warnings: { message: string; unassigned: boolean }[] = []
  for (const source of rows) {
    const names = source.pins ?? []
    if (host && ['Pin mapping', 'SPI', 'I²C', 'UART'].includes(source.key)) {
      for (const name of names) {
        const match = /^([A-Z][A-Z0-9_]*)\s+(GP\d+)$/i.exec(name.trim())
        if (match)
          pins.push({ label: match[1].toUpperCase(), gpio: match[2].toUpperCase(), source })
      }
    }
    if (source.key === 'I²C' || source.key === 'SPI' || source.key === 'UART') {
      const bus = source.key
      const required = signals[bus]
      const labels = names.map((name) => name.trim().toUpperCase())
      if (
        !host &&
        (!required.every((s) => labels.includes(s)) || labels.length !== required.length)
      ) {
        warnings.push({ message: bus + ' signal mapping incomplete', unassigned: !source.optional })
        continue
      }
      if (!source.optional) buses.push({ bus, signals: required, source })
      else if (!host) warnings.push({ message: bus + ' is optional. Verify the intended wiring manually.', unassigned: false })
    }
    if (!host && source.key === 'GPIO') {
      for (const name of names) {
        if (/^(D|GP)\d+$/i.test(name.trim()))
          fixed.push({ label: name.trim().toUpperCase(), source })
      }
    }
  }
  const addressRows = rows.filter((r) => r.key === 'I²C address')
  const addressRow = addressRows.length === 1 ? addressRows[0] : undefined
  // A range, an address embedded in a note or multiple address rows is ambiguous.
  const value = String(addressRow?.value ?? '').trim()
  const addresses = /^0x[0-7][0-9a-f](?:\s+or\s+0x[0-7][0-9a-f])*(?:\s+via ADDR)?$/i.test(value)
    ? [...new Set(value.match(/0x[0-7][0-9a-f]/gi)!.map((a) => '0x' + a.slice(2).toUpperCase()))]
    : []
  const digital = pins.filter(
    (p) =>
      /^D\d+$/.test(p.label) &&
      !pins.some((other) => other.label === p.label && other.gpio !== p.gpio),
  )
  const manual = rows.filter(
    (r) => r.key === 'Digital bus' || (r.key === 'GPIO' && !fixed.some((f) => f.source === r)),
  )
  const data = manual.length === 1 && manual[0].pins?.length === 1 ? manual[0] : undefined
  if (manual.length && !data)
    warnings.push({
      message: 'A single GPIO cannot resolve these signal definitions.',
      unassigned: manual.some((r) => !r.optional),
    })
  return {
    product,
    version,
    lighting: lightingProfile(product, version),
    host,
    pins,
    digital,
    data,
    buses,
    fixed,
    addresses,
    addressRow,
    rows,
    warnings,
  }
}

export type Profile = ReturnType<typeof connections>
export type Result = 'Pass' | 'Conflict' | 'Unknown'
export type Check = { part: number; result: Result; message: string; source?: Spec; unassigned?: boolean }
type Use = { part: number; role: string; bus?: string }
export type Resource = {
  gpio: string
  labels: string[]
  uses: Use[]
  conflict: boolean
  reviewed: boolean
}

function limit(profile: Profile | undefined, key: Spec['key']) {
  const rows = profile?.rows.filter((r) => r.key === key)
  const r = rows?.length === 1 ? rows[0] : undefined
  return r?.reviewed && typeof r.value === 'number'
    ? { value: r.value, upper: r.upper ?? r.value, source: r }
    : undefined
}

export function plan(parts: Part[], products: Product[]) {
  const profiles = parts.map((part) => {
    const product = products.find((p) => p.id === part.id)
    if (!product) throw new RangeError('Component unavailable.')
    return connections(product, part.version)
  })
  const boards = profiles.filter((p) => p.host)
  const host = boards[0]
  const checks: Check[] = lightingChecks(parts, profiles)
  const resources = new Map<string, Resource>()
  const addresses = new Map<string, number>()
  const rail = limit(host, 'Regulator output')
  const input = limit(host, 'Maximum input voltage')
  const check = (part: number, result: Result, message: string, source?: Spec) =>
    checks.push({ part, result, message, source })
  const name = (i: number) => profiles[i].product.name + ' (#' + (i + 1) + ')'
  if (boards.length > 1)
    check(profiles.indexOf(boards[1]), 'Conflict', 'Choose one host board per build.')
  for (const pin of host?.pins ?? []) {
    const row: Resource = resources.get(pin.gpio) ?? {
      gpio: pin.gpio,
      labels: [],
      uses: [],
      conflict: false,
      reviewed: true,
    }
    if (!row.labels.includes(pin.label)) row.labels.push(pin.label)
    row.reviewed &&=
      !!pin.source.reviewed &&
      !host.pins.some((other) => other.label === pin.label && other.gpio !== pin.gpio)
    resources.set(pin.gpio, row)
  }
  const digital = [...new Set(host?.digital.map((p) => p.gpio) ?? [])]
  function reserve(pin: Pin, use: Use, source: Spec) {
    const row = resources.get(pin.gpio)!
    const previous = row.uses.find((u) => !use.bus || u.bus !== use.bus || u.role !== use.role)
    row.uses.push(use)
    if (previous) {
      row.conflict = true
      check(use.part, 'Conflict', pin.gpio + ' is already reserved. Choose another GPIO.', source)
    } else {
      const verified = row.reviewed && source.reviewed
      check(
        use.part,
        verified ? 'Pass' : 'Unknown',
        pin.label +
          ' / ' +
          pin.gpio +
          (use.bus ? ' shared' : ' reserved') +
          (verified ? '' : ' · unverified mapping'),
        source,
      )
    }
  }
  profiles.forEach((profile, i) => {
    const part = parts[i]
    const report = (result: Result, message: string, source?: Spec) =>
      check(i, result, message, source)
    if (profile.host && part.pin) report('Conflict', 'A host cannot claim a module GPIO.')
    if (profile.host && part.externalSupply)
      report('Conflict', 'Select external supply only for modules.')
    if (
      part.optionalPins?.some(
        (label) => !profile.fixed.some((f) => f.label === label && f.source.optional),
      )
    )
      report('Conflict', 'Optional pin unavailable on this revision.')
    if (
      part.address !== undefined &&
      (!profile.addresses.includes(part.address) ||
        !profile.buses.some((b) => b.bus === 'I²C') ||
        profile.host)
    )
      report('Conflict', 'Select an address listed for this revision.')
    if (profile.host) {
      for (const row of resources.values()) {
        if (!row.reviewed)
          report('Unknown', row.gpio + ' has an ambiguous or unverified header mapping.')
      }
      if (!profile.pins.length) report('Unknown', 'No header map for this revision.')
      return
    }
    const unassigned = (message: string, source?: Spec) =>
      checks.push({ part: i, result: 'Unknown', message, source, unassigned: true })
    for (const warning of profile.warnings)
      checks.push({ part: i, result: 'Unknown', ...warning })
    for (const { source, label } of profile.fixed) {
      if (source.optional && !part.optionalPins?.includes(label)) continue
      const choices = host?.pins.filter((p) => p.label === label || p.gpio === label) ?? []
      if (choices.length && choices.every((p) => p.gpio === choices[0].gpio))
        reserve(choices[0], { part: i, role: String(source.value) }, source)
      else unassigned(label + ' has no unique host mapping.', source)
    }
    for (const { bus, signals, source } of profile.buses) {
      if (profile.buses.filter((b) => b.bus === bus).length > 1) {
        unassigned(
          bus + ' has multiple module interfaces. Verify the connection manually.',
          source,
        )
        continue
      }
      const matches = host?.buses.filter((b) => b.bus === bus) ?? []
      const channel = matches.length === 1 ? matches[0] : undefined
      if (!channel) {
        unassigned(bus + ' needs a unique host interface.', source)
        continue
      }
      let complete = true
      for (const signal of signals) {
        const label = bus === 'UART' ? (signal === 'TX' ? 'RX' : 'TX') : signal
        const choices = host.pins.filter((p) => p.source === channel.source && p.label === label)
        if (choices.length !== 1) {
          complete = false
          unassigned(bus + ' · missing or ambiguous ' + label, source)
          continue
        }
        if (!resources.get(choices[0].gpio)?.reviewed) complete = false
        const shared = bus !== 'UART' && channel.source.shared && source.shared
        reserve(choices[0], { part: i, role: signal, bus: shared ? bus : undefined }, source)
      }
      if (bus === 'I²C') {
        const address = part.address ?? profile.addresses[0]
        if (!address) {
          report('Unknown', 'I²C address missing.', source)
          continue
        }
        const previous = addresses.get(address)
        if (previous !== undefined)
          report(
            'Conflict',
            address + ' already used by ' + name(previous) + '.',
            profile.addressRow,
          )
        else {
          addresses.set(address, i)
          const verified =
            complete && profile.addressRow?.reviewed && source.reviewed && channel.source.reviewed
          report(
            verified ? 'Pass' : 'Unknown',
            address + (verified ? ' · address reserved' : ' · proposed address, verify the module'),
            profile.addressRow,
          )
        }
      }
    }
    if (profile.lighting.channels.length) {
      if (part.pin) report('Conflict', 'Clear the direct GPIO before using a dimmer output.')
      return
    }
    if (profile.lighting.dimmer) {
      const pwm = profile.rows.find((r) => r.key === 'PWM')
      const pin = host?.digital.find((p) => p.gpio === part.pin)
      if (!part.pin) {
        if (!pwm?.optional) unassigned('PWM/CTRL · no development board GPIO assigned.', pwm)
      } else if (!pin) report('Conflict', 'Unavailable PWM control GPIO: ' + part.pin, pwm)
      else {
        reserve(pin, { part: i, role: 'PWM/CTRL' }, pwm ?? { key: 'PWM', value: 'Control input' })
        report(
          'Unknown',
          pin.label + ' / ' + pin.gpio + ' → PWM/CTRL · verify PWM support and logic levels.',
          pwm,
        )
      }
      return
    }
    const data = profile.data
    if (part.pin) {
      const pin = host?.digital.find((p) => p.gpio === part.pin)
      if (!pin || (profile.fixed.length && !data))
        report('Conflict', 'Unavailable manual assignment: ' + part.pin)
      else
        reserve(
          pin,
          { part: i, role: data?.pins?.join(', ') || 'Manual' },
          data ?? { key: 'GPIO', value: 'Manual' },
        )
    } else if (data ? !data.optional : !profile.buses.length && !profile.fixed.length && !profile.warnings.length)
      unassigned('No signal assigned.', data)
    const supply = limit(profile, 'Supply voltage')
    if (part.externalSupply) report('Unknown', 'External supply · verify separately.')
    else if (rail && rail.value === rail.upper && supply)
      report(
        rail.value >= supply.value && rail.value <= supply.upper ? 'Pass' : 'Conflict',
        'Supply on ' +
          rail.value +
          ' V rail · requires ' +
          supply.value +
          (supply.upper === supply.value ? '' : '–' + supply.upper) +
          ' V',
        supply.source,
      )
    else report('Unknown', 'Supply · missing verified rail or module range.')
    const output = limit(profile, 'Maximum output voltage')
    if (input && output && [...resources.values()].some((r) => r.uses.some((u) => u.part === i)))
      report(
        output.upper <= input.value ? 'Pass' : 'Conflict',
        'Signal · ' + output.upper + ' V output vs ' + input.value + ' V input ceiling',
        output.source,
      )
    else report('Unknown', 'Signal · output level or host input limit unverified.')
  })
  const free = digital.filter((gpio) => {
    const pin = resources.get(gpio)!
    return pin.reviewed && !pin.uses.length
  })
  const unassigned = checks.filter((c) => c.unassigned)
  const conflict = checks.find((c) => c.result === 'Conflict')?.message ?? ''
  return {
    profiles,
    host,
    rail,
    digital,
    free,
    resources: [...resources.values()],
    addresses,
    checks,
    unassigned,
    state: !host || conflict || unassigned.length ? 'Needs attention' : 'Valid',
    conflict,
  }
}

export function pinState(row: Resource) {
  if (row.conflict) return 'Conflict'
  if (!row.uses.length) return row.reviewed ? 'Available' : 'Unknown'
  return row.uses.every((u) => u.bus) ? 'Shared' : 'Reserved'
}

function pinType(row: Resource) {
  const labels = row.labels
  if (labels.some((l) => /^D\d+$/.test(l))) return 'digital'
  if (labels.some((l) => /^A\d+$/.test(l))) return 'analog'
  for (const bus of ['UART', 'I²C', 'SPI'] as const) {
    if (labels.some((l) => signals[bus].includes(l))) return bus
  }
  return 'other'
}

export function pinSummary(resources: Resource[]) {
  const states = ['Reserved', 'Shared', 'Available', 'Unknown', 'Conflict'] as const
  return states
    .map((state) => {
      const pins = resources.filter((row) => pinState(row) === state)
      if (state === 'Reserved') {
        const detail = pins
          .map((row) => row.gpio + ' · ' + row.uses[0].role.split(' · ')[0])
          .join(', ')
        return { state, count: pins.length, detail }
      }
      const types = new Map<string, number>()
      for (const row of pins) {
        const type = state === 'Shared' ? row.uses[0].bus! : pinType(row)
        types.set(type, (types.get(type) ?? 0) + 1)
      }
      const detail = [...types]
        .sort((a, b) => b[1] - a[1])
        .map(([type, count]) => count + ' ' + type)
        .join(' · ')
      return { state, count: pins.length, detail }
    })
    .filter((group) => group.count || !['Unknown', 'Conflict'].includes(group.state))
}
