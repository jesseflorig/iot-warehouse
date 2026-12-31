import { createRequire } from 'node:module'
import { once } from 'node:events'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { app } from '../server.ts'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL })
const server = app(mkdtempSync(join(tmpdir(), 'warehouse-ui-')), async () => {}).listen(
  0,
  '127.0.0.1',
)
await once(server, 'listening')
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 910 } })
  page.setDefaultTimeout(3200)
  page.on('pageerror', (e) => console.error(e.message))
  page.on('dialog', (d) => d.accept())
  const button = (name) => page.getByRole('button', { name, exact: true }).click()
  const field = (name) => page.getByLabel(name, { exact: true })
  const text = (t) => page.getByText(t, { exact: true }).first().waitFor()
  await page.goto('http://127.0.0.1:' + server.address().port)
  await text('Feather RP2040')
  await page.locator('.brand img').evaluate((img) => img.decode())
  assert.equal(await page.locator('.brand img').getAttribute('src'), '/warehouse.svg')
  assert.equal(await page.locator('link[rel="icon"]').getAttribute('href'), '/favicon.svg')
  const iconSize = () =>
    page.locator('.brand img').evaluate((img) => [img.clientWidth, img.clientHeight])
  assert.deepEqual(await iconSize(), [48, 48])
  await button('Toggle sidebar')
  assert.deepEqual(await iconSize(), [48, 48])
  const offset = await page.locator('.brand img').evaluate((img) => {
    const icon = img.getBoundingClientRect()
    const sidebar = img.closest('aside').getBoundingClientRect()
    return icon.left + icon.width / 2 - (sidebar.left + sidebar.width / 2)
  })
  assert.ok(Math.abs(offset) <= 1)
  await button('Toggle sidebar')
  const panelHeights = await page.locator('.panels > section').evaluateAll((panels) =>
    panels.map((panel) => panel.getBoundingClientRect().height),
  )
  assert.equal(panelHeights.length, 2)
  assert.equal(panelHeights[0], panelHeights[1])
  if (process.env.SCREENSHOT) await page.screenshot({ path: process.env.SCREENSHOT })
  await button('View catalog')
  await field('Category filter').selectOption('Sensor module')
  assert.equal(await page.locator('.card').count(), 3)
  await text('PIR Motion Sensor Module')
  await text('Mini PIR Motion Sensor')
  await text('Ambient Light Sensor')
  const tagInput = field('Filter by tags')
  await tagInput.fill('i2c')
  await tagInput.press('Enter')
  await tagInput.fill('lu')
  await page.getByRole('option', { name: 'Lux' }).click()
  await page.reload()
  await button('Remove tag Lux')
  await field('Search components').fill('BH17')
  assert.equal(await page.locator('.card').count(), 1)
  await page.locator('.card').click()
  await button('Documents')
  await page.reload()
  await text('Reference PDF')
  await page.goBack()
  await page.locator('.overview').waitFor()
  await page.goForward()
  await text('Reference PDF')
  const crumbs = page.getByRole('navigation', { name: 'Breadcrumb' })
  assert.equal(await crumbs.getByRole('link', { name: 'Dashboard' }).getAttribute('href'), '/')
  await crumbs.getByRole('link', { name: 'Ambient Light Sensor' }).click()
  await page.locator('.overview').waitFor()
  assert.equal(await crumbs.locator('[aria-current]').textContent(), 'Ambient Light Sensor')
  assert.equal(await page.getByText('Back to catalog').count(), 0)
  await crumbs.getByRole('link', { name: 'Catalog' }).click()
  await button('Remove tag I²C')
  assert.equal(await field('Category filter').inputValue(), 'Sensor module')
  assert.equal(await field('Search components').inputValue(), 'BH17')
  await button('Add component')
  await field('Component name').fill('DHT22')
  await text('Open existing')
  await field('Component name').fill('Bench sample')
  await page.getByRole('combobox', { name: 'Category', exact: true }).fill('Sensors')
  await field('Upload files').setInputFiles({
    name: 'sensor.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/w8AAwMCAO+jRZkAAAAASUVORK5CYII=',
      'base64',
    ),
  })
  await button('Save')
  await text('Bench sample')
  await button('Edit')
  await field('Component name').fill('Discard')
  await button('Cancel')
  await text('Bench sample')
  assert.equal(await field('Version').inputValue(), '1')
  await button('+ Add version')
  await page.locator('dialog input').fill('B')
  await button('Save')
  await page.locator('dialog').waitFor({ state: 'detached' })
  await button('Documents')
  await button('Edit attachments')
  await field('Upload files').setInputFiles({
    name: 'B.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4 demo'),
  })
  await button('Save')
  await text('B.pdf')
  await page.reload()
  await text('B.pdf')
  assert.equal(await field('Version').inputValue(), 'B')
  await field('Version').selectOption('1')
  assert.equal(await page.getByText('B.pdf').count(), 0)
  await button('Photographs')
  await text('sensor.png')
  await page.locator('article').getByRole('button', { name: 'Archive', exact: true }).click()
  await page.locator('nav button[title="Archive"]').click()
  await page.locator('.card').first().click()
  await button('Restore')
  await text('No components here yet.')
  await page.reload()
  await page.getByRole('heading', { name: 'Archive' }).waitFor()
  await page.locator('nav button[title="Catalog"]').click()
  await text('Bench sample')
  await page.setViewportSize({ width: 390, height: 844 })
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.goto('http://127.0.0.1:' + server.address().port + '/catalog/shim')
  await page.locator('.overview').waitFor()
  await page.getByText(/The RP2040 Shim is/).waitFor()
  assert.equal(await page.getByText(/Provisional GPIO routing/i).count(), 0)
  await button('Edit specifications')
  await page.getByRole('combobox', { name: 'Add specification', exact: true }).selectOption('Width')
  await field('Value or minimum mm').fill('22')
  await page.getByRole('textbox', { name: 'Technical notes', exact: true }).fill('Bench measurement')
  await button('Save')
  await text('22 mm')
  await page.reload()
  await text('Bench measurement')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  console.log('Browser workflow passed')
} finally {
  await browser.close()
  server.close()
}
