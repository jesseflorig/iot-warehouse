import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { warehouse } from '../src/server/store.ts'
import { latest, newBuild } from '../src/shared/builds.ts'

import { plan } from '../src/shared/connections.ts'
const temp = () => mkdtempSync(join(tmpdir(), 'workbench-'))

test('baseline copies retain pinned revisions and edits independently across restarts', async () => {
  const root = temp()
  let w = warehouse(root)
  const host = w.catalog().products.find((p) => p.id === 'feather')!
  const a = newBuild('Baseline')
  const b = newBuild('Baseline')
  a.name = 'First'
  b.name = 'Second'
  w.saveBuild(a)
  const first = w.builds()[0]
  const revised = await w.save({ ...host, versions: ['1', '2', '10'] })
  assert.equal(latest(revised), '10')
  assert.equal(newBuild('Baseline').parts[0].version, '1')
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
  assert.deepEqual(updated.parts, newBuild('Baseline').parts)
  assert.ok(
    plan(updated.parts, w.catalog().products).resources.some(
      (r) => r.gpio === 'GP10' && r.uses.length === 1,
    ),
  )
  assert.equal(second.parts[0].version, '2')
  assert.equal(plan(second.parts, w.catalog().products).resources.length, 0)
  w.deleteBuild(updated.id, updated.stamp)
  assert.deepEqual(w.builds(), [second])
  w.close()
})

function savedConflict(w: ReturnType<typeof warehouse>, b: ReturnType<typeof newBuild>, pattern: RegExp) {
  const saved = w.saveBuild(b)
  assert.deepEqual(w.builds()[0], saved)
  const layout = plan(saved.parts, w.catalog().products)
  assert.match(layout.conflict, pattern)
  assert.equal(layout.state, 'Needs attention')
}

