import { LightingFields } from '../workbench/lighting.tsx'
import { lightingProfile, lightingChecks, lightingName } from '../../shared/lighting.ts'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  availableMember,
  instanceNames,
  linkedTo,
  type Assembly,
  type Member,
} from '../../shared/assemblies.ts'
import { connections } from '../../shared/connections.ts'
import { latest, type Build } from '../../shared/builds.ts'
import { categories, type Product } from '../../shared/model.ts'
import { Icon } from '../art/art.tsx'
import './assemblies.css'

type Props = {
  products: Product[]
  assemblies: Assembly[]
  query: string
  clearQuery: () => void
  cover: (p: Product, revision: string) => ReactNode
  builds: Build[]
  draft?: Build
  save: (a: Assembly, fork: boolean) => Promise<Assembly>
  add?: (a: Assembly, name: string) => boolean
}

export function Assemblies({
  products,
  assemblies,
  builds,
  draft,
  query,
  clearQuery,
  cover,
  save,
  add,
}: Props) {
  const [editing, edit] = useState<Assembly>()
  const [fork, setFork] = useState(false)
  const [selected, select] = useState<Record<string, number>>({})
  const [names, rename] = useState<Record<string, string>>({})
  const [notice, notify] = useState('')
  const find = (m: Member) => products.find((p) => p.id === m.id)
  const term = query.trim().toLowerCase()
  const groups = new Map<string, Assembly[]>()
  for (const a of assemblies) {
    const revisions = groups.get(a.id) ?? []
    revisions.push(a)
    groups.set(a.id, revisions)
  }
  function matches(a: Assembly) {
    const uses = builds.flatMap((b) => instanceNames(b.parts, a))
    return [a.name, ...uses, ...instanceNames(draft?.parts ?? [], a), ...a.members.flatMap((m) => [m.role, find(m)?.name, find(m)?.model])]
      .join(' ')
      .toLowerCase()
      .includes(term)
  }
  const results = Array.from(groups.values()).flatMap((revisions) => {
    revisions.sort((a, b) => b.revision - a.revision)
    const match = revisions.find(matches)
    if (!match) return []
    return [revisions.find((a) => a.revision === selected[a.id] && matches(a)) ?? match]
  })
  return (
    <>
      <header>
        <p>
          {add
            ? 'Choose a revision and name its use in this build.'
            : 'Open the catalog from a build to add an assembly.'}
        </p>
        <button
          className="primary"
          onClick={() => {
            setFork(false)
            edit({ id: '', name: '', stamp: 0, revision: 0, members: [] })
          }}
        >
          <Icon name="plus" /> New assembly
        </button>
      </header>
      {notice && <p role="status">{notice}</p>}
      {!results.length && <p>{term ? 'No matching assemblies.' : 'No assemblies yet.'}</p>}
      <div className="assemblies">
        {results.map((a) => {
          const key = a.id + ':' + a.revision
          const revisions = groups.get(a.id)!
          const assigned = instanceNames(draft?.parts ?? [], a)
          const uses = builds.filter(
            (b) => b.id !== draft?.id && b.parts.some((p) => linkedTo(p.link, a)),
          )
          const ready = a.members.every((m) => availableMember(m, products))
          return (
            <section className="assembly" key={a.id}>
              <header>
                <h2>{a.name}</h2>
                <select
                  aria-label={a.name + ' revision'}
                  value={a.revision}
                  disabled={revisions.length === 1}
                  onChange={(e) => {
                    select({ ...selected, [a.id]: Number(e.target.value) })
                    if (query) clearQuery()
                  }}
                >
                  {revisions.map((r) => (
                    <option key={r.revision} value={r.revision}>
                      Revision {r.revision}
                      {r === revisions[0] ? ' · Default' : ''}
                    </option>
                  ))}
                </select>
              </header>
              <div className="row assembly-actions">
                <button
                  onClick={() => {
                    setFork(false)
                    edit(a)
                  }}
                >
                  <Icon name="edit" /> Edit revision
                </button>
                <button
                  onClick={() => {
                    setFork(true)
                    edit(a)
                  }}
                >
                  <Icon name="plus" /> New revision
                </button>
              </div>
              {uses.map((b) => (
                <p key={b.id}>
                  {b.name} · {instanceNames(b.parts, a).join(', ')}
                </p>
              ))}
              {a.members.map((m, i) => {
                const p = find(m)
                const device = p && lightingProfile(p, m.version)
                return (
                  <div className="assembly-member" key={i}>
                    {p && cover(p, m.version)}
                    <div>
                      <strong>{p?.name ?? m.id}</strong>
                      <p>
                        {[
                          m.role,
                          'Rev ' + m.version,
                          device?.dimmer
                            ? m.lighting?.supply || 'Supply unassigned'
                            : device?.channels.length
                              ? !Object.values(m.lighting?.channels ?? {}).some(Boolean) &&
                                'Inputs unassigned'
                              : m.externalSupply && 'External supply',
                          ...Object.entries(m.lighting?.channels ?? {}).flatMap(
                            ([channel, target]) => {
                              const index = a.members.findIndex((d) => d.key === target)
                              return index < 0
                                ? []
                                : [lightingName(a.members[index], index) + ' → ' + channel + ' input']
                            },
                          ),
                          !availableMember(m, products) && 'Unavailable',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                  </div>
                )
              })}
              {!ready && <p role="alert">Restore or replace unavailable members before adding.</p>}
              {add && (
                <div className="row assembly-add">
                  <label>
                    Name in build
                    <input
                      value={names[key] ?? ''}
                      placeholder="e.g. Galley lighting"
                      onChange={(e) => rename({ ...names, [key]: e.target.value })}
                    />
                  </label>
                  <button
                    className="primary"
                    disabled={!ready}
                    onClick={() => {
                      if (add(a, names[key]?.trim() || a.name)) {
                        rename({ ...names, [key]: '' })
                        notify('')
                      }
                    }}
                  >
                    <Icon name="plus" /> Add to build
                  </button>
                  {assigned.length > 0 && (
                    <small role="status">Added ×{assigned.length} · {assigned.join(', ')}</small>
                  )}
                </div>
              )}
            </section>
          )
        })}
      </div>
      {editing && (
        <AssemblyEditor
          initial={editing}
          fork={fork}
          affected={builds
            .filter((b) => b.parts.some((p) => linkedTo(p.link, editing)))
            .map((b) => b.name)}
          products={products}
          close={() => edit(undefined)}
          save={async (next) => {
            const saved = await save(next, fork)
            select({ ...selected, [saved.id]: saved.revision })
            notify('Saved ' + next.name.trim())
            edit(undefined)
          }}
        />
      )}
    </>
  )
}

function AssemblyEditor({
  initial,
  fork,
  affected,
  products,
  save,
  close,
}: Pick<Props, 'products'> & {
  fork: boolean
  affected: string[]
  save: (a: Assembly) => Promise<void>
  initial: Assembly
  close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  const [name, rename] = useState(initial.name)
  const [members, set] = useState(initial.members)
  const [busy, wait] = useState(false)
  const [error, fail] = useState('')
  const powerChecks = lightingChecks(
    members.map((m) => ({ ...m, uid: m.key, pin: '' })),
    members.map((m) => connections(products.find((p) => p.id === m.id)!, m.version)),
  )
  const choices = products.filter((p) => !p.archived).sort((a, b) => a.name.localeCompare(b.name))
  const update = (i: number, change: Partial<Member>) =>
    set(members.map((m, j) => (j === i ? { ...m, ...change } : m)))
  return (
    <dialog ref={dialog} aria-label="Assembly editor" onCancel={close}>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          wait(true)
          try {
            await save({ ...initial, name, members })
          } catch (e) {
            fail((e as Error).message)
            wait(false)
          }
        }}
      >
        <header>
          <h2>
            {fork
              ? 'New revision'
              : initial.id
                ? 'Edit revision ' + initial.revision
                : 'New assembly'}
          </h2>
        </header>
        <fieldset disabled={busy}>
          {initial.id && (
            <p>
              {fork
                ? 'Existing builds will stay on their current revision.'
                : affected.length
                  ? 'Saving updates this revision in ' + affected.join(', ') + '.'
                  : 'No saved builds use this revision.'}
            </p>
          )}
          <label>
            Assembly name
            <input required value={name} onChange={(e) => rename(e.target.value)} />
          </label>
          {members.map((m, i) => {
            const p = products.find((p) => p.id === m.id)!
            const { dimmer, channels } = lightingProfile(p, m.version)
            return (
              <div key={i} className="assembly-edit">
                <div className="row">
                  <strong>
                    {p.name}
                    {p.archived && ' (archived)'}
                  </strong>
                  <button
                    type="button"
                    aria-label={'Remove ' + p.name + ' ' + (i + 1)}
                    onClick={() => set(members.filter((_, j) => j !== i))}
                  >
                    <Icon name="close" />
                  </button>
                </div>
                <div className="row">
                  <label>
                    Role
                    <input
                      value={m.role}
                      placeholder="Optional"
                      onChange={(e) => update(i, { role: e.target.value })}
                    />
                  </label>
                  <label>
                    Revision
                    <select
                      value={m.version}
                      disabled={p.versions.length === 1}
                      onChange={(e) => update(i, { version: e.target.value, lighting: undefined })}
                    >
                      {p.versions.map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <LightingFields
                  items={members}
                  products={products}
                  index={i}
                  change={(lighting) => update(i, { lighting, externalSupply: true })}
                />
                {powerChecks
                  .filter((c) => c.part === i)
                  .map((c, j) => (
                    <div className="check-line" key={j}>
                      <span data-result={c.result}>{c.result}</span>
                      <p>{c.message}</p>
                    </div>
                  ))}
                {!dimmer && !channels.length && p.category.split(' / ')[0] !== categories[0] && (
                  <label className="inline">
                    <input
                      type="checkbox"
                      checked={!!m.externalSupply}
                      onChange={(e) => update(i, { externalSupply: e.target.checked })}
                    />
                    External supply
                  </label>
                )}
              </div>
            )
          })}
          <label>
            Add component
            <select
              value=""
              onChange={(e) => {
                const p = choices.find((p) => p.id === e.target.value)!
                set([
                  ...members,
                  { key: crypto.randomUUID(), id: p.id, version: latest(p), role: '' },
                ])
              }}
            >
              <option value="" disabled>
                Choose from catalog…
              </option>
              {choices.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        </fieldset>
        {error && <p role="alert">{error}</p>}
        <footer>
          <button type="button" disabled={busy} onClick={close}>
            Cancel
          </button>
          <button className="primary" disabled={busy || !name.trim() || !members.length}>
            {fork ? 'Create revision' : initial.id ? 'Save revision' : 'Save assembly'}
          </button>
        </footer>
      </form>
    </dialog>
  )
}
