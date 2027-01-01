import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { devServer } from '../src/server/dev.ts'
import { newBuild } from '../src/shared/builds.ts'

test('development UI and protected warehouse API share one loopback origin', async (t) => {
  const server = await devServer(mkdtempSync(join(tmpdir(), 'iot-dev-test-')))
  t.after(() => {
    server.close()
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  assert.ok(address && typeof address === 'object')
  const origin = 'http://127.0.0.1:' + address.port
  const page = await fetch(origin + '/workbench/build-editor/new', { headers: { Accept: 'text/html' } })
  const html = await page.text()
  assert.match(html, /\/@vite\/client/)
  assert.match(html, /\/@react-refresh/)
  const foreign = await fetch(origin + '/api', { headers: { Origin: 'https://other.test' } })
  assert.equal(foreign.status, 400)
  const save = await fetch(origin + '/build', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json', 'x-warehouse': '1' },
    body: JSON.stringify({ ...newBuild('Baseline'), name: 'Dev test' }),
  })
  assert.ok(save.ok)
  assert.equal((await (await fetch(origin + '/api')).json()).builds[0].name, 'Dev test')
})
