import { DatabaseSync } from 'node:sqlite'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { warehouse } from '../src/server/store.ts'
import type { Assembly } from '../src/shared/assemblies.ts'

const sample = (): Assembly => ({
  id: '',
  stamp: 0,
  name: 'Room sensors',
  members: [
    { id: 'dht', version: '1', role: 'Inside' },
    { id: 'dht', version: '1', role: 'Outside' },
  ],
})

test('assembly edits replace the group, reject stale updates and protect only current members', () => {
  const root = mkdtempSync(join(tmpdir(), 'assemblies-'))
  let w = warehouse(root)
  w.saveAssembly(sample())
  const first = w.assemblies()[0]
  assert.ok(first.stamp > 0)
  assert.deepEqual(first.members, sample().members)
  assert.throws(() => w.saveAssembly(sample()), /name/)
  assert.throws(() => w.saveAssembly({ ...first, members: [] }), /component/)
  const replacement = { id: 'bh1750', version: '1', role: 'Light' }
  w.saveAssembly({ ...first, members: [replacement] })
  assert.throws(() => w.saveAssembly(first), /changed/)
  w.close()
  w = warehouse(root)
  const [second] = w.assemblies()
  assert.equal(w.assemblies().filter((a) => a.id === first.id).length, 1)
  assert.ok(second.stamp > first.stamp)
  assert.deepEqual(second.members, [replacement])
  const sensor = () => w.catalog().products.find((p) => p.id === 'dht')!
  w.remove('dht', sensor().stamp, 'archive')
  assert.throws(() => w.saveAssembly({ ...second, members: first.members }), /unavailable/)
  w.remove('dht', sensor().stamp, 'delete')
  const light = () => w.catalog().products.find((p) => p.id === 'bh1750')!
  w.remove('bh1750', light().stamp, 'archive')
  assert.throws(() => w.remove('bh1750', light().stamp, 'delete'), /assemblies/)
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
  const parts = a.members.map((m) => ({ ...m, pin: '' }))
  w.saveBuild({ id: '', name: 'Galley', stamp: 0, parts })
  w.saveAssembly({ ...a, name: 'New lighting', members: a.members.slice(1) })
  assert.deepEqual(w.builds()[0].parts, parts)
  w.close()
})

test('upgrade keeps latest assembly and detaches saved roles using their original revisions', () => {
  const root = mkdtempSync(join(tmpdir(), 'assembly-upgrade-'))
  const db = new DatabaseSync(join(root, 'warehouse.sqlite'))
  db.exec(`CREATE TABLE assemblies(id TEXT, revision INTEGER, body TEXT, PRIMARY KEY(id, revision));
    CREATE TABLE builds(id TEXT PRIMARY KEY, body TEXT)`)
  const insert = db.prepare('INSERT INTO assemblies VALUES (?, ?, ?)')
  const { members, name } = sample()
  for (const revision of [1, 2]) {
    insert.run('room', revision, JSON.stringify({
      id: 'room', revision, name, members: revision === 1 ? members : [members[1]],
    }))
  }
  const part = { id: 'dht', version: '1', pin: '', externalSupply: true }
  const build = { id: 'b', name: 'Van', stamp: 42, parts: [
    { ...part, source: { assembly: 'room', revision: 1, member: 0 } }, part,
  ] }
  db.prepare('INSERT INTO builds VALUES (?, ?)').run('b', JSON.stringify(build))
  db.close()
  for (let i = 0; i < 2; i++) {
    const w = warehouse(root)
    assert.deepEqual(w.assemblies(), [{ id: 'room', name, stamp: 2, members: [members[1]] }])
    assert.deepEqual(w.builds(), [{ ...build, parts: [{ ...part, role: 'Inside' }, part] }])
    w.close()
  }
})
