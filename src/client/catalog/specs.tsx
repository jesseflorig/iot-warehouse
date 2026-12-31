import { useState } from 'react'
import { visible, type Product } from '../../shared/model.ts'
import {
  groups,
  fields,
  field,
  numeric,
  formatted,
  sheet,
  status,
  type Spec,
  type Key,
  type Sheet,
} from '../../shared/technical.ts'
import './specs.css'

type Props = { p: Product; version: string; products: Product[] }
const label = (r: Spec) => r.label || r.key
export function Specs({
  p,
  version,
  products,
  edit,
  show,
  open,
}: Props & { edit: () => void; show: (p: Product) => void; open: (hash: string) => void }) {
  const { specs, notes } = sheet(p, version)
  const count = specs.filter((r) => r.reviewed).length
  return (
    <section className="specs">
      <header>
        <div>
          <h2>Technical specifications</h2>
          <small>
            Version {version} · {status(specs)}
            {specs.length > 0 && ' · ' + count + ' of ' + specs.length + ' source-checked'}
            {specs.length > 0 && ' · Expand a row for sources'}
          </small>
        </div>
        {!p.archived && (
          <button onClick={edit}>
            {specs.length || notes ? 'Edit specifications' : 'Add specifications'}
          </button>
        )}
      </header>
      <div className="spec-grid">
        {Object.entries(groups).map(([group, keys]) => {
          const rows = specs.filter((r) => Object.hasOwn(keys, r.key))
          if (!rows.length) return null
          return (
            <section className="spec-panel" key={group}>
              <h3>{group}</h3>
              {rows.map((r, i) => {
                const a = p.attachments.find((a) => a.id === r.source)
                const target = products.find((x) => x.id === r.target)
                return (
                  <details key={i} className="spec-row">
                    <summary>
                      <span>{label(r)}</span>
                      <strong>
                        {formatted(r)}
                        {r.pins?.length ? <small>{r.pins.join(' · ')}</small> : null}
                        {(r.shared || r.optional) && (
                          <small>
                            {[r.shared ? 'Shared bus' : '', r.optional ? 'Optional' : '']
                              .filter(Boolean)
                              .join(' · ')}
                          </small>
                        )}
                        {target && <small>{target.name}</small>}
                      </strong>
                      <span
                        className={r.reviewed ? 'checked' : ''}
                        title={r.reviewed ? 'Verified' : 'Unverified'}
                        aria-label={r.reviewed ? 'Verified' : 'Unverified'}
                      >
                        {r.reviewed ? '✓' : '○'}
                      </span>
                    </summary>
                    <div className="evidence">
                      <small>
                        {r.reviewed ? 'Verified · ' + r.reviewed : 'Unverified'}
                        {r.location && ' · ' + r.location}
                      </small>
                      {a?.url ? (
                        <a href={a.url} target="_blank" rel="noreferrer">
                          {a.title} ↗
                        </a>
                      ) : (
                        !a && <small>No source linked</small>
                      )}
                      {a?.pin && <button onClick={() => open(a.pin)}>Open {a.title}</button>}
                      {target && <button onClick={() => show(target)}>View {target.name} →</button>}
                    </div>
                  </details>
                )
              })}
            </section>
          )
        })}
      </div>
      {notes && (
        <section className="spec-panel notes">
          <h3>Technical notes</h3>
          <p>{notes}</p>
        </section>
      )}
    </section>
  )
}

