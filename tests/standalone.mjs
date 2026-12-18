import { chromium } from 'playwright'
import { readFileSync, existsSync } from 'node:fs'
import { createServer } from 'node:http'
import assert from 'node:assert/strict'
const html = readFileSync(new URL('../Khokana-Atlas.html', import.meta.url))
const server = createServer((req, res) => {
  if (req.url === '/Khokana-Atlas.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end(html)
  } else {
    res.writeHead(404)
    res.end()
  }
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 920 } })
  const errors = []
  const url =
    'http://127.0.0.1:' + server.address().port + '/Khokana-Atlas.html'
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (req) => {
    if (req.url() !== url && !req.url().startsWith('data:'))
      errors.push(req.url())
  })
  await page.goto(url)
  await page.locator('.loading').waitFor({ state: 'hidden' })
  await page.locator('.pin.active').waitFor()
  if (process.env.SCREENSHOTS)
    await page.screenshot({
      path: process.env.SCREENSHOTS + '/overview.jpg',
      quality: 94,
    })
  await page.getByText('Walk', { exact: true }).click()
  await page.locator('.pad').waitFor()
  if (process.env.SCREENSHOTS)
    await page.screenshot({
      path: process.env.SCREENSHOTS + '/walk.jpg',
      quality: 94,
    })
  assert.deepEqual(errors, [])
  console.log('Single HTML rendered 3D and Walk with no additional requests.')
} finally {
  await browser.close()
  server.closeAllConnections()
  server.close()
}
