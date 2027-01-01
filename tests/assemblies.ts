import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { warehouse } from '../src/server/store.ts'
import type { Assembly } from '../src/shared/assemblies.ts'

const sample = (): Assembly => ({
  id: '',
  revision: 0,
  name: 'Room sensors',
  members: [
    { id: 'dht', version: '1', role: 'Inside' },
    { id: 'dht', version: '1', role: 'Outside' },
  ],
})

test('assembly revisions preserve roles, reject stale updates and protect referenced parts', () => {
  const root = mkdtempSync(join(tmpdir(), 'assemblies-'))
  let w = warehouse(root)
  w.saveAssembly(sample())
  const first = w.assemblies()[0]
  assert.equal(first.revision, 1)
  assert.deepEqual(first.members, sample().members)
  assert.throws(() => w.saveAssembly(sample()), /name/)
  assert.throws(() => w.saveAssembly({ ...first, members: [] }), /component/)
  const replacement = { id: 'bh1750', version: '1', role: 'Light' }
  w.saveAssembly({ ...first, members: [replacement] })
  assert.throws(() => w.saveAssembly(first), /changed/)
  w.close()
  w = warehouse(root)
  const [second, original] = w.assemblies()
  assert.deepEqual(second, { ...first, revision: 2, members: [replacement] })
  assert.deepEqual(original, first)
  const sensor = () => w.catalog().products.find((p) => p.id === 'dht')!
  w.remove('dht', sensor().stamp, 'archive')
  assert.throws(() => w.saveAssembly({ ...second, members: first.members }), /unavailable/)
  assert.throws(() => w.remove('dht', sensor().stamp, 'delete'), /assembly/)
  w.close()
})

test('lighting starter is independent of stock and resolves to five pinned members', () => {
  const w = warehouse(mkdtempSync(join(tmpdir(), 'lighting-')))
  const [a] = w.assemblies()
  assert.equal(w.catalog().products.length, 23)
  assert.equal(w.builds().length, 0)
  assert.deepEqual(
    a.members.map((m) => m.id),
    ['dimmer', 'dimmer', 'dimmer', 'sunwave', 'yuji-red'],
  )
  assert.deepEqual(
    a.members.slice(0, 3).map((m) => m.role),
    ['Warm', 'Cool', 'Red'],
  )
  assert.ok(a.members.every((m) => m.version === '1' && m.externalSupply))
  const part = {
    id: 'sunwave',
    version: '1',
    pin: '',
    source: { assembly: a.id, revision: 1, member: 0 },
  }
  assert.throws(() => w.saveBuild({ id: '', name: 'Invalid', stamp: 0, parts: [part] }), /source/)
  w.close()
})