export function SpecEditor({
  p,
  products,
  version,
  change,
}: Props & { change: (delta: Partial<Product>) => void }) {
  const [expanded, expand] = useState(-1)
  const current = sheet(p, version)
  const { specs } = current
  function save(delta: Partial<Sheet>) {
    change({
      technical: [
        ...(p.technical ?? []).filter((s) => s.version !== version),
        { ...current, ...delta },
      ],
    })
  }
  const docs = visible(p, version)
  return (
    <div className="spec-editor">
      <p>
        Version {version} · {status(specs)}. Expand a row to edit its value and source.
      </p>
      {specs.map((r, i) => {
        const f = field(r.key)
        const update = (patch: Partial<Spec>, replace = false) =>
          save({
            specs: specs.map((item, j) =>
              i === j
                ? ({ ...(replace ? {} : item), reviewed: undefined, ...patch } as Spec)
                : item,
            ),
          })
        return (
          <details
            key={i + '-' + specs.length}
            open={i === expanded}
            onToggle={(e) => {
              if (e.currentTarget.open) expand(i)
              else expand((old) => (old === i ? -1 : old))
            }}
            className="spec-edit"
          >
            <summary>
              {label(r)} · {r.value === '' ? 'Add value' : formatted(r)} {r.reviewed ? '✓' : ''}
            </summary>
            <label>
              Specification
              <select
                value={r.key}
                onChange={(e) => update({ key: e.target.value as Key, value: '' }, true)}
              >
                {Object.entries(groups).map(([name, entries]) => (
                  <optgroup key={name} label={name}>
                    {Object.keys(entries).map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            {r.key.startsWith('Custom') && (
              <label>
                Field name
                <input value={r.label || ''} onChange={(e) => update({ label: e.target.value })} />
              </label>
            )}
            {r.key === 'Custom number' && (
              <label>
                Unit
                <input value={r.unit || ''} onChange={(e) => update({ unit: e.target.value })} />
              </label>
            )}
            {numeric(r.key) ? (
              <div className="fields">
                <label>
                  Value or minimum {f.unit}
                  <input
                    type="number"
                    step="any"
                    value={r.value}
                    onChange={(e) =>
                      update({ value: e.target.value === '' ? '' : e.target.valueAsNumber })
                    }
                  />
                </label>
                <label>
                  Maximum {f.unit} (optional)
                  <input
                    type="number"
                    step="any"
                    value={r.upper ?? ''}
                    onChange={(e) =>
                      update({ upper: e.target.value === '' ? undefined : e.target.valueAsNumber })
                    }
                  />
                </label>
              </div>
            ) : (
              <label>
                Value
                <input value={r.value} onChange={(e) => update({ value: e.target.value })} />
                {r.key === 'I²C address' && (
                  <small>Enter one address (0x50) or choices (0x23 or 0x5C).</small>
                )}
              </label>
            )}
            {f.group === 'Interfaces & pins' && (
              <>
                <label>
                  Signal pins (comma separated)
                  <input
                    placeholder={r.key === 'Pin mapping' ? 'D4 GP6, D10 GP10' : 'SDA, SCL'}
                    value={r.pins?.join(',') || ''}
                    onChange={(e) => update({ pins: e.target.value.split(',') })}
                    onBlur={() => {
                      if (r.pins)
                        update({
                          pins: r.pins.map((v) => v.trim()).filter(Boolean),
                          reviewed: r.reviewed,
                        })
                    }}
                  />
                </label>
                <div className="row">
                  <label className="inline">
                    <input
                      type="checkbox"
                      checked={!!r.shared}
                      onChange={(e) => update({ shared: e.target.checked })}
                    />
                    Shared bus
                  </label>
                  <label className="inline">
                    <input
                      type="checkbox"
                      checked={!!r.optional}
                      onChange={(e) => update({ optional: e.target.checked })}
                    />
                    Optional interface
                  </label>
                </div>
              </>
            )}
            {f.group === 'Dependencies' && (
              <label>
                Linked component
                <select value={r.target || ''} onChange={(e) => update({ target: e.target.value })}>
                  <option value="">No specific component</option>
                  {products
                    .filter((x) => x.id !== p.id && (!x.archived || x.id === r.target))
                    .map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                </select>
              </label>
            )}
            <div className="fields">
              <label>
                Source
                <select
                  value={r.source || ''}
                  onChange={(e) => update({ source: e.target.value, location: '' })}
                >
                  <option value="">No source</option>
                  {docs.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Page or section
                <input
                  value={r.location || ''}
                  onChange={(e) => update({ location: e.target.value })}
                />
              </label>
            </div>
            <div className="row">
              <label className="inline">
                <input
                  type="checkbox"
                  checked={!!r.reviewed}
                  disabled={!r.source || !r.location?.trim()}
                  onChange={(e) =>
                    update({
                      reviewed: e.target.checked
                        ? new Date().toISOString().slice(0, 10)
                        : undefined,
                    })
                  }
                />
                Verified {r.reviewed}
              </label>
              <button
                type="button"
                onClick={() => save({ specs: specs.filter((_, j) => j !== i) })}
              >
                Remove field
              </button>
            </div>
          </details>
        )
      })}
      <label>
        Add specification
        <select
          value=""
          onChange={(e) => {
            expand(specs.length)
            save({ specs: [...specs, { key: e.target.value as Key, value: '' }] })
          }}
        >
          <option value="" disabled>
            Choose a field…
          </option>
          {Object.keys(groups).map((g) => (
            <optgroup key={g} label={g}>
              {fields
                .filter((f) => f.group === g)
                .map((f) => (
                  <option key={f.key}>{f.key}</option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
      <label>
        Technical notes
        <textarea
          rows={3}
          value={current.notes}
          onChange={(e) => save({ notes: e.target.value })}
        />
      </label>
    </div>
  )
}
