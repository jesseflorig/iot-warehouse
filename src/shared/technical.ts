import type { Product } from './model.ts'

export const groups = {
  Electrical: {
    'Rated phase current': 'mA',
    'Phase resistance': 'Ω',
    'Phase inductance': 'mH',
    'Supply voltage': 'V',
    'Logic voltage': 'V',
    'Maximum input voltage': 'V',
    'Maximum output voltage': 'V',
    'Typical current': 'mA',
    'Peak current': 'mA',
    'Standby current': 'mA',
    Power: 'W',
    'Power per meter': 'W/m',
    'Output power': 'W',
    'Regulator output': 'V',
    'Peak output current': 'mA',
    'Touch current': 'mA',
    'Touch standby current': 'mA',
    'Front light current limit': 'mA',
    'Touch supply': 'V',
    'Front light supply': 'V',
    'Voltage options': '',
  },
  Physical: {
    'Shaft diameter': 'mm',
    'Shaft length': 'mm',
    'Cable length': 'mm',
    Mass: 'g',
    Length: 'mm',
    Width: 'mm',
    Height: 'mm',
    'Mounting pitch': 'mm',
    'Operating temperature': '°C',
    Connector: '',
    'Protection rating': '',
  },
  'Interfaces & pins': {
    SPI: '',
    'I²C': '',
    'I²C address': '',
    UART: '',
    PWM: '',
    GPIO: '',
    USB: '',
    'Digital bus': '',
    'Pin mapping': '',
  },
  Capabilities: {
    'Step angle': '°',
    'Holding torque': 'N·cm',
    Capability: '',
    Processing: '',
    Networking: '',
    Positioning: '',
    Sensing: '',
    Switching: '',
    Lighting: '',
    Touch: '',
    Resolution: '',
    'Full refresh': 'ms',
    'Partial refresh': 'ms',
    'Temperature range': '°C',
    'Humidity range': '% RH',
    'Color temperature': 'K',
    'LED density': 'LEDs/m',
    'Peak wavelength': 'nm',
    Flash: 'MB',
  },
  Dependencies: { Required: '', Optional: '' },
  'Additional specifications': { Lifecycle: '', 'Custom text': '', 'Custom number': '' },
} as const
export type Group = keyof typeof groups
export type Key = { [G in Group]: keyof (typeof groups)[G] }[Group]
export const fields = Object.entries(groups).flatMap(([group, entries]) =>
  Object.entries(entries).map(([key, unit]) => ({ group, key: key as Key, unit })),
)
export const field = (key: Key) => fields.find((f) => f.key === key)!
export type Spec = {
  key: Key
  value: string | number
  upper?: number
  label?: string
  unit?: string
  pins?: string[]
  optional?: boolean
  shared?: boolean
  target?: string
  source?: string
  location?: string
  reviewed?: string
}
export type Sheet = { version: string; notes: string; specs: Spec[] }
export function sheet(p: Product, version: string): Sheet {
  return p.technical?.find((s) => s.version === version) ?? { version, notes: '', specs: [] }
}
export function numeric(key: Key) {
  return !!field(key).unit || key === 'Custom number'
}
export function formatted(s: Spec) {
  return (
    String(s.value) +
    (s.upper === undefined ? '' : ' – ' + s.upper) +
    (s.unit || field(s.key).unit ? ' ' + (s.unit || field(s.key).unit) : '')
  )
}
export function status(specs: Spec[]) {
  const count = specs.filter((s) => s.reviewed).length
  return count === 0 ? 'Unverified' : count === specs.length ? 'Verified' : 'Partial'
}
