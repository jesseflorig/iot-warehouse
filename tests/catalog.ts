import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { warehouse } from '../src/server/store.ts'
import { app } from '../src/server/server.ts'
import {
  blank,
  attachment,
  cardCategory,
  detailCategory,
  visible,
  similar,
  matchesTags,
  uniqueTags,
  groupedTags,
  tagCount,
  tagGroup,
} from '../src/shared/model.ts'
import { publicAddress, extension } from '../src/server/files.ts'
test('dashboard groups count each active component once per tag', () => {
  assert.deepEqual(
    groupedTags([
      { ...blank(), tags: 'SPI, I²C, spi, 12V, XYZ' },
      { ...blank(), tags: 'i2c, SPI' },
      { ...blank(), tags: 'SPI, Relay', archived: true },
    ]),
    [
      { group: 'power', entries: [{ name: '12V', count: 1 }] },
      {
        group: 'interface',
        entries: [
          { name: 'I²C', count: 2 },
          { name: 'SPI', count: 2 },
        ],
      },
      { group: 'other', entries: [{ name: 'XYZ', count: 1 }] },
    ],
  )
})
test('tag filters combine exact normalized tags', () => {
  const p = { ...blank(), tags: ' I²C, Lux, LED strip' }
  assert.ok(matchesTags(p, ['i2c', 'lux']))
  assert.ok(!matchesTags(p, ['Lux', 'LED']))
  assert.deepEqual(uniqueTags([' I²C', 'i2c', '', 'Lux']), ['I²C', 'Lux'])
})
test('tag colors follow hardware topics with a neutral fallback', () => {
  assert.equal(tagGroup(' I²C '), 'interface')
  assert.equal(tagGroup('i2c'), tagGroup('SPI'))
  assert.equal(tagGroup('3.3V'), 'power')
  assert.equal(tagGroup('door sensor'), 'sensing')
  assert.equal(tagGroup('LED strip'), 'lighting')
  assert.equal(tagGroup('B0757JN66G'), 'other')
})

test('dashboard counts distinct tags regardless of case, whitespace and empty entries', () => {
  assert.equal(tagCount([]), 0)
  assert.equal(
    tagCount([
      { ...blank(), tags: ' SPI, ,UART,' },
      { ...blank(), tags: 'spi, PWM' },
    ]),
    3,
  )
})

test('cards use singular group labels and preserve custom names', () => {
  assert.equal(cardCategory('Development boards'), 'Development board')
  assert.equal(cardCategory('Sensors / Light'), 'Sensor')
  assert.equal(cardCategory('Actuators / Relays'), 'Actuator')
  assert.equal(cardCategory('GPS'), 'GPS')
})

test('item details keep the full category path with singular labels', () => {
  assert.equal(detailCategory('Development boards'), 'Development board')
  assert.equal(detailCategory('Sensors / Light'), 'Sensor / Light')
  assert.equal(detailCategory('Actuators / Relays'), 'Actuator / Relay')
  assert.equal(detailCategory('Communication / GPS'), 'Communication / GPS')
})

