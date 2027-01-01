import { newBuild, type Part } from '../src/shared/builds.ts'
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
  revision: 0,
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
  assert.deepEqual(
    first.members.map(({ key, ...m }) => m),
    sample().members,
  )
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
  assert.deepEqual(
    second.members.map(({ key, ...m }) => m),
    [replacement],
  )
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
  const parts = a.members.map(({ key, ...m }) => ({ ...m, pin: '' }))
  w.saveBuild({ id: '', name: 'Galley', stamp: 0, parts })
  w.saveAssembly({ ...a, name: 'New lighting', members: a.members.slice(1) })
  assert.deepEqual(w.builds()[0].parts, parts)
  w.close()
})

test('upgrade restores earlier revisions and keeps incomplete groups independent', () => {
  const root = mkdtempSync(join(tmpdir(), 'assembly-upgrade-'))
  const db = new DatabaseSync(join(root, 'warehouse.sqlite'))
  db.exec(`CREATE TABLE assemblies(id TEXT, revision INTEGER, body TEXT, PRIMARY KEY(id, revision));
    CREATE TABLE builds(id TEXT PRIMARY KEY, body TEXT)`)
  const insert = db.prepare('INSERT INTO assemblies VALUES (?, ?, ?)')
  const { members, name } = sample()
  for (const revision of [1, 2]) {
    insert.run(
      'room',
      revision,
      JSON.stringify({
        id: 'room',
        revision,
        name,
        members: revision === 1 ? members : [members[1]],
      }),
    )
  }
  const part = { id: 'dht', version: '1', pin: '', externalSupply: true }
  const build = {
    id: 'b',
    name: 'Van',
    stamp: 42,
    parts: [{ ...part, source: { assembly: 'room', revision: 1, member: 0 } }, part],
  }
  db.prepare('INSERT INTO builds VALUES (?, ?)').run('b', JSON.stringify(build))
  db.close()
  for (let i = 0; i < 2; i++) {
    const w = warehouse(root)
    assert.deepEqual(
      w.assemblies().map((a) => a.revision),
      [2, 1],
    )
    assert.equal(w.assemblies()[0].members[0].role, 'Outside')
    assert.deepEqual(w.builds(), [{ ...build, parts: [{ ...part, role: 'Inside' }, part] }])
    w.close()
  }
})

function instance(a: Assembly, name: string, pins: string[] = []): Part[] {
  return a.members.map((m, i) => ({
    id: m.id,
    version: m.version,
    role: m.role,
    pin: pins[i] ?? '',
    externalSupply: m.externalSupply,
    link: { id: a.id, revision: a.revision, instance: name, name, member: m.key! },
  }))
}

test('edits update all uses of just one revision and preserve instance names and wiring', () => {
  const root = mkdtempSync(join(tmpdir(), 'assembly-links-'))
  let w = warehouse(root)
  const first = w.saveAssembly(sample()).saved
  const next = w.saveAssembly(first, true).saved
  assert.equal(next.revision, 2)
  for (const name of ['Front', 'Back']) {
    const b = newBuild('Baseline')
    b.name = name
    b.parts.push(
      ...instance(first, 'Door', ['GP6', 'GP9']),
      ...instance(first, 'Window'),
      ...instance(next, 'Roof'),
    )
    w.saveBuild(b)
  }
  const stale = w.builds()[0]
  const { updates } = w.saveAssembly({
    ...first,
    members: [{ ...first.members[1], role: 'Ambient' }],
  })
  assert.equal(updates.length, 2)
  assert.throws(() => w.saveBuild(stale), /changed/)
  w.close()
  w = warehouse(root)
  for (const b of w.builds()) {
    assert.deepEqual(
      b.parts.slice(2).map((p) => [p.link?.name, p.role, p.pin]),
      [
        ['Door', 'Ambient', 'GP9'],
        ['Window', 'Ambient', ''],
        ['Roof', 'Inside', ''],
        ['Roof', 'Outside', ''],
      ],
    )
  }
  w.close()
})

