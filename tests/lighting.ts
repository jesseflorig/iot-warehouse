import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { seed } from '../src/data/seed.ts'
import { warehouse } from '../src/server/store.ts'
import { newBuild, type Part } from '../src/shared/builds.ts'
import { plan } from '../src/shared/connections.ts'
import { effectiveLighting, type Supply } from '../src/shared/lighting.ts'
import { syncAssembly } from '../src/shared/assemblies.ts'

function circuit(supply: Supply): Part[] {
  return [
    { id: 'dimmer', version: '1', uid: 'driver', pin: '', lighting: { supply } },
    { id: 'yuji-red', version: '1', pin: '', lighting: { channels: { Red: 'driver' } } },
  ]
}

test('strip voltage is traced through the selected dimmer, separately from control and current', () => {
  const products = seed()
  const path = (s: Supply) => plan(circuit(s), products).checks
  assert.ok(
    path('24V').some(
      (c) => c.part === 1 && c.result === 'Pass' && c.message.includes('24 V → Dimmer'),
    ),
  )
  assert.ok(
    path('24V').some(
      (c) => c.part === 1 && c.result === 'Unknown' && c.message.includes('dimmer voltage'),
    ),
  )
  assert.ok(path('12V').some((c) => c.part === 1 && c.result === 'Conflict'))
  assert.ok(
    path('PoE').some(
      (c) => c.part === 1 && c.result === 'Unknown' && c.message.includes('source voltage unknown'),
    ),
  )
  const poe = [...newBuild('Baseline').parts, ...circuit('PoE')]
  assert.match(plan(poe, products).conflict, /PoE · 5 V/)
  const strip = products.find((p) => p.id === 'yuji-red')!
  delete strip.technical![0].specs.find((r) => r.key === 'Supply voltage')!.reviewed
  assert.ok(!path('24V').some((c) => c.part === 1 && c.result === 'Pass'))
})

test('builds retain wiring conflicts while malformed supply values are rejected', () => {
  const w = warehouse(mkdtempSync(join(tmpdir(), 'light-')))
  const b = { ...newBuild('Baseline'), name: 'Test' }
  b.parts.push(...circuit('12V'))
  assert.match(plan(w.saveBuild(b).parts, w.catalog().products).conflict, /requires 24 V/)
  b.parts[2].lighting = { supply: 'invalid' as Supply }
  assert.throws(() => w.saveBuild(b), /Invalid dimmer supply/)
  b.parts[2].lighting = { supply: '24V' }
  b.parts[3].lighting = { channels: { Red: 'missing' } }
  assert.match(plan(w.saveBuild(b).parts, w.catalog().products).conflict, /unavailable/)
  b.parts[3] = {
    id: 'sunwave',
    version: '1',
    pin: '',
    lighting: { channels: { Warm: 'driver', Cool: 'driver' } },
  }
  assert.match(plan(w.saveBuild(b).parts, w.catalog().products).conflict, /already assigned/)
  b.parts[3].lighting = { channels: { Cool: 'driver' } }
  w.saveBuild(b)
  assert.equal(w.builds()[0].parts[3].lighting?.channels?.Cool, 'driver')
  w.close()
})

test('linked assembly routes stay local and build overrides survive edits and restart', () => {
  const root = mkdtempSync(join(tmpdir(), 'light-'))
  let w = warehouse(root)
  const original = w.assemblies()[0]
  const driver = original.members[2].key!
  original.members[2].lighting = { supply: '24V' }
  original.members[4].lighting = { channels: { Red: driver } }
  const a = w.saveAssembly(original).saved
  const b = { ...newBuild('Baseline'), name: 'Lighting' }
  for (const name of ['Entry', 'Galley']) {
    const first = {
      id: 'dimmer',
      version: '1',
      pin: '',
      link: {
        id: a.id,
        revision: a.revision,
        instance: name,
        name,
        member: a.members[0].key!,
      },
    }
    b.parts.push(...syncAssembly([first], a))
  }
  b.parts[4].lighting = { supply: '24V' }
  b.parts[6].lighting = { channels: { Red: 'Entry/' + driver } }
  assert.equal(plan(b.parts, w.catalog().products).conflict, '')
  w.saveBuild(b)
  const changed = structuredClone(a)
  changed.members[2].lighting = { supply: '12V' }
  assert.throws(() => w.saveAssembly(changed), /requires 24 V/)
  changed.members[2].lighting = undefined
  w.saveAssembly(changed)
  w.close()
  w = warehouse(root)
  const { parts } = w.builds()[0]
  assert.equal(effectiveLighting(parts[4]).supply, '24V')
  assert.equal(effectiveLighting(parts[9]).supply, undefined)
  assert.equal(effectiveLighting(parts[6]).channels.Red, 'Entry/' + driver)
  assert.equal(effectiveLighting(parts[11]).channels.Red, 'Galley/' + driver)
  w.close()
})

test('a board GPIO drives PWM/CTRL independently of the switched 24 V supply', () => {
  const products = seed()
  const parts = [...newBuild('Baseline').parts, ...circuit('24V')]
  const layout = () => plan(parts, products)
  assert.ok(layout().checks.some((c) => c.message.includes('PWM/CTRL · no development board')))
  parts[2].pin = 'GP10'
  assert.match(layout().conflict, /already reserved/)
  parts[2].pin = 'GP6'
  const { checks, resources } = layout()
  assert.equal(resources.find((r) => r.gpio === 'GP6')?.uses[0].role, 'PWM/CTRL')
  assert.ok(checks.some((c) => c.part === 2 && c.message.includes('GP6 → PWM/CTRL')))
  assert.ok(!checks.some((c) => c.part === 2 && c.message.includes('host input')))
  assert.ok(checks.some((c) => c.part === 3 && c.result === 'Pass' && c.message.includes('24 V')))
})

test('a complete strip power path still needs the dimmer control pin', () => {
  const products = seed()
  const parts = [...newBuild('Baseline').parts, ...circuit('24V')]
  const layout = () => plan(parts, products)
  assert.equal(layout().state, 'Needs attention')
  assert.match(layout().unassigned[0].message, /PWM/)
  parts[2].pin = 'GP6'
  assert.equal(layout().state, 'Valid')
  parts[3].lighting = undefined
  assert.equal(layout().state, 'Needs attention')
  assert.match(layout().unassigned[0].message, /Red input/)
})
