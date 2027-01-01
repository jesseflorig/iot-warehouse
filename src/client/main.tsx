import { Assemblies } from './catalog/assemblies.tsx'
import { syncAssembly, type Assembly } from '../shared/assemblies.ts'
import { BuildOptions } from './workbench/build-options.tsx'
import { connections } from '../shared/connections.ts'
import { useDraft } from './workbench/draft.ts'
import { Workbench } from './workbench/workbench.tsx'
import { latest, type Build } from '../shared/builds.ts'
import { TagFilter } from './catalog/tag-filter.tsx'
import { Specs } from './catalog/specs.tsx'
import { useEffect, useState } from 'react'
import { Art, Icon } from './art/art.tsx'
import { Editor } from './catalog/editor.tsx'
import { href, pages, readView, tabs, type Page, type Tab, type View } from '../shared/routes.ts'
import {
  blank,
  cardCategory,
  detailCategory,
  visible,
  imageExt,
  matchesTags,
  groupedTags,
  tagCount,
  tagGroup,
} from '../shared/model.ts'
import type { Catalog, Product, Attachment } from '../shared/model.ts'
import './style.css'

async function api(path = '/api', body?: unknown) {
  const res = await fetch(
    path,
    body
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-warehouse': '1' },
          body: JSON.stringify(body),
        }
      : {},
  )
  const data = await res.json()
  if (!res.ok) throw new Error(data.error)
  return data
}
type Edit = { initial: Product; section: string; version: string }
export function App() {
  const [data, setData] = useState<Catalog & { builds: Build[]; assemblies: Assembly[] }>({
    products: [],
    versions: [],
    builds: [],
    assemblies: [],
  })
  const [loaded, setLoaded] = useState(false)
  const [view, setView] = useState(() => readView(new URL(location.href)))
  const { id, tab, category, query, tags } = view
  const [edit, editor] = useState<Edit>()
  const [error, fail] = useState('')
  const [collapsed, toggle] = useState(() => localStorage.getItem('sidebar') === 'collapsed')
  async function refresh() {
    setData(await api())
    setLoaded(true)
    fail('')
  }
  useEffect(() => {
    refresh().catch((e) => fail(e.message))
  }, [])
  // A hot update can retain a catalog loaded before assemblies had revisions.
  const missingRevisions = data.assemblies.some((a) => !Number.isInteger(a.revision))
  useEffect(() => {
    if (missingRevisions) refresh().catch((e) => fail(e.message))
  }, [missingRevisions])
  const { products, versions } = data
  const active = products.filter((p) => !p.archived)
  const p = view.route === 'Workbench' ? undefined : products.find((item) => item.id === id)
  const route = p ? (p.archived ? 'Archive' : 'Catalog') : view.route
  const version = p?.versions.includes(view.version) ? view.version : p ? latest(p) : ''
  const buildId = route === 'Workbench' ? id : view.build
  const {
    draft, edit: editBuild, replace, add, addAssembly, sync, status: saveStatus, error: saveError, queue,
  } = useDraft(
    loaded && buildId ? buildId : '', data.builds, products,
    (build) => api('/build', build),
    (saved, previousId) => {
      setData((data) => ({
        ...data, builds: [saved, ...data.builds.filter((b) => b.id !== saved.id)],
      }))
      if (previousId === saved.id) return
      const current = readView(new URL(location.href))
      const editor = current.route === 'Workbench'
      if ((editor ? current.id : current.build) !== previousId) return
      const next = editor ? { ...current, id: saved.id } : { ...current, build: saved.id }
      history.replaceState(null, '', href(next))
      setView(next)
    },
  )
  const buildLabel = !loaded ? 'Loading build…' : draft ? draft.name.trim() || 'Untitled build' : 'Build unavailable'
  const bench: View = {
    route: 'Workbench', id: '', version: '', tab: 'Overview', category: '', query: '', tags: [],
  }
  const editorView = { ...bench, id: buildId ?? '' }
  const assemblyTab = route === 'Catalog' && !p && !!view.assemblies
  const assemblyCount = new Set(data.assemblies.map((a) => a.id)).size
  const home = route === 'Dashboard'
  const groups = [...new Set(active.map((x) => x.category.split(' / ')[0]))].sort()
  const list = products.filter(
    (item) =>
      item.archived === (route === 'Archive') &&
      (!tags.length || matchesTags(item, tags)) &&
      (!category || item.category === category || item.category.startsWith(category + ' / ')) &&
      [
        item.name,
        item.model,
        item.maker,
        item.tags,
        item.description,
        item.category,
        ...item.versions,
        ...item.attachments.map((a) => a.title),
      ]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
  function canLeave(next: View) {
    if (!draft || (next.route === 'Workbench' ? next.id : next.build) === buildId) return true
    if (saveStatus === 'Saving…') return false
    return !saveError || confirm('Leave this build and discard unsaved changes?')
  }
  useEffect(() => {
    function restore() {
      const next = readView(new URL(location.href))
      if (canLeave(next)) setView(next)
      else history.pushState(null, '', href(view))
    }
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [view, draft, saveError, saveStatus])

  function visit(next: View, replace = false) {
    const url = href(next)
    if (url === location.pathname + location.search) return
    if (!canLeave(next)) return
    if (replace) history.replaceState(null, '', url)
    else history.pushState(null, '', url)
    setView(next)
  }
  function navigate(to: Page, c = '', q = '', replace = false, filters: string[] = []) {
    visit(
      {
        build: to === 'Catalog' ? buildId || undefined : undefined,
        route: to, tags: filters, category: c, query: q, id: '', version: '', tab: 'Overview',
      },
      replace,
    )
    window.scrollTo(0, 0)
  }
  function choose(next: Tab) {
    visit({ ...view, route, tab: next })
  }
  function show(item: Product, add = false, r = '', next: Tab = 'Overview', clear = false) {
    visit({
      build: view.build,
      fromCatalog: !!view.build && (!id || view.fromCatalog),
      id: item.id,
      version: r || latest(item),
      tab: next,
      route: item.archived ? 'Archive' : 'Catalog',
      tags: clear || item.archived ? [] : tags,
      category: clear ? '' : category,
      query: clear ? '' : query,
    })
    editor(add ? { initial: item, section: 'Version', version: '' } : undefined)
    window.scrollTo(0, 0)
  }
  function editSection(section: string) {
    if (p) editor({ initial: p, section, version })
  }
  function create() {
    editor({ initial: blank(), section: 'New', version: '' })
  }
  async function commit(draft: Product, again: boolean) {
    const item: Product = await api('/save', draft)
    await refresh()
    if (again) create()
    else if (!draft.id) show(item, false, '', 'Overview', true)
    else {
      editor(undefined)
      if (edit?.section === 'Version') visit({ ...view, version: item.versions.at(-1)! })
    }
  }
  async function status(action: string) {
    if (
      !p ||
      (action === 'delete' &&
        !confirm('Permanently delete ' + p.name + ' and its attachment references?'))
    )
      return
    try {
      await api('/status', { id: p.id, stamp: p.stamp, action })
      await refresh()
      navigate(route, category, query, true, tags)
    } catch (e) {
      fail((e as Error).message)
    }
  }
  function image(a: Attachment) {
    return versions.some((v) => v.hash === a.pin && imageExt.includes(v.ext))
  }
  function cover(item: Product, r = '') {
    const photos = (r ? visible(item, r) : item.attachments).filter(image)
    const main = photos.find((a) => a.cover) || photos[0]
    return (
      <div className="picture">
        {main ? <img alt={main.title} src={'/image/' + main.pin} /> : <Art id={item.id} />}
      </div>
    )
  }
  function addAction(item: Product, revision: string, quick = false) {
    if (!draft || item.archived) return null
    const count = draft.parts.filter((part) => part.id === item.id).length
    return (
      <div className="add-to-build">
        <button
          className={quick ? '' : 'primary'}
          aria-label={quick ? 'Quick add ' + item.name : 'Add to build'}
          title={'Add ' + item.name + ' · revision ' + revision + ' to ' + buildLabel}
          onClick={() => add(item, revision)}
        >
          <Icon name="plus" />
          {quick ? 'Quick add' : 'Add to build'}
        </button>
        <small role="status">{count > 0 && count + ' in build'}</small>
      </div>
    )
  }
  function gallery(items: Product[]) {
    return (
      <div className="gallery">
        {items.map((item) => (
          <div className="card" key={item.id}>
            <button className="card-detail" onClick={() => show(item)}>
              {cover(item)}
              <div className="info">
                <small>{cardCategory(item.category)}</small>
                <strong>{item.name}</strong>
                <span>{item.maker || 'Unspecified maker'}</span>
              </div>
            </button>
            {addAction(item, latest(item), true)}
          </div>
        ))}
        {!items.length && <p>No components here yet.</p>}
      </div>
    )
  }
  function viewLink(label: string, next: View) {
    return (
      <a
        href={href(next)}
        title={label}
        onClick={(event) => {
          if (
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey ||
            event.button !== 0
          )
            return
          event.preventDefault()
          visit(next)
          window.scrollTo(0, 0)
        }}
      >
        {label}
      </a>
    )
  }
  const dashboardTags = home ? groupedTags(active) : []
  const docs = active.flatMap((x) => x.attachments)
  const stats: [string, string, number, Page?][] = [
    ['layers', 'Builds', data.builds.length, 'Workbench'],
    ['chip', 'Components', active.length],
    ['file', 'Attachments', docs.length],
    ['tag', 'Tags', tagCount(active)],
  ]
  const attachments = p ? visible(p, version) : []
  return (
    <div className={'shell ' + (collapsed ? 'mini' : '')}>
      <aside>
        <button
          className="brand"
          aria-label="Toggle sidebar"
          onClick={() => {
            localStorage.setItem('sidebar', collapsed ? 'expanded' : 'collapsed')
            toggle(!collapsed)
          }}
        >
          <img src="/warehouse.svg" alt="" width="48" height="48" />
          <span>IOT Warehouse</span>
        </button>
        <nav>
          {pages.map((t, i) => (
            <button
              title={t}
              key={t}
              className={route === t ? 'current' : ''}
              onClick={() => navigate(t)}
            >
              <Icon name={['home', 'catalog', 'layers', 'archive'][i]} />
              <span>{t}</span>
            </button>
          ))}
        </nav>
        <div className="local">
          <Icon name="server" />
          <span>
            Local workspace<small>{error ? 'Check connection' : 'On this Mac'}</small>
          </span>
        </div>
      </aside>
      <main>
        <div className="top">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            {!home && (
              <>
                {viewLink('Dashboard', {
                  route: 'Dashboard',
                  tags: [],
                  category: '',
                  query: '',
                  id: '',
                  version: '',
                  tab: 'Overview',
                })}
                <span aria-hidden="true">/</span>
              </>
            )}
            {view.build && (
              <>
                {viewLink('Workbench', bench)}
                <span aria-hidden="true">/</span>
                {viewLink(buildLabel, editorView)}
                <span aria-hidden="true">/</span>
              </>
            )}
            {route === 'Workbench' && id ? (
              <>
                {viewLink('Workbench', bench)}
                <span aria-hidden="true">/</span>
                <b aria-current="page" title={buildLabel}>{buildLabel}</b>
              </>
            ) : p ? (
              <>
                {(!view.build || view.fromCatalog) && (
                  <>
                    {viewLink(route, { ...view, route, id: '', version: '', tab: 'Overview' })}
                    <span aria-hidden="true">/</span>
                  </>
                )}
                {tab === 'Overview' ? (
                  <b aria-current="page" title={p.name}>
                    {p.name}
                  </b>
                ) : (
                  <>
                    {viewLink(p.name, { ...view, route, tab: 'Overview' })}
                    <span aria-hidden="true">/</span>
                    <b aria-current="page">{tab}</b>
                  </>
                )}
              </>
            ) : assemblyTab ? (
              <>
                {viewLink('Catalog', { ...view, assemblies: false, query: '' })}
                <span aria-hidden="true">/</span>
                <b aria-current="page">Assemblies</b>
              </>
            ) : (
              <b aria-current="page">{route}</b>
            )}
          </nav>
          <div className="search">
            <Icon name="search" />
            <input
              type="search"
              aria-label={assemblyTab ? 'Search assemblies' : 'Search components'}
              placeholder={assemblyTab ? 'Search assemblies…' : 'Search components…'}
              value={query}
              onChange={(e) => assemblyTab
                ? visit({ ...view, query: e.target.value }, !!query)
                : navigate(
                  home || route === 'Workbench' ? 'Catalog' : route,
                  category,
                  e.target.value,
                  !home && !id && !!query,
                  tags,
                )
              }
            />
          </div>
        </div>
        <article>
          {error && <p role="alert">{error}</p>}
          {draft && saveError && (
            <p role="alert">
              {saveError}
              <button onClick={() => editBuild(draft)}>Retry</button>
            </p>
          )}
          {view.build && saveStatus && <small role="status">{saveStatus}</small>}
          {view.build && (
            <div className="back-to-editor">{viewLink('Back to Build Editor', editorView)}</div>
          )}
          {!p && route !== 'Workbench' && (
            <header>
              <div>
                <h1>{route}</h1>
                <p>
                  {home ? 'Your hardware collection at a glance.' : assemblyTab
                    ? assemblyCount + (assemblyCount === 1 ? ' assembly' : ' assemblies')
                    : list.length + ' components'}
                </p>
              </div>
              {!assemblyTab && <button className="primary" onClick={create}>
                <Icon name="plus" />
                {view.build ? 'New catalog component' : 'Add component'}
              </button>}
            </header>
          )}
          {!p && route === 'Catalog' && (
            <div className="tabs">
              <button className={!assemblyTab ? 'active' : ''} aria-pressed={!assemblyTab}
                onClick={() => assemblyTab && navigate('Catalog')}>Components</button>
              <button className={assemblyTab ? 'active' : ''} aria-pressed={assemblyTab}
                onClick={() => !assemblyTab && visit({
                  ...bench, route: 'Catalog', assemblies: true, build: view.build,
                })}>Assemblies</button>
            </div>
          )}
          {loaded && route === 'Workbench' && (
            <Workbench
              cover={cover}
              key={id ? 'editor' : 'list'}
              status={saveStatus}
              buildId={id}
              draft={draft}
              edit={editBuild}
              replaceParts={replace}
              openCatalog={() => navigate('Catalog')}
              componentLink={(product, revision) =>
                viewLink(product.name, {
                  ...bench,
                  route: product.archived ? 'Archive' : 'Catalog',
                  id: product.id,
                  version: revision,
                  build: buildId,
                })
              }
              openBuild={(nextId) => {
                visit({ ...bench, id: nextId })
                window.scrollTo(0, 0)
              }}
              products={products}
              builds={data.builds}
              assemblies={data.assemblies}
              create={async (template) => {
                const saved: Build = await api('/create-build', { template })
                setData((data) => ({ ...data, builds: [saved, ...data.builds] }))
                return saved.id
              }}
              remove={async (draft) => {
                await api('/delete-build', draft)
                await refresh()
              }}
            />
          )}
          {p ? (
            <>
              <header>
                <div>
                  <h1>{p.name}</h1>
                  <p>
                    {[p.maker, p.model.replaceAll('-', ' ') === p.name.replaceAll('-', ' ') ? '' : p.model, detailCategory(p.category)]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <div className="row">
                  {addAction(p, version)}
                  {p.archived ? (
                    <>
                      <button onClick={() => status('restore')}>Restore</button>
                      <button className="danger" onClick={() => status('delete')}>
                        Delete permanently
                      </button>
                    </>
                  ) : (
                    <button onClick={() => status('archive')}>Archive</button>
                  )}
                </div>
              </header>
              <div className="row">
                Version{' '}
                <select
                  aria-label="Version"
                  value={version}
                  onChange={(e) => visit({ ...view, route, version: e.target.value })}
                >
                  {p.versions.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
                {!p.archived && (
                  <button onClick={() => editSection('Version')}>+ Add version</button>
                )}
              </div>
              <div className="tabs">
                {tabs.map((t) => (
                  <button className={tab === t ? 'active' : ''} key={t} onClick={() => choose(t)}>
                    {t}
                  </button>
                ))}
              </div>
              {tab === 'Overview' ? (
                <>
                  <div className="overview">
                    {cover(p, version)}
                    <div>
                      <header>
                        <h2>Overview</h2>
                        {!p.archived && (
                          <button onClick={() => editSection('Overview')}>
                            <Icon name="edit" />
                            Edit
                          </button>
                        )}
                      </header>
                      <p>{p.description || 'No description yet.'}</p>
                      <div className="row">
                        {p.tags
                          .split(',')
                          .map((tag) => tag.trim())
                          .filter(Boolean)
                          .map((t, i) => (
                            <code key={i} data-tag={tagGroup(t)}>
                              {t}
                            </code>
                          ))}
                      </div>
                      <div className="row">
                        {tabs.slice(1).map((t) => (
                          <button key={t} className="quiet" onClick={() => choose(t)}>
                            {attachments.filter((a) => image(a) === (t === 'Photographs')).length}{' '}
                            {t.toLowerCase()} <Icon name="arrow" />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <BuildOptions profile={connections(p, version)} />
                  <Specs
                    key={p.id + version}
                    p={p}
                    version={version}
                    products={products}
                    edit={() => editSection('Specifications')}
                    show={(item) => show(item)}
                    open={(hash) => api('/open', { hash }).catch((e) => fail(e.message))}
                  />
                </>
              ) : (
                <>
                  <header>
                    <h2>{tab}</h2>
                    {!p.archived && (
                      <button onClick={() => editSection('Attachments')}>
                        <Icon name="edit" />
                        Edit attachments
                      </button>
                    )}
                  </header>
                  {!attachments.some((a) => image(a) === (tab === 'Photographs')) && (
                    <p>No {tab.toLowerCase()} for this version.</p>
                  )}
                  {attachments
                    .filter((a) => image(a) === (tab === 'Photographs'))
                    .map((a) => {
                      const history = versions.filter((v) => v.doc === a.doc)
                      const index = history.findIndex((v) => v.hash === a.pin)
                      return (
                        <div className="file" key={a.id}>
                          {image(a) ? (
                            <img width="90" alt={a.title} src={'/image/' + a.pin} />
                          ) : (
                            <Icon name="file" />
                          )}
                          <div className="grow">
                            <b>{a.title}</b>
                            <p>{a.caption}</p>
                            <small>
                              {a.scope ? 'Version ' + a.scope : 'Shared'} · {a.kind}{' '}
                              {index >= 0
                                ? ' · v' +
                                  (index + 1) +
                                  ' / ' +
                                  history.length +
                                  ' · ' +
                                  new Date(history[index].created).toLocaleDateString()
                                : ''}
                            </small>
                          </div>
                          {a.url && (
                            <a href={a.url} target="_blank" rel="noreferrer">
                              Source ↗
                            </a>
                          )}
                          {a.pin && (
                            <button
                              onClick={() =>
                                api('/open', { hash: a.pin }).catch((e) => fail(e.message))
                              }
                            >
                              Open
                            </button>
                          )}
                        </div>
                      )
                    })}
                </>
              )}
            </>
          ) : route === 'Workbench' && !loaded ? (
            !error && <p>Loading Workbench…</p>
          ) : route === 'Workbench' ? null : home ? (
            <>
              <div className="metrics">
                {stats.map(([icon, title, count, destination = 'Catalog']) => (
                  <button key={title} onClick={() => navigate(destination)}>
                    <span>
                      <Icon name={icon} />
                      {title}
                    </span>
                    <strong>{count}</strong>
                  </button>
                ))}
              </div>
              <header>
                <h2>Recently updated</h2>
                <button className="quiet" onClick={() => navigate('Catalog')}>
                  View catalog <Icon name="arrow" />
                </button>
              </header>
              {gallery(active.slice(0, 4))}
              <div className="panels">
                <section>
                  <h2>Categories</h2>
                  {groups.map((g) => (
                    <button key={g} onClick={() => navigate('Catalog', g)}>
                      {g}
                      <code>{active.filter((x) => x.category.split(' / ')[0] === g).length}</code>
                    </button>
                  ))}
                </section>
                <section className="dashboard-tags">
                  <h2>Tags</h2>
                  {!dashboardTags.length && <p>No tags yet.</p>}
                  {dashboardTags.map(({ group, entries }) => (
                    <div className="tag-group" key={group}>
                      <h3>
                        {group} <span>{entries.length}</span>
                      </h3>
                      <div className="row">
                        {entries.map(({ name, count }) => (
                          <button
                            key={name}
                            onClick={() => navigate('Catalog', '', '', false, [name])}
                          >
                            <code data-tag={group}>
                              {name} <b>{count}</b>
                            </code>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </section>
              </div>
            </>
          ) : assemblyTab ? (
            <Assemblies
              products={products}
              assemblies={data.assemblies}
              builds={data.builds}
              query={query}
              clearQuery={() => visit({ ...view, query: '' }, true)}
              cover={cover}
              draft={draft ?? undefined}
              add={draft ? addAssembly : undefined}
              save={async (assembly, fork) => {
                await queue.tail
                const active = queue.saved
                const { saved, updates } = await api('/assembly', { ...assembly, fork })
                if (draft && active) {
                  const update = updates.find((u: { id: string; before: number }) =>
                    u.id === active.id && u.before === active.stamp)
                  sync({ ...draft, id: active.id, stamp: update?.stamp ?? active.stamp, parts: syncAssembly(draft.parts, saved) })
                }
                await refresh()
                if (query) visit({ ...view, query: '' }, true)
                return saved
              }}
            />
          ) : (
            <>
              <div className="row filters">
                <select
                  aria-label="Category filter"
                  value={category}
                  onChange={(e) => navigate(route, e.target.value, query, false, tags)}
                >
                  <option value="">All categories</option>
                  {[...new Set([...groups, ...products.map((x) => x.category)])]
                    .sort()
                    .map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                </select>
                {route === 'Catalog' && (
                  <TagFilter
                    items={list}
                    selected={tags}
                    change={(next) => navigate(route, category, query, false, next)}
                  />
                )}
                {(category || query || tags.length > 0) && (
                  <button onClick={() => navigate(route)}>Clear filters</button>
                )}
              </div>
              {gallery(list)}
            </>
          )}
        </article>
      </main>
      {edit && (
        <Editor
          key={edit.section + edit.initial.id + products[0]?.stamp}
          {...data}
          {...edit}
          close={() => editor(undefined)}
          commit={commit}
          show={show}
        />
      )}
    </div>
  )
}
