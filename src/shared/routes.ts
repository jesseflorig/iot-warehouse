import { uniqueTags } from './model.ts'
export const pages = ['Dashboard', 'Catalog', 'Workbench', 'Archive'] as const
export const tabs = ['Overview', 'Photographs', 'Documents'] as const
export type Page = (typeof pages)[number]
export type Tab = (typeof tabs)[number]
export type View = {
  route: Page
  id: string
  tab: Tab
  version: string
  category: string
  tags: string[]
  query: string
}

export const appPath =
  /^\/(?:(catalog|archive|workbench(?=\/?$))(?:\/([\w-]+)(?:\/(photographs|documents))?)?\/?)?$/

export function readView(url: URL): View {
  const [, section, id = '', tab] = appPath.exec(url.pathname) ?? []
  return {
    route: pages.find((page) => page.toLowerCase() === section) ?? 'Dashboard',
    id,
    tab: tabs.find((name) => name.toLowerCase() === tab) ?? 'Overview',
    version: id ? (url.searchParams.get('version') ?? url.searchParams.get('revision') ?? '') : '',
    tags: section === 'catalog' ? uniqueTags(url.searchParams.getAll('tag')) : [],
    query: url.searchParams.get('q') ?? '',
    category: url.searchParams.get('category') ?? '',
  }
}

export function href(view: View) {
  if (view.route === 'Dashboard') return '/'
  let path = '/' + view.route.toLowerCase()
  const params = new URLSearchParams()
  if (view.id) {
    path += '/' + view.id
    if (view.tab !== 'Overview') path += '/' + view.tab.toLowerCase()
    if (view.version) params.set('version', view.version)
  }
  if (view.category) params.set('category', view.category)
  if (view.query) params.set('q', view.query)
  if (view.route === 'Catalog') for (const tag of view.tags) params.append('tag', tag)
  return params.size ? path + '?' + params : path
}
