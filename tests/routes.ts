import test from 'node:test'
import assert from 'node:assert/strict'
import { appPath, href, readView, type View } from '../src/shared/routes.ts'

const parse = (path: string) => readView(new URL(path, 'http://127.0.0.1'))

test('detail URLs round-trip the selection and the filtered gallery', () => {
  const detail: View = {
    route: 'Catalog',
    id: 'part-1',
    tab: 'Documents',
    version: 'B + C/2',
    category: 'Sensors / Light',
    query: 'A&B #1',
    tags: ['I²C', 'LED strip'],
  }
  assert.match(href(detail), /[?]version=/)
  assert.deepEqual(parse(href(detail)), detail)
  assert.deepEqual(parse(href(detail).replace('?version=', '?revision=')), detail)
  const list = parse(href({ ...detail, id: '' }))
  assert.deepEqual(list, { ...detail, id: '', version: '', tab: 'Overview' })
})

test('component tabs retain the build and selected revision', () => {
  const assemblies = '/catalog?build=build-123&tab=assemblies&q=lighting'
  assert.equal(href(parse(assemblies)), assemblies)
  const catalog = '/catalog?build=build-123&q=feather'
  assert.equal(href(parse(catalog)), catalog)
  const path = '/catalog/feather/documents?version=1&build=build-123&from=catalog'
  assert.equal(href(parse(path)), path)
  assert.equal(parse('/catalog/feather?build=../invalid').build, undefined)
})

test('only known navigation paths receive the application shell', () => {
  for (const path of [
    '/',
    '/catalog',
    '/archive',
    '/workbench',
    '/workbench/build-editor/build-123',
    '/workbench/build-editor/new',
    '/workbench/build-editor/slim',
    '/archive/part-1/photographs',
    '/catalog/feather',
  ]) {
    assert.ok(appPath.test(path))
    assert.equal(href(parse(path)), path)
  }
  for (const path of [
    '/api',
    '/image/abc',
    '/catalog/../files',
    '/archive/p/other',
    '/workbench/part',
    '/workbench/build-editor/a/documents',
  ]) {
    assert.ok(!appPath.test(path))
  }
})
