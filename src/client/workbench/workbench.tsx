import { LightingFields } from './lighting.tsx'
import { useId, useState, type ReactNode } from 'react'
import { Art, Icon } from '../art/art.tsx'
import {
  templates,
  type Template,
  newBuild,
  type Build,
  type Part,
} from '../../shared/builds.ts'
import { plan, pinSummary } from '../../shared/connections.ts'
import { buildOptions } from './build-options.tsx'
import { Wiring } from './wiring.tsx'
import { instanceNames, linkedTo, type Assembly } from '../../shared/assemblies.ts'
import { categories, type Product } from '../../shared/model.ts'
import './workbench.css'

const updatedAt = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

type Props = {
  assemblies: Assembly[]
  draft?: Build
  edit: (next: Build) => void
  replaceParts: (parts: Part[]) => boolean
  openCatalog: () => void
  componentLink: (product: Product, revision: string) => ReactNode
  cover: (product: Product, revision: string) => ReactNode
  buildId: string
  openBuild: (id: string) => void
  products: Product[]
  builds: Build[]
  create: (template?: Template) => Promise<string>
  remove: (draft: Build) => Promise<void>
  status: string
}

function BuildContents({ parts, products, assemblies }: {
  parts: Part[]
  products: Product[]
  assemblies: Assembly[]
}) {
  const counts = new Map<string, number>()
  for (const { id } of parts) counts.set(id, (counts.get(id) ?? 0) + 1)
  return (
    <span>
      {assemblies.map((assembly) => {
        const names = instanceNames(parts, assembly)
        if (!names.length) return null
        return (
          <span className="instance-names" key={assembly.id + ':' + assembly.revision}>
            <strong>{names.join(', ')}</strong> · {assembly.name} · Rev {assembly.revision}
          </span>
        )
      })}
      {Array.from(counts, ([id, count]) => (
        <span className="component-count" key={id}>
          {products.find((p) => p.id === id)?.name ?? id} ×{count}
        </span>
      ))}
    </span>
  )
}

function BuildState({ layout }: { layout: ReturnType<typeof plan> }) {
  const missing = layout.unassigned[0]
  const reason = layout.conflict || (!layout.host
    ? 'Add a development board.'
    : missing
      ? layout.profiles[missing.part].product.name + ' · ' + missing.message
      : 'No known connection conflicts. Review unknown checks before wiring.')
  return <span className="build-state" data-state={layout.state} title={reason}>{layout.state}</span>
}

function EditableName({ label, value, onSave }: {
  label: string
  value: string
  onSave: (name: string) => void
}) {
  const [name, setName] = useState<string>()
  if (name === undefined)
    return (
      <div className="editable-name">
        <strong>{value}</strong>
        <button aria-label={'Edit ' + label.toLowerCase()} onClick={() => setName(value)}>
          <Icon name="edit" />
        </button>
      </div>
    )
  return (
    <form className="editable-name" onSubmit={(event) => {
      event.preventDefault()
      if (!name.trim()) return
      if (name.trim() !== value) onSave(name.trim())
      setName(undefined)
    }}>
      <input autoFocus required aria-label={label} value={name}
        onFocus={(event) => event.target.select()}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setName(undefined)
        }} />
      <button type="button" onClick={() => setName(undefined)}>Cancel</button>
      <button className="primary" disabled={!name.trim()}>Save</button>
    </form>
  )
}

function OptionInfo({ label, children }: { label: string; children: ReactNode }) {
  const id = useId()
  const [open, show] = useState(false)
  return (
    <span className="option-info" onMouseEnter={() => show(true)} onMouseLeave={() => show(false)}>
      <button
        type="button"
        aria-label={label}
        aria-describedby={id}
        onFocus={() => show(true)}
        onClick={() => show(true)}
        onBlur={() => show(false)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') show(false)
        }}
      >
        <Icon name="info" />
      </button>
      <span role="tooltip" id={id} hidden={!open}>
        {children}
      </span>
    </span>
  )
}

function InterruptInfo({ gpio }: { gpio?: string }) {
  return (
    <OptionInfo label="About the D12 interrupt">
      Check to reserve D12{gpio && ' (' + gpio + ')'} for Ethernet interrupts if the SJIRQ jumper is
      bridged. Leave unchecked for default polling with SJIRQ open.
    </OptionInfo>
  )
}

