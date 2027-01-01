import { populate } from '../src/data/profiles.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { warehouse } from '../src/server/store.ts'
import { sheet, status, formatted } from '../src/shared/technical.ts'
import { blank } from '../src/shared/model.ts'
const temp = () => mkdtempSync(join(tmpdir(), 'tech-'))

test('all starter sheets have traceable sources and survive validation', async () => {
  const w = warehouse(temp())
  const products = w.catalog().products
  for (const p of products) {
    const rows = sheet(p, '1').specs
    assert.ok(rows.length > 0, p.id)
    for (const r of rows)
      assert.ok(p.attachments.some((a) => a.id === r.source) && r.location, p.id)
    await w.save(p)
  }
  const display = sheet(products.find((p) => p.id === 'gdey029t94-ft01')!, '1')
  assert.equal(status(display.specs), 'Partial')
  assert.equal(
    formatted(display.specs.find((s) => s.key === 'Operating temperature')!),
    '0 – 50 °C',
  )
  const board = products.find((p) => p.id === 'stm32-t01')!
  const saved = w.catalog().products.find((p) => p.id === board.id)!
  w.remove(saved.id, saved.stamp, 'archive')
  assert.throws(
    () => w.remove(saved.id, w.catalog().products.find((x) => x.id === board.id)!.stamp, 'delete'),
    /Unlink/,
  )
  w.close()
})

test('specifications are version specific, typed and source checked', async () => {
  const root = temp()
  let w = warehouse(root)
  const d = w.catalog().products.find((p) => p.id === 'dht')!
  assert.equal(status(sheet(d, '1').specs), 'Verified')
  await assert.rejects(w.save({ ...d, attachments: [] }), /source/)
  const draft = { ...blank(), name: 'Example', category: 'Custom', versions: ['1', '2'] }
  const base = sheet(draft, '2')
  const write = (specs: typeof base.specs) =>
    w.save({ ...draft, technical: [{ ...base, specs, notes: 'Version two' }] })
  await assert.rejects(write([{ key: 'Width', value: '13' }]), /numeric/)
  await assert.rejects(write([{ key: 'Supply voltage', value: 5, upper: 3 }]), /Maximum/)
  await assert.rejects(
    write([{ key: 'Capability', value: 'Test', reviewed: '2026-12-31' }]),
    /source/,
  )
  await assert.rejects(write([{ key: 'Required', value: 'Host', target: 'missing' }]), /component/)
  const p = await write([
    { key: 'Custom number', label: 'Delay', value: 0, unit: 'ms' },
    { key: 'SPI', value: 'SPI0', pins: ['CLK'], shared: true },
  ])
  const changed = await w.save({
    ...d,
    attachments: d.attachments.map((a) => ({ ...a, url: 'https://example.org/other.pdf' })),
  })
  assert.equal(status(sheet(changed, '1').specs), 'Unverified')
  w.close()
  w = warehouse(root)
  const restored = w.catalog().products.find((x) => x.id === p.id)!
  assert.deepEqual(sheet(restored, '1').specs, [])
  assert.equal(sheet(restored, '2').notes, 'Version two')
  assert.equal(formatted(sheet(restored, '2').specs[0]), '0 ms')
  w.close()
})

test('upgrade uses existing attachment IDs and never restores cleared specifications', async () => {
  const root = temp()
  let w = warehouse(root)
  const p = w.catalog().products.find((p) => p.id === 'feather')!
  w.close()
  delete p.technical
  p.description = 'Local edit'
  p.attachments[0].id = 'local'
  const db = new DatabaseSync(join(root, 'warehouse.sqlite'))
  db.prepare('UPDATE products SET body=? WHERE id=?').run(JSON.stringify(p), p.id)
  db.exec('PRAGMA user_version=2')
  db.close()
  w = warehouse(root)
  const upgraded = w.catalog().products.find((x) => x.id === p.id)!
  assert.equal(upgraded.description, p.description)
  assert.equal(sheet(upgraded, '1').specs[0].source, 'local')
  await w.save({ ...upgraded, technical: [] })
  w.close()
  w = warehouse(root)
  assert.deepEqual(w.catalog().products.find((x) => x.id === p.id)!.technical, [])
  w.close()
})