test('exclusive pins follow the Wing and other assigned parts', () => {
  const w = warehouse(temp())
  const b = newBuild('Baseline')
  b.name = 'Bench'
  b.parts.push({ id: 'dht', version: '1', pin: 'GP10' })
  savedConflict(w, b, /GP10/)
  b.parts[2].pin = 'GP12'
  w.saveBuild(b)
  b.parts.push({ id: 'bh1750', version: '1', pin: 'GP12' })
  savedConflict(w, b, /GP12/)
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
  const b = newBuild('Baseline')
  b.name = 'Saved'
  assert.deepEqual(w.saveBuild({ ...b, parts: [] }).parts, [])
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

test('sensor address choices share hardware lines and survive a restart', () => {
  const root = temp()
  let w = warehouse(root)
  const b = newBuild('Baseline')
  b.name = 'Two sensors'
  b.parts.push(
    { id: 'bh1750', version: '1', pin: '', address: '0x23' },
    { id: 'dht', version: '1', pin: 'GP6' },
  )
  const preview = () => plan(b.parts, w.catalog().products)
  const map = preview()
  assert.equal(map.conflict, '')
  assert.deepEqual([...map.addresses.keys()], ['0x50', '0x23'])
  assert.ok(
    map.checks.some((c) => c.part === 2 && c.message.includes('0x23') && c.result === 'Unknown'),
  )
  for (const gpio of ['GP2', 'GP3'])
    assert.deepEqual(
      map.resources.find((r) => r.gpio === gpio)?.uses.map((u) => u.part),
      [1, 2],
    )
  assert.equal(map.resources.find((r) => r.gpio === 'GP6')?.uses[0].part, 3)
  b.parts.push({ ...b.parts[2] })
  savedConflict(w, b, /0x23 already used/)
  b.parts[4].address = '0x50'
  savedConflict(w, b, /address listed/)
  b.parts[4].address = '0x5C'
  w.saveBuild(b)
  w.close()
  w = warehouse(root)
  assert.deepEqual(w.builds()[0].parts, b.parts)
  b.parts.splice(1, 1)
  const withoutWing = preview()
  assert.equal(withoutWing.resources.find((r) => r.gpio === 'GP10')?.uses.length, 0)
  assert.equal(withoutWing.resources.find((r) => r.gpio === 'GP2')?.uses.length, 2)
  assert.ok(!withoutWing.addresses.has('0x50'))
  w.close()
})

test('a different board revision maps fixed pins through its own header and aliases', async () => {
  const w = warehouse(temp())
  const original = w.catalog().products.find((p) => p.id === 'feather')!
  const second = structuredClone(original.technical![0])
  second.version = 'B'
  const header = second.specs.find((r) => r.pins?.includes('D10 GP10'))!
  header.pins = ['D10 GP21', 'D12 GP12', 'D8 GP21']
  const host = await w.save({
    ...original,
    versions: ['1', 'B'],
    technical: [...original.technical!, second],
  })
  const b = newBuild('Baseline')
  b.name = 'Variant'
  b.parts[0].version = 'B'
  const preview = () => plan(b.parts, w.catalog().products)
  assert.equal(preview().resources.filter((r) => r.gpio === 'GP21').length, 1)
  assert.deepEqual(preview().digital, ['GP21', 'GP12'])
  b.parts.push({ id: 'dht', version: '1', pin: 'GP21' })
  savedConflict(w, b, /GP21/)
  b.parts[2].pin = 'GP12'
  w.saveBuild(b)
  b.parts[1].optionalPins = ['D12']
  savedConflict(w, b, /GP12/)
  b.parts[1].optionalPins = ['D9']
  savedConflict(w, b, /Optional pin/)
  b.parts[1].optionalPins = []
  await w.save({ ...host, technical: [] })
  assert.equal(preview().resources.length, 0)
  savedConflict(w, b, /Unavailable manual/)
  w.close()
})

test('supply and signal limits are independent and require reviewed evidence', () => {
  const w = warehouse(temp())
  const products = w.catalog().products
  const host = products.find((p) => p.id === 'feather')!.technical![0].specs
  const module = products.find((p) => p.id === 'dht')!.technical![0].specs
  const b = newBuild('Baseline')
  b.parts.push({ id: 'dht', version: '1', pin: 'GP6' })
  const results = () => plan(b.parts, products).checks.filter((c) => c.part === 2)
  assert.ok(results().some((c) => c.result === 'Unknown' && c.message.includes('Signal')))
  host.push({ ...host[0], key: 'Maximum input voltage', value: 3.3 })
  module.push({ ...module[0], key: 'Maximum output voltage', value: 5, upper: undefined })
  assert.ok(results().some((c) => c.result === 'Pass' && c.message.includes('Supply')))
  assert.ok(results().some((c) => c.result === 'Conflict' && c.message.includes('Signal')))
  delete module.at(-1)!.reviewed
  assert.ok(results().some((c) => c.result === 'Unknown' && c.message.includes('Signal')))
  module[0].value = 5
  assert.ok(results().some((c) => c.result === 'Conflict' && c.message.includes('Supply')))
  b.parts[2].externalSupply = true
  assert.ok(results().some((c) => c.result === 'Unknown' && c.message.includes('External supply')))
  w.close()
})

test('ambiguous signals and unreviewed address text stay unknown', () => {
  const w = warehouse(temp())
  const products = w.catalog().products
  const parts = newBuild('Baseline').parts
  const wing = products.find((p) => p.id === 'poe')!.technical![0].specs
  const board = products.find((p) => p.id === 'feather')!.technical![0].specs
  wing.find((r) => r.key === 'I²C address')!.value = '0x50–0x57'
  board.find((r) => r.key === 'Pin mapping' && r.pins?.includes('D10 GP10'))!.pins!.push('D10 GP11')
  const result = plan(parts, products)
  assert.equal(result.addresses.size, 0)
  assert.ok(
    result.checks.some((c) => c.result === 'Unknown' && c.message.includes('address missing')),
  )
  assert.ok(result.checks.some((c) => c.result === 'Unknown' && c.message.includes('D10')))
  assert.ok(!result.free.includes('GP10'))
  w.close()
})

test('resource checks follow the catalog even when product IDs change', () => {
  const w = warehouse(temp())
  const products = w.catalog().products
  const b = newBuild('Baseline')
  for (const part of b.parts) {
    const p = products.find((p) => p.id === part.id)!
    p.id = part.id = 'replacement-' + p.id
  }
  b.parts.push({ id: 'dht', version: '1', pin: 'GP10' })
  const layout = plan(b.parts, products)
  assert.match(layout.conflict, /GP10/)
  assert.equal(layout.addresses.get('0x50'), 1)
  assert.equal(layout.free[0], 'GP6')
  w.close()
})

test('UART crosses TX and RX and remains exclusive even if marked shared', () => {
  const w = warehouse(temp())
  const products = w.catalog().products
  const sensor = products.find((p) => p.id === 'dht')!
  sensor.technical![0].specs = [{ key: 'UART', value: 'Serial', pins: ['TX', 'RX'], shared: true }]
  const parts = newBuild('Baseline').parts
  parts.push({ id: sensor.id, version: '1', pin: '' })
  const layout = plan(parts, products)
  assert.equal(layout.resources.find((r) => r.gpio === 'GP1')?.uses[0].role, 'TX')
  assert.equal(layout.resources.find((r) => r.gpio === 'GP0')?.uses[0].role, 'RX')
  assert.match(plan([...parts, parts[2]], products).conflict, /GP1/)
  w.close()
})

test('Slim pins the Shim and Wing independently and resolves their shared header', () => {
  const root = temp()
  let w = warehouse(root)
  const b = newBuild('Slim')
  b.name = 'Slim test'
  assert.deepEqual(
    b.parts.map((p) => [p.id, p.version]),
    [
      ['shim', '1'],
      ['poe', '1'],
    ],
  )
  const mapping = () => plan(b.parts, w.catalog().products)
  const result = mapping()
  assert.equal(result.conflict, '')
  assert.equal(result.addresses.get('0x50'), 1)
  const active = result.resources.filter((r) => r.uses.length).map((r) => [r.gpio, r.uses[0].role])
  for (const [gpio, role] of [
    ['GP10', 'SCK'],
    ['GP11', 'MOSI'],
    ['GP12', 'MISO'],
    ['GP16', 'SDA'],
    ['GP17', 'SCL'],
  ])
    assert.equal(active.find(([pin]) => pin === gpio)?.[1], role)
  assert.equal(result.resources.filter((r) => r.gpio === 'GP21').length, 1)
  assert.ok(!result.free.includes('GP21'))
  assert.ok(result.free.includes('GP14'))
  b.parts[1].optionalPins = ['D12']
  assert.ok(!mapping().free.includes('GP14'))
  b.parts.push({ id: 'dht', version: '1', pin: 'GP21' })
  savedConflict(w, b, /GP21/)
  b.parts[2].pin = 'GP6'
  w.saveBuild(b)
  w.close()
  w = warehouse(root)
  assert.deepEqual(w.builds()[0].parts, b.parts)
  assert.equal(newBuild('Slim').parts.length, 2)
  assert.equal(newBuild('Baseline').parts[0].id, 'feather')
  w.close()
})

test('autosave returns the committed version even when naming or clearing an empty build', () => {
  const w = warehouse(temp())
  const first = w.saveBuild({ ...newBuild(), name: 'Galley' })
  assert.deepEqual(first, w.builds()[0])
  const second = w.saveBuild({ ...first, parts: newBuild('Baseline').parts })
  assert.equal(second.id, first.id)
  assert.ok(second.stamp > first.stamp)
  assert.throws(() => w.saveBuild(first), /changed/)
  const empty = w.saveBuild({ ...second, parts: [] })
  assert.deepEqual(w.builds(), [empty])
  w.close()
})

test('creation immediately saves numbered blank and template builds independently', () => {
  const root = temp()
  let w = warehouse(root)
  const blank = w.createBuild()
  const first = w.createBuild('Baseline')
  const second = w.createBuild('Baseline')
  const slim = w.createBuild('Slim')
  assert.deepEqual([blank, first, second, slim].map((b) => b.name),
    ['New Build 1', 'New Baseline Build 1', 'New Baseline Build 2', 'New Slim Build 1'])
  assert.throws(() => w.createBuild('Unknown' as 'Slim'), /template/)
  w.close()
  w = warehouse(root)
  assert.deepEqual(w.builds(), [slim, second, first, blank])
  assert.equal(plan(blank.parts, w.catalog().products).state, 'Needs attention')
  for (const b of [first, second, slim]) {
    const layout = plan(b.parts, w.catalog().products)
    assert.equal(layout.state, 'Valid')
    assert.ok(layout.checks.some((c) => c.result === 'Unknown'))
  }
  w.close()
})

test('only missing required signals need attention, not unused board pins or optional inputs', () => {
  const w = warehouse(temp())
  const products = w.catalog().products
  const { parts } = newBuild('Baseline')
  const layout = () => plan(parts, products)
  assert.ok(layout().free.length)
  assert.equal(layout().state, 'Valid')
  parts.push({ id: 'dht', version: '1', pin: '' })
  assert.equal(layout().state, 'Needs attention')
  assert.deepEqual(layout().unassigned.map((c) => c.part), [2])
  assert.equal(layout().conflict, '')
  parts[2].pin = 'GP6'
  assert.equal(layout().state, 'Valid')
  parts[2].pin = ''
  products.find((p) => p.id === 'dht')!.technical![0].specs.find((s) => s.key === 'Digital bus')!.optional = true
  assert.equal(layout().state, 'Valid')
  w.close()
})
