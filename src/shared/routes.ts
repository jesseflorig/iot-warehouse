import { uniqueTags } from './model.ts'
export const pages = ['Dashboard', 'Catalog', 'Workbench', 'Archive'] as const
export const tabs = ['Overview', 'Photographs', 'Documents'] as const
export type Page = (typeof pages)[number]
export type Tab = (typeof tabs)[number]
export type View = {
  build?: string
  fromCatalog?: boolean
  assemblies?: boolean
  route: Page
  id: string
  tab: Tab
  version: string
  category: string
  tags: string[]
  query: string
}

export const appPath =
  /^\/(?:(?:(catalog|archive)(?:\/([\w-]+)(?:\/(photographs|documents))?)?|(workbench)(?:\/build-editor\/([\w-]+))?)\/?)?$/

export function readView(url: URL): View {
  const [, section, id = '', tab, workbench, buildId] = appPath.exec(url.pathname) ?? []
  const build = url.searchParams.get('build')
  return {
    ...(section && build && /^[\w-]+$/.test(build) ? { build } : {}),
    ...(id && build && url.searchParams.get('from') === 'catalog' ? { fromCatalog: true } : {}),
    ...(section === 'catalog' && !id && url.searchParams.get('tab') === 'assemblies'
      ? { assemblies: true } : {}),
    route: workbench
      ? 'Workbench'
      : (pages.find((page) => page.toLowerCase() === section) ?? 'Dashboard'),
    id: buildId ?? id,
    tab: tabs.find((name) => name.toLowerCase() === tab) ?? 'Overview',
    version: id ? (url.searchParams.get('version') ?? url.searchParams.get('revision') ?? '') : '',
    tags: section === 'catalog' ? uniqueTags(url.searchParams.getAll('tag')) : [],
    query: url.searchParams.get('q') ?? '',
    category: url.searchParams.get('category') ?? '',
  }
}

export function href(view: View) {
  if (view.route === 'Dashboard') return '/'
  if (view.route === 'Workbench')
    return view.id ? '/workbench/build-editor/' + view.id : '/workbench'
  let path = '/' + view.route.toLowerCase()
  const params = new URLSearchParams()
  if (view.id) {
    path += '/' + view.id
    if (view.tab !== 'Overview') path += '/' + view.tab.toLowerCase()
    if (view.version) params.set('version', view.version)
  }
  if (view.build) params.set('build', view.build)
  if (view.build && view.id && view.fromCatalog) params.set('from', 'catalog')
  if (view.assemblies && !view.id && view.route === 'Catalog') params.set('tab', 'assemblies')
  if (view.category) params.set('category', view.category)
  if (view.query) params.set('q', view.query)
  if (view.route === 'Catalog') for (const tag of view.tags) params.append('tag', tag)
  return params.size ? path + '?' + params : path
}