test('Feather and PoE profiles separate shared buses from exclusive jumper signals', () => {
  const w = warehouse(temp())
  const rows = (id: string) => sheet(w.catalog().products.find((p) => p.id === id)!, '1').specs
  const host = rows('feather')
  const wing = rows('poe')
  assert.deepEqual(host.find((r) => r.key === 'SPI')?.pins, ['SCK GP18', 'MOSI GP19', 'MISO GP20'])
  assert.ok(host.some((r) => r.pins?.includes('D10 GP10') && r.pins.includes('D12 GP12')))
  assert.deepEqual(wing.find((r) => r.key === 'SPI' && r.shared)?.pins, ['SCK', 'MOSI', 'MISO'])
  const cs = wing.find((r) => r.pins?.includes('D10'))!
  assert.equal(cs.shared, false)
  assert.ok(!cs.optional)
  assert.ok(wing.find((r) => r.pins?.includes('D12'))?.optional)
  assert.deepEqual(wing.find((r) => r.key === 'I²C' && r.shared)?.pins, ['SDA', 'SCL'])
  assert.equal(wing.find((r) => r.key === 'I²C address')?.value, '0x50')
  assert.equal(wing.find((r) => r.key === 'Supply voltage')?.value, 3.3)
  assert.equal(wing.find((r) => r.label?.includes('PoE output'))?.value, 5)
  w.close()
})

test('v3 upgrade preserves edits, other revisions and source IDs across restarts', () => {
  const root = temp()
  const w = warehouse(root)
  const parts = w.catalog().products.filter((p) => ['poe', 'feather', 'shim'].includes(p.id))
  w.close()
  const db = new DatabaseSync(join(root, 'warehouse.sqlite'))
  for (const p of parts) {
    p.attachments = p.attachments.slice(0, 1)
    p.technical = undefined
    populate(p, true)
    if (p.id === 'feather') p.technical![0].specs[0].value = 3.2
    p.versions.push('B')
    p.technical!.push({ version: 'B', notes: 'Custom', specs: [] })
    db.prepare('UPDATE products SET body=? WHERE id=?').run(JSON.stringify(p), p.id)
  }
  db.exec('PRAGMA user_version=3')
  db.close()
  for (let i = 0; i < 2; i++) {
    const store = warehouse(root)
    for (const old of parts) {
      const p = store.catalog().products.find((item) => item.id === old.id)!
      if (p.id === 'feather') assert.deepEqual(p, old)
      else {
        assert.equal(p.stamp, old.stamp + 1)
        assert.deepEqual(sheet(p, 'B'), sheet(old, 'B'))
        assert.deepEqual(p.attachments.slice(0, 2), old.attachments)
        if (p.id === 'shim') {
          assert.deepEqual(p.attachments, old.attachments)
          assert.ok(
            sheet(p, '1').specs.some(
              (r) => r.pins?.includes('D10 GP21') && r.pins.includes('D12 GP14'),
            ),
          )
        } else {
          assert.equal(p.attachments.length, 3)
          assert.ok(sheet(p, '1').specs.some((r) => r.value === '0x50'))
        }
      }
    }
    store.close()
  }
})

test('only the original PoE starter name is renamed on upgrade', () => {
  for (const name of ['PoE Ethernet Expansion Board', 'Custom Wing']) {
    const root = temp()
    const initial = warehouse(root)
    const poe = initial.catalog().products.find((p) => p.id === 'poe')!
    initial.close()
    const db = new DatabaseSync(join(root, 'warehouse.sqlite'))
    db.prepare('UPDATE products SET body=? WHERE id=?').run(JSON.stringify({ ...poe, name }), poe.id)
    db.close()
    const upgraded = warehouse(root)
    assert.deepEqual(upgraded.catalog().products.find((p) => p.id === 'poe'),
      name === 'Custom Wing' ? { ...poe, name } : { ...poe, stamp: poe.stamp + 1 })
    upgraded.close()
  }
})