test('conflicts roll back revision and build changes together', () => {
  const w = warehouse(mkdtempSync(join(tmpdir(), 'assembly-conflict-')))
  const a = w.saveAssembly(sample()).saved
  const b = newBuild('Baseline')
  b.name = 'Van'
  b.parts.push(...instance(a, 'Door'))
  w.saveBuild(b)
  const before = w.builds()
  assert.throws(
    () =>
      w.saveAssembly({ ...a, members: [...a.members, { id: 'poe', version: '1', role: 'Extra' }] }),
    /Cannot update Van/,
  )
  assert.deepEqual(w.builds(), before)
  assert.deepEqual(w.assemblies()[0], a)
  assert.throws(() => w.saveBuild({ ...b, parts: b.parts.slice(0, -1) }), /Incomplete assembly/)
  w.close()
})

test('quick-add upgrade preserves custom groups and leaves unlinked copies independent', () => {
  const root = mkdtempSync(join(tmpdir(), 'quick-add-'))
  const db = new DatabaseSync(join(root, 'warehouse.sqlite'))
  db.exec('CREATE TABLE assemblies(id TEXT PRIMARY KEY, body TEXT NOT NULL)')
  const old = { id: 'room', stamp: 72, name: 'Room', members: sample().members }
  db.prepare('INSERT INTO assemblies VALUES (?,?)').run(old.id, JSON.stringify(old))
  db.close()
  const w = warehouse(root)
  const [a] = w.assemblies()
  assert.equal(a.revision, 1)
  assert.equal(a.name, old.name)
  const b = newBuild('Baseline')
  b.name = 'Before'
  b.parts.push({ ...old.members[0], pin: 'GP6' })
  w.saveBuild(b)
  const [saved] = w.builds()
  w.saveAssembly({ ...a, members: a.members.slice(1) })
  assert.deepEqual(w.builds(), [saved])
  w.close()
})

test('quick-add migration keeps name-only edits on the same revision', () => {
  for (const changedSupply of [false, true]) {
    const root = mkdtempSync(join(tmpdir(), 'assembly-labels-'))
    const db = new DatabaseSync(join(root, 'warehouse.sqlite'))
    db.exec(`CREATE TABLE assemblies(id TEXT PRIMARY KEY, body TEXT NOT NULL);
      CREATE TABLE assembly_history(id TEXT, revision INTEGER, body TEXT)`)
    const old = { ...sample(), id: 'room', revision: 1 }
    db.prepare('INSERT INTO assembly_history VALUES (?, ?, ?)').run(old.id, 1, JSON.stringify(old))
    const updated = {
      id: old.id, name: 'Cabin sensors', stamp: 42,
      members: old.members.map((m) => ({ ...m, role: m.role + ' sensor', externalSupply: changedSupply })),
    }
    db.prepare('INSERT INTO assemblies VALUES (?, ?)').run(old.id, JSON.stringify(updated))
    db.close()
    const w = warehouse(root)
    const revisions = w.assemblies()
    assert.deepEqual(revisions.map((a) => a.revision), changedSupply ? [2, 1] : [1])
    assert.equal(revisions[0].name, updated.name)
    assert.equal(revisions[0].members[0].role, 'Inside sensor')
    w.close()
  }
})

test('an existing build conflict does not block a linked role rename', () => {
  const w = warehouse(mkdtempSync(join(tmpdir(), 'assembly-rename-')))
  const a = w.saveAssembly(sample()).saved
  const b = w.createBuild('Baseline')
  b.parts.push(...instance(a, 'Door', ['GP10', 'GP6']))
  w.saveBuild(b)
  a.members[0].role = 'Entry'
  w.saveAssembly(a)
  const [updated] = w.builds()
  assert.equal(updated.parts[2].role, 'Entry')
  assert.equal(updated.parts[2].pin, 'GP10')
  w.close()
})
