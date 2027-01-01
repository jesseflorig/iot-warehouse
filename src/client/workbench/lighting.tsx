import {
  lightingProfile,
  lightingName,
  partKey,
  supplies,
  type Lighting,
  type Supply,
} from '../../shared/lighting.ts'
import type { Product } from '../../shared/model.ts'
import type { Part } from '../../shared/builds.ts'

type Item = Pick<Part, 'id' | 'version' | 'link' | 'role' | 'lighting' | 'defaults' | 'uid'> & {
  key?: string
}

export function LightingFields({
  items,
  products,
  index,
  change,
}: {
  items: Item[]
  products: Product[]
  index: number
  change: (lighting?: Lighting) => void
}) {
  const item = items[index]
  const profile = (m: Item) => lightingProfile(products.find((p) => p.id === m.id)!, m.version)
  const { dimmer, channels } = profile(item)
  if (!dimmer && !channels.length) return null
  const options = items.flatMap((m, i) => {
    const key = m.key ?? partKey(m)
    return key && profile(m).dimmer ? [{ key, label: lightingName(m, i) }] : []
  })
  const label = (key?: string) =>
    options.find((o) => o.key === key)?.label ?? (key ? 'Unavailable' : 'Unassigned')
  const local = item.lighting
  const inherited = item.link
  return (
    <div className="lighting-fields">
      {dimmer && (
        <label>
          Load power input (VIN)
          <select
            value={local?.supply ?? (inherited ? 'default' : '')}
            onChange={(e) =>
              change(
                e.target.value === 'default'
                  ? undefined
                  : { supply: e.target.value as Supply | '' },
              )
            }
          >
            {inherited && (
              <option value="default">Assembly · {item.defaults?.supply || 'Unassigned'}</option>
            )}
            <option value="">Unassigned</option>
            {supplies.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      )}
      {channels.map((channel) => {
        const value = local?.channels?.[channel]
        return (
          <label key={channel}>
            {channel} input
            <select
              value={value ?? (inherited ? 'default' : '')}
              onChange={(e) => {
                const next = { ...local?.channels }
                if (e.target.value === 'default') delete next[channel]
                else next[channel] = e.target.value
                change(Object.keys(next).length ? { channels: next } : undefined)
              }}
            >
              {inherited && (
                <option value="default">
                  Assembly · {label(item.defaults?.channels?.[channel])}
                </option>
              )}
              <option value="">Unassigned</option>
              {value && !options.some((o) => o.key === value) && (
                <option value={value}>Unavailable · choose another dimmer</option>
              )}
              {options.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        )
      })}
      {!!channels.length && !options.length && <p>Add a PWM dimmer to connect the strip inputs.</p>}
    </div>
  )
}
