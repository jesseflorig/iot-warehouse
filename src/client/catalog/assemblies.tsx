import { useEffect, useRef, useState, type ReactNode } from 'react'
import { availableMember, type Assembly, type Member } from '../../shared/assemblies.ts'
import { latest } from '../../shared/builds.ts'
import { categories, type Product } from '../../shared/model.ts'
import { Icon } from '../art/art.tsx'
import './assemblies.css'

type Props = {
  products: Product[]
  history: Assembly[]
  query: string
  cover: (p: Product, revision: string) => ReactNode
  save: (a: Assembly) => Promise<void>
  add?: (a: Assembly) => boolean
}

export function Assemblies({ products, history, query, cover, save, add }: Props) {
  const [editing, edit] = useState<Assembly>()
  const [selected, select] = useState<Record<string, number>>({})
  const [notice, notify] = useState('')
  const [added, setAdded] = useState<Record<string, number>>({})
  const find = (m: Member) => products.find((p) => p.id === m.id)
  const term = query.trim().toLowerCase()
  const groups = new Map<string, Assembly[]>()
  for (const a of history) {
    const revisions = groups.get(a.id)
    if (revisions) revisions.push(a)
    else groups.set(a.id, [a])
  }
  const latestOnly = Array.from(groups.values(), (revisions) => revisions[0])
  const results = latestOnly.filter((a) =>
    [a.name, ...a.members.flatMap((m) => [m.role, find(m)?.name, find(m)?.model])]
      .join(' ')
      .toLowerCase()
      .includes(term),
  )
  return (
    <>
      <header>
        <p>
          {add
            ? 'Add a copy to this build, then assign pins in the editor.'
            : 'Open the catalog from a build to add an assembly.'}
        </p>
        <button
          className="primary"
          onClick={() => edit({ id: '', name: '', revision: 0, members: [] })}
        >
          <Icon name="plus" /> New assembly
        </button>
      </header>
      {notice && <p role="status">{notice}</p>}
      {!results.length && <p>{term ? 'No matching assemblies.' : 'No assemblies yet.'}</p>}
      <div className="assemblies">
        {results.map((current) => {
          const revisions = groups.get(current.id)!
          const a = revisions.find((r) => r.revision === selected[current.id]) ?? current
          const key = a.id + ':' + a.revision
          const ready = a.members.every((m) => availableMember(m, products))
          return (
            <section className="assembly" key={a.id}>
              <header>
                <h2>{a.name}</h2>
                <select
                  aria-label={a.name + ' revision'}
                  value={a.revision}
                  disabled={revisions.length === 1}
                  onChange={(e) => select({ ...selected, [a.id]: Number(e.target.value) })}
                >
                  {revisions.map((r) => (
                    <option key={r.revision} value={r.revision}>
                      Revision {r.revision}
                    </option>
                  ))}
                </select>
              </header>
              {a.members.map((m, i) => {
                const p = find(m)
                return (
                  <div className="assembly-member" key={i}>
                    {p && cover(p, m.version)}
                    <div>
                      <strong>{p?.name ?? m.id}</strong>
                      <p>
                        {[
                          m.role,
                          'Rev ' + m.version,
                          m.externalSupply && 'External supply',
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
              <div className="row">
                {add && (
                  <button
                    className="primary"
                    disabled={!ready}
                    onClick={() => {
                      if (add(a)) {
                        notify('')
                        setAdded({ ...added, [key]: (added[key] ?? 0) + 1 })
                      }
                    }}
                  >
                    <Icon name="plus" /> Add to build
                  </button>
                )}
                {!!added[key] && <small role="status">Added ×{added[key]}</small>}
                <button onClick={() => edit(current)} disabled={a !== current}>
                  New revision
                </button>
              </div>
            </section>
          )
        })}
      </div>
      {editing && (
        <AssemblyEditor
          initial={editing}
          products={products}
          close={() => edit(undefined)}
          save={async (next) => {
            await save(next)
            select({})
            notify('Saved ' + next.name + ' · rev ' + (next.revision + 1))
            edit(undefined)
          }}
        />
      )}
    </>
  )
}

function AssemblyEditor({
  initial,
  products,
  save,
  close,
}: Pick<Props, 'products' | 'save'> & {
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
          <h2>{initial.id ? 'New revision · ' + (initial.revision + 1) : 'New assembly'}</h2>
        </header>
        <fieldset disabled={busy}>
          <label>
            Assembly name
            <input required value={name} onChange={(e) => rename(e.target.value)} />
          </label>
          {members.map((m, i) => {
            const p = products.find((p) => p.id === m.id)!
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
                      onChange={(e) => update(i, { version: e.target.value })}
                    >
                      {p.versions.map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                </div>
                {p.category.split(' / ')[0] !== categories[0] && (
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
                set([...members, { id: p.id, version: latest(p), role: '' }])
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
            {initial.id ? 'Save revision' : 'Save assembly'}
          </button>
        </footer>
      </form>
    </dialog>
  )
}
