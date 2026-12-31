import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { warehouse } from '../store.ts'
import { sheet, status, formatted } from '../technical.ts'
import { blank } from '../model.ts'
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
