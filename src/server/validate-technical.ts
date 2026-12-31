import { requireValue as check } from './files.ts'
import { fields, field, numeric, type Sheet } from '../shared/technical.ts'
import type { Product } from '../shared/model.ts'

export function validateSheets(sheets: Sheet[], p: Product, products: Product[], old?: Product) {
  check(Array.isArray(sheets) && sheets.length <= p.versions.length)
  const versions = new Set<string>()
  const text = (v: unknown) => typeof v === 'string' && v.length <= 10000
  for (const s of sheets) {
    check(
      s &&
        p.versions.includes(s.version) &&
        !versions.has(s.version) &&
        text(s.notes) &&
        Array.isArray(s.specs) &&
        s.specs.length <= 300,
      'Invalid technical sheet',
    )
    versions.add(s.version)
    for (const r of s.specs) {
      check(r && fields.some((f) => f.key === r.key), 'Unknown specification')
      for (const v of [r.label, r.unit, r.source, r.location, r.target, r.reviewed])
        check(v === undefined || text(v))
      check(!r.key.startsWith('Custom') || r.label?.trim(), 'Name the custom field')
      check(!r.unit || r.key === 'Custom number')
      if (numeric(r.key)) {
        check(typeof r.value === 'number' && Number.isFinite(r.value), 'Enter a numeric value')
        check(
          field(r.key).unit === '°C' || r.key === 'Custom number' || r.value >= 0,
          'Use a non-negative measurement',
        )
        check(
          r.upper === undefined || (Number.isFinite(r.upper) && r.upper >= r.value),
          'Maximum must be at least the minimum',
        )
      } else
        check(
          typeof r.value === 'string' && text(r.value) && r.value.trim() && r.upper === undefined,
          'Enter a specification value',
        )
      if (r.pins !== undefined)
        check(
          field(r.key).group === 'Interfaces & pins' &&
            Array.isArray(r.pins) &&
            r.pins.every((pin) => text(pin) && pin.trim()),
        )
      for (const b of [r.optional, r.shared])
        check(
          b === undefined || (typeof b === 'boolean' && field(r.key).group === 'Interfaces & pins'),
        )
      if (r.target)
        check(
          field(r.key).group === 'Dependencies' &&
            r.target !== p.id &&
            products.some((q) => q.id === r.target),
          'Select another catalog component',
        )
      if (r.source) {
        const a = p.attachments.find(
          (a) => a.id === r.source && (!a.scope || a.scope === s.version),
        )
        check(a, 'Update the technical source before removing or moving its attachment')
        const prior = old?.attachments.find((x) => x.id === a.id)
        if (prior && (prior.pin !== a.pin || prior.url !== a.url)) delete r.reviewed
      }
      if (r.reviewed)
        check(
          r.source &&
            r.location?.trim() &&
            /^\d{4}-\d\d-\d\d$/.test(r.reviewed) &&
            Number.isFinite(Date.parse(r.reviewed)) &&
            new Date(r.reviewed).toISOString().slice(0, 10) === r.reviewed,
          'Verified specifications need a source, page or section and review date',
        )
    }
  }
  return sheets
}
