import { useState } from 'react'
import { Art, Icon } from '../art/art.tsx'
import {
  baselineName,
  digitalPins,
  hasPart,
  latest,
  newBuild,
  pinConflict,
  stacked,
  type Build,
  type Part,
} from '../../shared/builds.ts'
import type { Product } from '../../shared/model.ts'
import './workbench.css'

type Props = {
  products: Product[]
  builds: Build[]
  save: (draft: Build, remove: boolean) => Promise<void>
}

function Wiring() {
  return (
    <section className="wiring">
      <h2>Factory wiring</h2>
      <p>Polling mode · SJCS closed · SJIRQ open</p>
      <dl>
        <dt>Shared SPI0</dt>
        <dd>SCK GP18 · MOSI GP19 · MISO GP20</dd>
        <dt>Ethernet select</dt>
        <dd>D10 / GP10 reserved</dd>
        <dt>Interrupt</dt>
        <dd>D12 / GP12 unused by the Wing</dd>
        <dt>MAC EEPROM</dt>
        <dd>I²C1 · SDA GP2 · SCL GP3 · 0x50</dd>
        <dt>Power</dt>
        <dd>PoE supplies 5 V to USB · Feather returns 3.3 V to the Wing</dd>
      </dl>
      <p>
        Spare current and signal limits are unknown. Additional components require manual
        compatibility checks.
      </p>
    </section>
  )
}

export function Workbench({ products, builds, save }: Props) {
  const [draft, edit] = useState<Build>()
  const [busy, setBusy] = useState(false)
  const [error, fail] = useState('')
  const find = (id: string) => products.find((p) => p.id === id)
  const available = products.filter((p) => !p.archived).sort((a, b) => a.name.localeCompare(b.name))
  const template = newBuild(true)
  const missing = template.parts.filter((part) => {
    const p = find(part.id)
    return !p || p.archived || !p.versions.includes(part.version)
  })
  async function submit(build: Build, remove = false) {
    if (
      busy ||
      (remove && !confirm('Delete build “' + build.name + '”? Catalog components will be kept.'))
    )
      return
    setBusy(true)
    fail('')
    try {
      await save(build, remove)
      edit(undefined)
    } catch (e) {
      fail((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const message = error && <p role="alert">{error}</p>
  if (!draft)
    return (
      <div className="bench">
        <header>
          <div>
            <h1>Workbench</h1>
            <p>Plan builds with components from your catalog.</p>
          </div>
          <button
            disabled={busy}
            onClick={() => {
              fail('')
              edit(newBuild())
            }}
          >
            <Icon name="plus" />
            Blank build
          </button>
        </header>
        {message}
        <div className="bench-grid">
          <section className="baseline">
            <small>BASELINE TEMPLATE · V1</small>
            <h2>{baselineName}</h2>
            <div className="pair">
              {template.parts.map((part) => (
                <div key={part.id}>
                  <div className="picture">
                    <Art id={part.id} />
                  </div>
                  <strong>{part.id === 'feather' ? 'Feather RP2040' : 'PoE-FeatherWing'}</strong>
                  <p>Revision {part.version}</p>
                </div>
              ))}
            </div>
            <button
              className="primary"
              disabled={!!missing.length || busy}
              onClick={() => {
                fail('')
                edit(template)
              }}
            >
              Use template
            </button>
            {missing.length > 0 && (
              <p>
                Unavailable in the active catalog:{' '}
                {missing.map((p) => p.id + ' revision ' + p.version).join(', ')}
              </p>
            )}
          </section>
          <Wiring />
        </div>
        <h2>Saved builds ({builds.length})</h2>
        {!builds.length && <p>Use the template or start a blank build to save your first plan.</p>}
        {builds.map((b) => (
          <section className="build-row" key={b.id}>
            <div>
              <strong>{b.name}</strong>
              <p>
                {b.parts.map((p) => (find(p.id)?.name ?? p.id) + ' · rev ' + p.version).join(' / ')}
              </p>
            </div>
            <button
              disabled={busy}
              onClick={() => {
                fail('')
                edit(b)
              }}
            >
              Edit build
            </button>
            <button disabled={busy} onClick={() => submit(b, true)}>
              Delete build
            </button>
          </section>
        ))}
      </div>
    )
  const parts = draft.parts
  const host = hasPart(parts, 'feather')
  const conflict = pinConflict(parts)
  function replace(next: Part[]) {
    if (
      !hasPart(next, 'feather') &&
      next.some((p) => p.pin) &&
      !confirm('Changing the Feather host clears manual GPIO assignments. Continue?')
    )
      return
    edit({
      ...draft!,
      parts: hasPart(next, 'feather') ? next : next.map((p) => ({ ...p, pin: '' })),
    })
    fail('')
  }
  return (
    <form
      className="bench"
      onSubmit={(e) => {
        e.preventDefault()
        submit(draft)
      }}
    >
      <header>
        <h1>{draft.id ? 'Edit build' : 'New build'}</h1>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            edit(undefined)
            fail('')
          }}
        >
          Cancel
        </button>
        <button
          className="primary"
          disabled={busy || !!conflict || !parts.length || !draft.name.trim()}
        >
          Save build
        </button>
      </header>
      <div className="bench-grid">
        <section>
          <label>
            Build name
            <input
              required
              value={draft.name}
              onChange={(e) => edit({ ...draft, name: e.target.value })}
            />
          </label>
          <h2>Components ({parts.length})</h2>
          {parts.map((part, i) => {
            const p = find(part.id)!
            const update = (change: Partial<Part>) =>
              replace(parts.map((v, j) => (i === j ? { ...v, ...change } : v)))
            return (
              <div className="build-part" key={i}>
                <strong>
                  {p.name}
                  {p.archived ? ' (archived)' : ''}
                </strong>
                <div className="build-row">
                  <label>
                    Revision
                    <select
                      aria-label={p.name + ' revision'}
                      disabled={p.archived}
                      value={part.version}
                      onChange={(e) => update({ version: e.target.value })}
                    >
                      {p.versions.map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                  {host && !['feather', 'poe'].includes(p.id) && (
                    <label>
                      Exclusive GPIO
                      <select
                        aria-label={p.name + ' GPIO'}
                        value={part.pin}
                        onChange={(e) => update({ pin: e.target.value })}
                      >
                        <option value="">Unassigned</option>
                        {digitalPins.map((pin) => (
                          <option key={pin}>{pin}</option>
                        ))}
                      </select>
                    </label>
                  )}
                  <button
                    type="button"
                    aria-label={'Remove ' + p.name}
                    onClick={() => replace(parts.filter((_, j) => j !== i))}
                  >
                    Remove
                  </button>
                </div>
              </div>
            )
          })}
          <label>
            Add component
            <select
              aria-label="Add component"
              value=""
              onChange={(e) => {
                const p = find(e.target.value)
                if (p) replace([...parts, { id: p.id, version: latest(p), pin: '' }])
              }}
            >
              <option value="" disabled>
                Choose from catalog…
              </option>
              {available.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {latest(p)}
                </option>
              ))}
            </select>
          </label>
          <p>New selections use the last revision added. Saving keeps the revisions shown.</p>
          {conflict && <p role="alert">{conflict}</p>}
          {message}
        </section>
        {stacked(parts) ? (
          <Wiring />
        ) : (
          <section>
            <h2>Wiring</h2>
            <p>
              Factory wiring applies only to the Feather RP2040 and PoE-FeatherWing pair at revision
              1. Other combinations are unverified.
            </p>
          </section>
        )}
      </div>
    </form>
  )
}