const temp = () => mkdtempSync(join(tmpdir(), 'warehouse-'))
const pdf = (v: string) => Buffer.from('%PDF-1.7 ' + v)
test('seed once, validate product updates, archive, restore and remove', async () => {
  const dir = temp()
  let s = warehouse(dir)
  const items = s.catalog().products
  assert.equal(items.length, 23)
  const actuator = items.find((p) => p.id === 'b0d4yxsnqj')
  assert.equal(actuator?.category, 'Actuator component')
  assert.ok(actuator.technical![0].specs.every((r) => !r.reviewed))
  assert.equal(actuator.technical![0].specs.find((r) => r.label === 'Nominal stroke')?.value, 900)
  assert.equal(items.find((p) => p.id === 'gdey029t94-ft01')?.name, 'Touch E-Paper Display')
  const pir = items.find((p) => p.id === 'b0757jn66g')
  assert.equal(pir?.category, 'Sensor module')
  assert.equal(pir.model, '')
  assert.ok(pir.technical![0].specs.every((r) => !r.reviewed))
  const mini = items.find((p) => p.id === 'b07gjdjv63')
  assert.equal(mini?.maker, 'Onyehn')
  assert.equal(mini.technical![0].specs.find((r) => r.key === 'Supply voltage')?.upper, 12)
  const limit = items.find((p) => p.model === 'SS-5GL')
  assert.equal(limit?.category, 'Inputs')
  assert.deepEqual(limit.technical![0].specs.find((r) => r.key === 'Pin mapping')?.pins, [
    'COM',
    'NO',
    'NC',
  ])
  const rocker = items.find((p) => p.model === 'R5GBLKBLKHF0')
  assert.equal(rocker?.category, 'Inputs')
  assert.equal(
    rocker.technical![0].specs.find((r) => r.key === 'Switching')?.value,
    'DPDT · (ON)–OFF–(ON)',
  )
  const button = items.find((p) => p.model === 'AP19F-10-S-2')
  assert.equal(button?.category, 'Inputs')
  assert.equal(
    button.technical![0].specs.find((r) => r.label === 'Panel cutout diameter')?.value,
    19,
  )
  assert.ok(!button.technical![0].specs.some((r) => r.key === 'Supply voltage'))
  assert.equal(mini.category, 'Sensor module')
  assert.ok(mini.technical![0].specs.every((r) => !r.reviewed))
  assert.ok(!items.some((p) => ['b0csd2k25b', 'b0ccf52dvj'].includes(p.id)))
  const door = items.find((p) => p.id === 'b08lc4wl24')
  assert.equal(door?.category, 'Sensor component')
  assert.equal(door.maker, '')
  assert.ok(door.technical![0].specs.every((r) => !r.reviewed && r.key !== 'Supply voltage'))
  const lock = items.find((p) => p.id === 'adafruit-5065')
  assert.equal(lock?.model, 'HD2728L-12-28A')
  const ratings = lock.technical![0].specs
  assert.equal(ratings.find((r) => r.label === 'Maximum continuous on-time')?.value, 25)
  assert.equal(ratings.find((r) => r.unit === 'mA')?.reviewed, undefined)
  const strike = items.find((p) => p.model === 'SD-995A-D3Q')
  assert.equal(strike?.category, 'Actuator component')
  const duty = strike.technical?.[0].specs.find((r) => r.label === 'Duty cycle')
  assert.match(String(duty?.value), /less than 20 seconds/)
  assert.equal(duty?.source, strike.attachments[1].id)
  const motor = items.find((p) => p.model === '17HS19-2004S1')
  assert.equal(motor?.category, 'Actuator component')
  assert.equal(motor.technical?.[0].specs.find((r) => r.key === 'Rated phase current')?.value, 2000)
  for (const model of ['GDEY029T94-FT01', 'STM32-T01', 'DESPI-F01']) {
    const part = items.find((p) => p.model === model)
    assert.equal(part?.id, model.toLowerCase())
    assert.equal(part.maker, 'Good Display')
    assert.equal(part.attachments.length, model === 'GDEY029T94-FT01' ? 2 : 3)
  }
  const red = items.find((p) => p.id === 'yuji-red')
  assert.equal(red?.category, 'Lighting')
  assert.equal(red.model, 'YJ-SX-RB-2835-24V-01R')
  assert.deepEqual(
    red.attachments.map((a) => a.title),
    ['Product reference', '24 V spec sheet'],
  )
  const strip = items.find((p) => p.id === 'sunwave')
  assert.equal(strip?.category, 'Lighting')
  assert.match(strip.description, /24 V DC/)
  assert.doesNotMatch(strip.tags + strip.description, /12\s*V/i)
  assert.deepEqual(
    strip.attachments.map((a) => a.title),
    ['Product reference', '24 V spec sheet'],
  )
  assert.equal(items.find((p) => p.id === 'bh1750')!.category, 'Sensor module')
  assert.equal(items.find((p) => p.id === 'dht')!.category, 'Sensor component')
  assert.equal(items.find((p) => p.id === 'gps')!.category, 'Communication component')
  const poe = items.find((p) => p.id === 'poe')
  assert.equal(poe?.category, 'Expansion board')
  assert.equal(poe.name, 'PoE FeatherWing')
  assert.equal(poe.tags, 'PoE, Ethernet, W5500, FeatherWing')
  const relay = items.find((p) => p.id === 'relay')
  assert.equal(relay?.name, 'Relay Module')
  assert.equal(relay.category, 'Actuator module')
  assert.deepEqual(blank().versions, ['1'])
  for (const item of items) assert.deepEqual(item.versions, ['1'])
  assert.match(items.find((p) => p.id === 'shim')!.description, /4 MB of flash/)
  for (const item of items) {
    if (item.maker) assert.ok(!item.name.includes(item.maker))
    if (item.id === 'feather') assert.equal(item.name, 'Feather RP2040')
    else if (item.id === 'shim') assert.equal(item.name, 'RP2040 Shim')
    else if (item.model) assert.ok(!item.name.includes(item.model))
    assert.doesNotMatch(item.name, /B0757JN66G|Adafruit 5065|^R5 /)
    assert.doesNotMatch(item.description, /Vanlab|iot-planner|provisional|compatibility checks/i)
  }
  await assert.rejects(s.save(blank()))
  const p = await s.save({ ...blank(), name: 'DHT22', category: 'Sensors' })
  assert.ok(similar(p, items.find((x) => x.id === 'dht')!))
  const updated = await s.save({ ...p, name: 'New', versions: ['1', 'A'] })
  await assert.rejects(s.save(p))
  assert.throws(() => s.remove(updated.id, updated.stamp, 'delete'))
  s.remove(updated.id, updated.stamp, 'archive')
  s.close()
  s = warehouse(dir)
  assert.equal(s.catalog().products.length, 24)
  const archived = s.catalog().products[0]
  assert.ok(archived.archived)
  assert.equal(archived.name, 'New')
  s.remove(archived.id, archived.stamp, 'restore')
  const restored = s.catalog().products[0]
  assert.ok(!restored.archived)
  s.remove(restored.id, restored.stamp, 'archive')
  s.remove(restored.id, s.catalog().products[0].stamp, 'delete')
  assert.equal(s.catalog().products.length, 23)
  s.close()
})
test('shared files, explicit downloads, deduplication and independent pins survive restart', async () => {
  const dir = temp()
  let calls = 0
  let s = warehouse(dir, async () => {
    calls++
    return pdf('one')
  })
  const a = attachment('A', 'https://example.org/test.pdf', 'sheet')
  const b = { ...attachment('B', '', 'sheet'), data: pdf('one').toString('base64') }
  const photo = { ...attachment('', '', 'Photo'), data: 'iVBORw0KGgo=' }
  let p = await s.save({
    ...blank(),
    name: 'Demo',
    category: 'Boards',
    versions: ['A', 'B'],
    attachments: [a, b, photo],
  })
  assert.equal(calls, 0)
  assert.equal(visible(p, 'A').length, 2)
  assert.ok(!visible(p, 'A').some((f) => f.id === b.id))
  p.attachments[0].download = true
  p = await s.save(p)
  assert.equal(calls, 1)
  assert.equal(readdirSync(join(dir, 'documents')).length, 1)
  assert.equal(s.catalog().versions.length, 2)
  p.attachments[0].data = pdf('two').toString('base64')
  p = await s.save(p)
  assert.notEqual(p.attachments[0].pin, p.attachments[1].pin)
  assert.equal(p.attachments[0].doc, p.attachments[1].doc)
  s.close()
  s = warehouse(dir)
  assert.deepEqual(s.catalog().products[0], p)
  assert.equal(s.catalog().versions.length, 3)
  p.attachments[0].pin = p.attachments[1].pin
  p = await s.save(p)
  p.attachments.shift()
  await s.save(p)
  assert.ok(s.file(p.attachments[0].pin))
  s.close()
})
test('file validation and network boundaries', () => {
  for (const ip of ['127.0.0.1', '10.0.0.1', '192.168.1.1', '::1', '169.254.169.254', '172.16.0.1'])
    assert.ok(!publicAddress(ip))
  assert.throws(() => extension(Buffer.from('<html>')))
})
test('HTTP loopback and file opener', async (t) => {
  let opened = ''
  const server = app(temp(), async (path) => {
    opened = path
  }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => {
    server.close()
  })
  const addr = server.address()
  assert.ok(addr && typeof addr === 'object')
  const url = 'http://127.0.0.1:' + addr.port
  const post = (path: string, body: unknown) =>
    fetch(url + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-warehouse': '1' },
      body: JSON.stringify(body),
    })
  assert.equal(
    (await fetch(url + '/api', { headers: { Origin: 'https://other.test' } })).status,
    400,
  )
  assert.equal((await fetch(url + '/save', { method: 'POST' })).status, 400)
  const p = await (
    await post('/save', {
      ...blank(),
      name: 'Board',
      category: 'Boards',
      attachments: [{ ...attachment('', '', 'Sheet'), data: pdf('abc').toString('base64') }],
    })
  ).json()
  const hash = p.attachments[0].pin
  assert.ok((await post('/open', { hash })).ok)
  assert.ok(opened.endsWith(hash + '.pdf'))
  assert.equal((await post('/open', { hash: '../../file' })).status, 400)
})
test('bad attachments leave the saved record unchanged', async () => {
  const store = warehouse(temp())
  const item = store.catalog().products[0]
  for (const bad of [
    { ...attachment('', '', 'empty') },
    { ...attachment('', 'javascript:void(0)', 'wrong scheme') },
    { ...attachment('', '', 'bad bytes'), data: Buffer.from('plain text').toString('base64') },
    { ...attachment('missing', 'https://example.org', 'missing version') },
  ]) {
    await assert.rejects(store.save({ ...item, attachments: [bad] }))
    assert.deepEqual(store.catalog().products[0], item)
  }
  store.close()
})
