import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { warehouse } from '../src/server/store.ts'
import { latest, newBuild, stacked } from '../src/shared/builds.ts'

const temp = () => mkdtempSync(join(tmpdir(), 'workbench-'))

test('baseline copies retain pinned revisions and edits independently across restarts', async () => {
  const root = temp()
  let w = warehouse(root)
  const host = w.catalog().products.find((p) => p.id === 'feather')!
  const a = newBuild(true)
  const b = newBuild(true)
  a.name = 'First'
  b.name = 'Second'
  w.saveBuild(a)
  const first = w.builds()[0]
  const revised = await w.save({ ...host, versions: ['1', '2', '10'] })
  assert.equal(latest(revised), '10')
  assert.equal(newBuild(true).parts[0].version, '1')
  b.parts[0].version = '2'
  assert.equal(a.parts[0].version, '1')
  w.saveBuild(b)
  w.saveBuild({ ...first, name: 'Updated' })
  assert.throws(() => w.saveBuild(first), /changed/)
  assert.throws(() => w.deleteBuild(first.id, first.stamp), /changed/)
  w.close()
  w = warehouse(root)
  const [updated, second] = w.builds()
  assert.equal(updated.name, 'Updated')
  assert.deepEqual(updated.parts, newBuild(true).parts)
  assert.ok(stacked(updated.parts))
  assert.equal(second.parts[0].version, '2')
  assert.ok(!stacked(second.parts))
  w.deleteBuild(updated.id, updated.stamp)
  assert.deepEqual(w.builds(), [second])
  w.close()
})

test('exclusive pins follow the Wing and other assigned parts', () => {
  const w = warehouse(temp())
  const b = newBuild(true)
  b.name = 'Bench'
  b.parts.push({ id: 'dht', version: '1', pin: 'GP10' })
  assert.throws(() => w.saveBuild(b), /GP10/)
  b.parts[2].pin = 'GP12'
  w.saveBuild(b)
  b.parts.push({ id: 'bh1750', version: '1', pin: 'GP12' })
  assert.throws(() => w.saveBuild(b), /GP12/)
  b.parts[3].pin = 'GP10'
  b.parts.splice(1, 1)
  w.saveBuild(b)
  assert.deepEqual(
    w.builds()[0].parts.map((p) => p.pin),
    ['', 'GP12', 'GP10'],
  )
  w.close()
})

test('build references prevent dangling revisions and permit archived builds to reopen', () => {
  const w = warehouse(temp())
  const b = newBuild(true)
  b.name = 'Saved'
  assert.throws(() => w.saveBuild({ ...b, parts: [] }), /component/)
  assert.throws(
    () => w.saveBuild({ ...b, parts: [{ ...b.parts[0], version: 'unknown' }] }),
    /revision/,
  )
  w.saveBuild(b)
  const wing = () => w.catalog().products.find((p) => p.id === 'poe')!
  w.remove('poe', wing().stamp, 'archive')
  assert.throws(() => w.saveBuild(b), /archived/)
  const saved = w.builds()[0]
  assert.throws(
    () => w.saveBuild({ ...saved, parts: [...saved.parts, saved.parts[1]] }),
    /archived/,
  )
  w.saveBuild({ ...saved, name: 'Retained' })
  assert.throws(() => w.remove('poe', wing().stamp, 'delete'), /saved builds/)
  w.close()
})
