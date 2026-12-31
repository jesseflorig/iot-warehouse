import { SpecEditor } from './specs.tsx'
import { useEffect, useRef, useState } from 'react'
import { attachment, categories, imageTypes, maxFile, similar } from '../../shared/model.ts'
import type { Attachment, Catalog, Product } from '../../shared/model.ts'
import { Icon } from '../art/art.tsx'

type Props = Catalog & {
  initial: Product
  version: string
  section: string
  close: () => void
  commit: (p: Product, again: boolean) => Promise<void>
  show: (p: Product, add: boolean) => void
}
async function encode(file: File) {
  if (!file.size || file.size > maxFile) throw Error('Choose files up to 16 MiB each.')
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.onerror = () => reject(new Error('Cannot read file'))
    reader.readAsDataURL(file)
  })
}
export function Editor({
  initial,
  version,
  section,
  products,
  versions,
  close,
  commit,
  show,
}: Props) {
  const [p, set] = useState(initial)
  const [error, fail] = useState('')
  const [busy, wait] = useState(false)
  const [newVersion, setNewVersion] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const files = useRef<HTMLDetailsElement>(null)
  const adding = !p.id
  const attaching = adding || section === 'Attachments'
  const dirty = p !== initial || !!newVersion
  const matches = adding ? products.filter((b) => similar(p, b)) : []
  const types = [...new Set([...categories, ...products.map((x) => x.category)])]
  function cancel() {
    if (!busy && (!dirty || window.confirm('Discard unsaved changes?'))) close()
  }
  useEffect(() => {
    dialog.current?.showModal()
    function unload(e: BeforeUnloadEvent) {
      if (dirty) e.preventDefault()
    }
    window.addEventListener('beforeunload', unload)
    return () => window.removeEventListener('beforeunload', unload)
  }, [dirty])
  function change(delta: Partial<Product>) {
    set((old) => ({ ...old, ...delta }))
  }
  function update(id: string, delta: Partial<Attachment>) {
    set((old) => ({
      ...old,
      attachments: old.attachments.map((a) =>
        a.id === id ? { ...a, ...delta } : delta.cover ? { ...a, cover: false } : a,
      ),
    }))
  }
  async function upload(list: FileList, existing?: Attachment) {
    const incoming = Array.from(list)
    if (!incoming.length) return
    wait(true)
    fail('')
    try {
      if (existing) update(existing.id, { data: await encode(incoming[0]), download: false })
      else {
        const records = await Promise.all(
          incoming.map(async (file) => ({
            ...attachment(version, '', file.name),
            kind: file.type.startsWith('image/') ? 'Product photo' : 'Document',
            data: await encode(file),
          })),
        )
        set((old) => ({ ...old, attachments: [...old.attachments, ...records] }))
      }
      if (files.current) files.current.open = true
    } catch (e) {
      fail(String(e))
    } finally {
      wait(false)
    }
  }
  async function save(again: boolean) {
    if (
      matches.length &&
      !window.confirm('Possible duplicate. Create a separate component anyway?')
    )
      return
    if (
      section === 'Version' &&
      (!newVersion.trim() ||
        p.versions.some((r) => r.toLowerCase() === newVersion.trim().toLowerCase()))
    )
      return fail('Enter a new version name.')
    wait(true)
    fail('')
    try {
      await commit(
        newVersion.trim() ? { ...p, versions: [...p.versions, newVersion.trim()] } : p,
        again,
      )
    } catch (e) {
      fail((e as Error).message)
    } finally {
      wait(false)
    }
  }
  const field = (name: 'name' | 'maker' | 'model' | 'tags', text: string) => (
    <label>
      {text}
      <input
        required={name === 'name'}
        value={p[name]}
        onChange={(e) => change({ [name]: e.target.value })}
      />
    </label>
  )
  return (
    <dialog
      ref={dialog}
      aria-label="Component editor"
      onCancel={(e) => {
        e.preventDefault()
        cancel()
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void save((e.nativeEvent as SubmitEvent).submitter?.id === 'again')
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          if (attaching) void upload(e.dataTransfer.files)
        }}
        onPaste={(e) => {
          if (attaching && e.clipboardData.files.length) {
            e.preventDefault()
            void upload(e.clipboardData.files)
          }
        }}
      >
        <header>
          <h2>
            {adding
              ? 'Add component'
              : section === 'Version'
                ? 'Add version'
                : 'Edit ' + section.toLowerCase()}
          </h2>
          <button type="button" aria-label="Close" onClick={cancel}>
            <Icon name="close" />
          </button>
        </header>
        <fieldset disabled={busy}>
          {(adding || section === 'Overview') && (
            <>
              <div className="fields">
                {field('name', 'Component name')}
                <label>
                  Category
                  <input
                    list="categories"
                    placeholder="Choose or create"
                    value={p.category}
                    required
                    onChange={(e) => change({ category: e.target.value })}
                  />
                  <datalist id="categories">
                    {types.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </datalist>
                </label>
              </div>
              <details open={!adding}>
                <summary>Identification</summary>
                <div className="fields">
                  {field('maker', 'Manufacturer')}
                  {field('model', 'Model / part number')}
                </div>
              </details>
              <details open={!adding}>
                <summary>Description and tags</summary>
                <label>
                  Description
                  <textarea
                    value={p.description}
                    onChange={(e) => change({ description: e.target.value })}
                  />
                </label>
                {field('tags', 'Tags (comma separated)')}
              </details>
            </>
          )}
          {section === 'Specifications' && (
            <SpecEditor p={p} version={version} products={products} change={change} />
          )}
          {section === 'Version' && (
            <label>
              Version of {p.name}
              <input
                autoFocus
                required
                value={newVersion}
                onChange={(e) => setNewVersion(e.target.value)}
              />
            </label>
          )}
          {attaching && (
            <details ref={files} open={!adding}>
              <summary>Photographs and documents ({p.attachments.length})</summary>
              <div className="drop">
                Drop or paste images here · PDF, PNG, JPG, WebP
                <input
                  type="file"
                  aria-label="Upload files"
                  multiple
                  accept=".pdf,.png,.jpg,.jpeg,.webp"
                  onChange={(e) => {
                    if (e.target.files) void upload(e.target.files)
                    e.target.value = ''
                  }}
                />
                <button
                  type="button"
                  onClick={() => change({ attachments: [...p.attachments, attachment(version)] })}
                >
                  + Add link
                </button>
              </div>
              {p.attachments.map((a) => {
                const patch = (d: Partial<Attachment>) => update(a.id, d)
                const history = versions.filter((v) => v.doc === a.doc)
                return (
                  <section className="attach" key={a.id}>
                    <div className="fields">
                      <label>
                        Title
                        <input
                          required
                          value={a.title}
                          onChange={(e) => patch({ title: e.target.value })}
                        />
                      </label>
                      <label>
                        Applies to
                        <select value={a.scope} onChange={(e) => patch({ scope: e.target.value })}>
                          <option value="">All versions</option>
                          {p.versions.map((r) => (
                            <option key={r}>{r}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Type
                        <select value={a.kind} onChange={(e) => patch({ kind: e.target.value })}>
                          {['Document', 'Datasheet', 'Schematic', 'Manual', ...imageTypes].map(
                            (k) => (
                              <option key={k}>{k}</option>
                            ),
                          )}
                        </select>
                      </label>
                      <label>
                        Caption
                        <input
                          value={a.caption}
                          onChange={(e) => patch({ caption: e.target.value })}
                        />
                      </label>
                    </div>
                    <label>
                      Source URL
                      <input
                        type="url"
                        placeholder="https://"
                        required={!a.pin && !a.data}
                        value={a.url}
                        onChange={(e) => patch({ url: e.target.value, download: false })}
                      />
                    </label>
                    {a.url && !a.data && (
                      <label className="inline">
                        <input
                          type="checkbox"
                          checked={!!a.download}
                          onChange={(e) => patch({ download: e.target.checked })}
                        />
                        Download a local copy on save
                      </label>
                    )}
                    {imageTypes.includes(a.kind) && (
                      <label className="inline">
                        <input
                          type="checkbox"
                          checked={a.cover}
                          onChange={(e) => patch({ cover: e.target.checked })}
                        />
                        Cover photo
                      </label>
                    )}
                    {history.length > 0 && (
                      <label>
                        Pinned version
                        <select
                          value={a.pin}
                          onChange={(e) =>
                            patch({ pin: e.target.value, data: undefined, download: false })
                          }
                        >
                          {history.map((v, i) => (
                            <option key={v.hash} value={v.hash}>
                              v{i + 1} · {new Date(v.created).toLocaleDateString()} ·{' '}
                              {v.hash.slice(0, 8)} {i === history.length - 1 ? '(current)' : ''}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    {a.pin && (
                      <label>
                        Upload new version
                        <input
                          type="file"
                          accept=".pdf,.png,.jpg,.jpeg,.webp"
                          onChange={(e) => {
                            if (e.target.files) void upload(e.target.files, a)
                          }}
                        />
                      </label>
                    )}
                    {a.data && <small>File ready to save</small>}
                    <button
                      type="button"
                      className="quiet"
                      onClick={() =>
                        change({ attachments: p.attachments.filter((f) => a.id !== f.id) })
                      }
                    >
                      Remove attachment
                    </button>
                  </section>
                )
              })}
            </details>
          )}
          {matches.length > 0 && (
            <div className="warning">
              Possible duplicate
              {matches.map((m) => (
                <div key={m.id}>
                  {m.name} {m.archived ? '(archived)' : ''}
                  <button type="button" onClick={() => show(m, false)}>
                    Open existing
                  </button>
                  {!m.archived && (
                    <button type="button" onClick={() => show(m, true)}>
                      Add version
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </fieldset>
        {error && <p role="alert">{error}</p>}
        <footer>
          <button type="button" onClick={cancel}>
            Cancel
          </button>
          {adding && (
            <button id="again" disabled={busy}>
              Save &amp; add another
            </button>
          )}
          <button className="primary" disabled={busy}>
            {busy ? 'Working…' : 'Save'}
          </button>
        </footer>
      </form>
    </dialog>
  )
}
