import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
const server = await preview({ preview: { host: '127.0.0.1', port: 4233 } })
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 600 },
    hasTouch: true,
  })
  page.setDefaultTimeout(120000)
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e)
    console.error(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 150))
  })
  const base = server.resolvedUrls.local[0]
  await page.goto(base + 'ride/')
  await page.locator('#speed').getByText('0 km/h').waitFor()
  async function shot(name) {
    if (process.env.SCREENSHOTS)
      await page.screenshot({
        path: process.env.SCREENSHOTS + '/' + name + '.jpg',
        quality: 93,
      })
  }
  await shot('Dobato')
  await page.keyboard.down('w')
  await page.waitForFunction(
    () => parseInt(document.querySelector('#speed').textContent) > 4,
  )
  await page.keyboard.up('w')
  await page.keyboard.press('r')
  await page.setViewportSize({ width: 390, height: 740 })
  await page.getByLabel('Destination').selectOption('3')
  await page.locator('#assist').tap()
  await page.getByText('Assist on').waitFor()
  await shot('Bungamati')
  const gas = await page.getByText('Gas', { exact: true }).boundingBox()
  const client = await page.context().newCDPSession(page)
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: gas.x + 20, y: gas.y + 20 }],
  })
  await page.waitForFunction(
    () => parseInt(document.querySelector('#speed').textContent) > 6,
  )
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  })
  await page.waitForFunction(
    () => parseInt(document.querySelector('#speed').textContent) === 0,
  )
  await page.setViewportSize({ width: 900, height: 540 })
  await page.keyboard.press('r')
  await page.getByLabel('Destination').selectOption('5')
  await shot('Bhaisepati')
  await page.getByText('Exit', { exact: true }).click()
  await page.locator('.rideEntry').waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'Keyboard, mobile throttle, route selector and atlas return passed',
  )
} finally {
  await browser.close()
  await server.close()
}
