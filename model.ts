import type { Sheet } from './technical.ts'
export const categories = [
  'Development boards',
  'Sensors / Environmental',
  'Sensors / Light',
  'Communication / Ethernet',
  'Communication / GPS',
  'Actuators / Relays',
  'Lighting',
  'Inputs',
  'Displays',
  'Power',
  'Connectors and cabling',
  'Passive components',
  'Integrated circuits',
  'Mechanical',
  'Expansion board',
  'Sensor module',
  'Sensor component',
  'Actuator module',
  'Communication component',
  'Actuator component',
  'Unclassified',
]

const singularLabels = new Map([
  ['Development boards', 'Development board'],
  ['Sensors', 'Sensor'],
  ['Actuators', 'Actuator'],
  ['Relays', 'Relay'],
  ['Inputs', 'Input'],
  ['Displays', 'Display'],
  ['Connectors and cabling', 'Connector or cable'],
  ['Passive components', 'Passive component'],
  ['Integrated circuits', 'Integrated circuit'],
])

const tagGroups: [string, RegExp][] = [
  ['power', /\b(poe|ac|dc|power|battery|mosfet|\d+(?:\.\d+)?\s*(?:mv|v|ma|a|w))\b/],
  [
    'interface',
    /\b(spi|i2c|uart|pwm|gpio|usb|ethernet|wifi|wi-fi|bluetooth|mqtt|jst|fpc|can bus)\b/,
  ],
  [
    'sensing',
    /\b(sensor|pir|ir|infrared|motion|pyroelectric|temperature|humidity|lux|touch|gnss|gps)\b/,
  ],
  ['lighting', /\b(led|light|lighting|cct|red|tunable white|\d+(?:k|nm)|2835)\b/],
  ['display', /\b(e-paper|e-ink|oled|lcd|display|screen)\b/],
  [
    'control',
    /\b(switch|microswitch|button|momentary|snap action|center off|[sd]p[sd]t|1no|normally open|push to break|relay|motor|solenoid|strike|lock|access control|fail-secure|bipolar)\b/,
  ],
  ['hardware', /\b(mount|snap-in|lever|steel|ip\d{2}|nema|shaft|cabinet|wardrobe|door|gate)\b/],
  ['electronics', /\b(rp\d+|stm\d+|esp\d+|w5500|ssd\d+\w*|ft\d+\w*|featherwing|am312|hc-sr312)\b/],
]

export function tagGroup(tag: string) {
  const key = tag.normalize('NFKC').toLowerCase()
  return tagGroups.find(([, pattern]) => pattern.test(key))?.[0] ?? 'other'
}

export function tagKey(tag: string) {
  return tag.trim().normalize('NFKC').toLowerCase()
}
export function uniqueTags(tags: string[]) {
  const names = new Map<string, string>()
  for (const tag of tags) {
    const key = tagKey(tag)
    if (key && !names.has(key)) names.set(key, tag.trim())
  }
  return [...names.values()]
}
export function matchesTags(item: Product, selected: string[]) {
  const tags = new Set(item.tags.split(',').map(tagKey))
  return selected.every((tag) => tags.has(tagKey(tag)))
}
export function groupedTags(items: Product[]) {
  const counts = new Map<string, { name: string; count: number }>()
  for (const item of items) {
    if (item.archived) continue
    for (const name of uniqueTags(item.tags.split(','))) {
      const key = tagKey(name)
      const entry = counts.get(key)
      if (entry) entry.count++
      else counts.set(key, { name, count: 1 })
    }
  }
  const sorted = [...counts.values()].sort((a, b) =>
    a.name.localeCompare(b.name, 'en', { numeric: true }),
  )
  const groups = new Map<string, typeof sorted>()
  for (const tag of sorted) {
    const key = tagGroup(tag.name)
    const entries = groups.get(key) ?? []
    entries.push(tag)
    groups.set(key, entries)
  }
  return [...tagGroups.map(([group]) => group), 'other'].flatMap((group) => {
    const entries = groups.get(group)
    return entries ? [{ group, entries }] : []
  })
}

export function tagCount(items: Product[]) {
  return uniqueTags(items.flatMap((p) => p.tags.split(','))).length
}

export function cardCategory(category: string) {
  const group = category.split(' / ')[0]
  return singularLabels.get(group) ?? group
}

export function detailCategory(category: string) {
  return category
    .split(' / ')
    .map((label) => singularLabels.get(label) ?? label)
    .join(' / ')
}

export type Attachment = {
  id: string
  title: string
  url: string
  scope: string
  kind: string
  caption: string
  doc: string
  pin: string
  cover: boolean
  data?: string
  download?: boolean
  linkTo?: string
}
export type Product = {
  technical?: Sheet[]
  id: string
  name: string
  category: string
  maker: string
  model: string
  tags: string
  description: string
  versions: string[]
  attachments: Attachment[]
  archived: boolean
  stamp: number
}
export type Version = { doc: string; hash: string; ext: string; url: string; created: number }
export type Catalog = { products: Product[]; versions: Version[] }

export function blank(): Product {
  return {
    id: '',
    name: '',
    category: '',
    maker: '',
    model: '',
    tags: '',
    description: '',
    versions: ['1'],
    attachments: [],
    archived: false,
    stamp: 0,
  }
}
export function attachment(scope = '', url = '', title = ''): Attachment {
  return {
    id: crypto.randomUUID(),
    title,
    url,
    scope,
    kind: 'Document',
    caption: '',
    doc: '',
    pin: '',
    cover: false,
  }
}
export function visible(p: Product, version: string) {
  return p.attachments.filter((a) => !a.scope || a.scope === version)
}
export function similar(a: Product, b: Product) {
  const key = (v: string) => v.toLowerCase().replace(/[^a-z0-9]/g, '')
  const x = key(a.name),
    y = key(b.name)
  return (
    a.id !== b.id &&
    Boolean(
      (x && (x === y || (Math.min(x.length, y.length) >= 4 && (x.includes(y) || y.includes(x))))) ||
        (x && x === key(b.model)) ||
        (y && y === key(a.model)) ||
        (a.model.trim() && key(a.model) === key(b.model) && key(a.maker) === key(b.maker)) ||
        a.attachments.some((f) => f.url && b.attachments.some((g) => g.url === f.url)),
    )
  )
}
export const imageTypes = [
  'Product photo',
  'Front',
  'Back',
  'Pinout',
  'Drawing',
  'Reference',
  'Personal photo',
]
export const imageExt = ['png', 'jpg', 'webp']
export const maxFile = 16 * 1024 * 1024