export function Workbench({
  cover, componentLink, products, builds, create, remove, status, buildId, openBuild,
  draft, edit, replaceParts, openCatalog, assemblies,
}: Props) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const [busy, setBusy] = useState(false)
  const [error, fail] = useState('')
  const find = (id: string) => products.find((p) => p.id === id)
  const [selected, select] = useState<Template>('Baseline')
  const template = newBuild(selected)
  const board = templates[selected]
  const missing = template.parts.filter((part) => {
    const p = find(part.id)
    return !p || p.archived || !p.versions.includes(part.version)
  })
  const overview = !draft && !missing.length ? plan(template.parts, products) : undefined
  const power = overview?.profiles[1].rows.find((r) => r.key === 'Output power' && r.reviewed)
  const flash = overview?.host?.rows.find((r) => r.key === 'Flash' && r.reviewed)
  function boardCover(build: Build) {
    for (const part of build.parts) {
      const product = find(part.id)
      if (product?.category.split(' / ')[0] === categories[0]) return cover(product, part.version)
    }
    return null
  }
  async function start(template?: Template) {
    if (busy) return
    setBusy(true)
    fail('')
    try {
      openBuild(await create(template))
    } catch (e) {
      fail((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  async function deleteBuild(build: Build) {
    if (
      busy ||
      !confirm('Delete build “' + build.name + '”? Catalog components will be kept.')
    )
      return
    setBusy(true)
    fail('')
    try {
      await remove(build)
    } catch (e) {
      fail((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const message = error && <p role="alert">{error}</p>
  if (buildId && !draft)
    return (
      <div className="bench">
        <h1>Build Editor</h1>
        <p role="alert">This build or template is unavailable in this workspace.</p>
        <button onClick={() => openBuild('')}>Back to Workbench</button>
      </div>
    )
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
            onClick={() => start()}
          >
            <Icon name="plus" />
            New build
          </button>
        </header>
        {message}
        <div className="bench-grid">
          <section className="baseline">
            <div className="template-options" role="group" aria-label="Build template">
              {(Object.keys(templates) as Template[]).map((key) => (
                <button key={key} aria-pressed={selected === key} onClick={() => select(key)}>
                  {key}
                </button>
              ))}
            </div>
            <div className="template-info">
              <small>{selected.toUpperCase()} TEMPLATE · V1</small>
              <h2>{board.name} + PoE</h2>
              <dl className="template-specs">
                <dt>Compute</dt>
                <dd>RP2040 · Dual-core Cortex-M0+</dd>
                <dt>Memory</dt>
                <dd>
                  <a href={board.source} target="_blank" rel="noreferrer">
                    264 KB RAM · {flash?.value ?? board.flash} MB flash
                  </a>
                </dd>
                <dt>PoE</dt>
                <dd>W5500 Ethernet{power ? ' · ' + power.value + ' W output' : ''}</dd>
              </dl>
              <button
                className="primary"
                disabled={!!missing.length || busy}
                onClick={() => start(selected)}
              >
                <Icon name="plus" />
                New {selected} build
              </button>
              {missing.length > 0 && (
                <p>
                  Unavailable in the active catalog:{' '}
                  {missing.map((p) => p.id + ' revision ' + p.version).join(', ')}
                </p>
              )}
            </div>
            <div className="pair">
              {template.parts.map((part) => (
                <div key={part.id}>
                  <div className="picture">
                    <Art id={part.id} />
                  </div>
                  <strong>{part.id === board.host ? board.name : 'PoE FeatherWing'}</strong>
                  <p>Revision {part.version}</p>
                </div>
              ))}
            </div>
            {overview && (
              <>
                <h3 className="pin-heading" id="pin-summary-title">
                  Pin summary
                </h3>
                <dl className="pin-summary" aria-labelledby="pin-summary-title">
                  {overview.resources.length ? (
                    pinSummary(overview.resources).map(({ state, count, detail }) => (
                      <div key={state} data-state={state}>
                        <dt>
                          <strong>{count}</strong> {state}
                        </dt>
                        <dd>{detail || 'None'}</dd>
                      </div>
                    ))
                  ) : (
                    <div>Pin mapping unavailable</div>
                  )}
                </dl>
              </>
            )}
          </section>
        </div>
        <h2>Saved builds ({builds.length})</h2>
        {!builds.length && <p>Use the template or start a blank build to save your first plan.</p>}
        {builds.map((b) => (
          <div className="saved-build" key={b.id}>
            <button
              className="build-card"
              aria-label={'Edit build ' + b.name}
              disabled={busy}
              onClick={() => {
                fail('')
                openBuild(b.id)
              }}
            >
              {boardCover(b)}
              <span className="build-summary">
                <strong>{b.name}</strong>
                <BuildState layout={plan(b.parts, products)} />
                <time dateTime={new Date(b.stamp).toISOString()}>
                  Last updated {updatedAt.format(b.stamp)}
                </time>
              </span>
              <BuildContents parts={b.parts} products={products} assemblies={assemblies} />
            </button>
            <button
              className="delete-build"
              aria-label={'Delete build ' + b.name}
              title="Delete build"
              disabled={busy}
              onClick={() => deleteBuild(b)}
            >
              <Icon name="trash" />
            </button>
          </div>
        ))}
      </div>
    )
  const parts = draft.parts
  const layout = plan(parts, products)
  const { host, digital, conflict } = layout
  function replace(next: Part[]) {
    if (replaceParts(next)) fail('')
  }
  return (
    <div className="bench">
      <header>
        <h1>Build Editor</h1>
        <BuildState layout={layout} />
        <small role="status">{status}</small>
        <button disabled={status === 'Saving…'} onClick={() => openBuild('')}>
          Back to Workbench
        </button>
      </header>
      <div className="bench-grid">
        <section>
          <EditableName label="Build name" value={draft.name || 'Untitled build'}
            onSave={(name) => edit({ ...draft, name })} />
          <h2>Components ({parts.length})</h2>
          {parts.map((part, i) => {
            const p = find(part.id)!
            const link = part.link
            const groupStart = link && link.instance !== parts[i - 1]?.link?.instance
            const folded = !!link && !!collapsed[link.instance]
            if (folded && !groupStart) return null
            const profile = layout.profiles[i]
            const { optional, addressable, gpio, externalSupply } = buildOptions(profile)
            const current = layout.resources.find((r) => r.gpio === part.pin)
            const choices = gpio || profile.lighting.dimmer
              ? digital.filter((pin) =>
                  layout.free.includes(pin) ||
                  (pin === part.pin && current?.reviewed &&
                    current.uses.length === 1 && current.uses[0].part === i),
                )
              : []
            const update = (change: Partial<Part>) =>
              replace(parts.map((v, j) => (i === j ? { ...v, ...change } : v)))
            return (
              <div className="build-part" key={i}>
                {groupStart && (
                  <div className="instance-heading">
                    <button
                      type="button"
                      className="assembly-toggle"
                      aria-expanded={!folded}
                      aria-label={(folded ? 'Expand' : 'Collapse') + ' assembly ' + link.name}
                      onClick={() => setCollapsed((prev) => ({
                        ...prev, [link.instance]: !prev[link.instance],
                      }))}
                    >
                      <Icon name="chevron" />
                    </button>
                    <EditableName key={link.instance} label="Name in build" value={link.name}
                      onSave={(name) => edit({
                        ...draft, parts: parts.map((v) => v.link?.instance === link.instance
                          ? { ...v, link: { ...v.link, name } } : v),
                      })} />
                    <button type="button" aria-label={'Remove assembly ' + link.name}
                      title="Remove assembly from build"
                      onClick={() => replace(parts.filter((v) => v.link?.instance !== link.instance))}>
                      <Icon name="close" />
                    </button>
                    <small>{assemblies.find((a) => linkedTo(link,a))?.name} · Revision {link.revision}</small>
                  </div>
                )}
                {!folded && (<>
                <div className="part-heading">
                  {cover(p, part.version)}
                  <div>
                    <strong>
                      {componentLink(p, part.version)} · #{i + 1}
                      {p.archived ? ' (archived)' : ''}
                    </strong>
                    {part.role && <p className="part-role">{part.role}</p>}
                    <label className="part-revision">
                      Revision
                      <select
                        aria-label={p.name + ' revision'}
                        disabled={!!link || p.archived || p.versions.length === 1}
                        value={part.version}
                        onChange={(e) =>
                          update({
                            version: e.target.value,
                            lighting: undefined,
                            address: undefined,
                            optionalPins: undefined,
                          })
                        }
                      >
                        {p.versions.map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  {!link && <button
                    type="button"
                    className="remove-part"
                    title={'Remove ' + p.name}
                    aria-label={'Remove ' + p.name}
                    onClick={() => replace(parts.filter((_, j) => j !== i))}
                  >
                    <Icon name="close" />
                  </button>}
                </div>
                <div className="build-row">
                  {addressable && profile.addresses.length > 1 && (
                    <label>
                      I²C address
                      <select
                        aria-label={p.name + ' address'}
                        value={part.address ?? profile.addresses[0]}
                        onChange={(e) => update({ address: e.target.value })}
                      >
                        {profile.addresses.map((a) => (
                          <option key={a}>{a}</option>
                        ))}
                      </select>
                    </label>
                  )}
                  {(profile.lighting.dimmer || part.pin || (host && digital.length > 0 && gpio)) && (
                    <label>
                      {profile.lighting.dimmer ? 'PWM signal input (PWM/CTRL)' : 'Exclusive GPIO'}
                      <select
                        aria-label={profile.lighting.dimmer ? 'PWM signal input' : p.name + ' GPIO'}
                        disabled={!choices.length && !part.pin}
                        value={part.pin}
                        onChange={(e) => update({ pin: e.target.value })}
                      >
                        <option value="">
                          {part.pin || choices.length ? 'Unassigned' : host ? 'No available pins' : 'Add a development board'}
                        </option>
                        {part.pin && !choices.includes(part.pin) && (
                          <option hidden disabled value={part.pin}>{part.pin} · unavailable</option>
                        )}
                        {choices.map((pin) => (
                          <option key={pin} value={pin}>
                            {profile.lighting.dimmer && host
                              ? host.digital.find((p) => p.gpio === pin)?.label + ' / '
                              : ''}
                            {pin}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
                <LightingFields items={parts} products={products} index={i}
                  change={(lighting) => update({ lighting })} />
                {externalSupply && (layout.rail || part.externalSupply) && (
                  <div className="build-option">
                    <label className="inline">
                      <input
                        type="checkbox"
                        disabled={!!link}
                        checked={part.externalSupply ?? false}
                        onChange={(e) => update({ externalSupply: e.target.checked })}
                      />
                      External supply
                    </label>
                    <OptionInfo label={'About external supply for ' + p.name}>
                      {p.id === 'poe'
                        ? 'Leave unchecked if the host supplies 3.3 V to the Wing’s logic.'
                        : 'Check if a separate source powers this component.'}{' '}
                      When checked, supply voltage is unknown. Signal voltage checks still apply.
                    </OptionInfo>
                  </div>
                )}
                {optional.map(({ label, source }) => (
                  <div className="build-option" key={label}>
                    <label className="inline">
                      <input
                        type="checkbox"
                        checked={part.optionalPins?.includes(label) ?? false}
                        onChange={(e) =>
                          update({
                            optionalPins: e.target.checked
                              ? [...(part.optionalPins ?? []), label]
                              : (part.optionalPins ?? []).filter((x) => x !== label),
                          })
                        }
                      />
                      Use {label} · {source.value}
                    </label>
                    {p.id === 'poe' && label === 'D12' && source.location === 'SJIRQ' && (
                      <InterruptInfo
                        gpio={host?.digital.find((pin) => pin.label === label)?.gpio}
                      />
                    )}
                  </div>
                ))}
                {part.address && (!addressable || !profile.addresses.includes(part.address)) && (
                  <button type="button" onClick={() => update({ address: undefined })}>
                    Clear unavailable address {part.address}
                  </button>
                )}
                {part.optionalPins?.some((pin) => !optional.some((f) => f.label === pin)) && (
                  <button type="button" onClick={() => update({ optionalPins: undefined })}>
                    Clear unavailable optional pins
                  </button>
                )}
                </>)}
              </div>
            )
          })}
          <button type="button" onClick={openCatalog} disabled={busy}>
            <Icon name="plus" />
            Add component from catalog
          </button>
          {conflict && <p role="alert">{conflict}</p>}
          {message}
        </section>
        <Wiring layout={layout} />
      </div>
    </div>
  )
}
