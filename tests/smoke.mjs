import { existsSync, mkdirSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { chromium } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 4193 } })
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const issues = []
const online = process.env.TEST_IMAGERY === '1'
const output = process.env.SCREENSHOTS
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 700 } })
  page.setDefaultTimeout(90000)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const click = (name) => button(name).click({ timeout: 90000 })
  const check = (name, value = 'true') =>
    button(name)
      .getAttribute('aria-pressed')
      .then((actual) => assert.equal(actual, value))
  const shot = async (name) => {
    if (!output) return
    mkdirSync(output, { recursive: true })
    await page.waitForTimeout(1100)
    await page.screenshot({ path: output + '/' + name + '.jpg', quality: 94 })
  }
  page.on('console', (message) => {
    if (message.text().includes('Residents unavailable'))
      issues.push(message.text())
  })
  page.on('pageerror', (e) => issues.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('net::ERR_FAILED'))
      issues.push(m.text())
  })
  if (!online)
    await page.route('https://server.arcgisonline.com/**', (r) => r.abort())
  await page.goto(server.resolvedUrls.local[0] + '?view=pavilion')
  await button('Start tour').waitFor()
  await page.locator('.loading').waitFor({ state: 'hidden', timeout: 45000 })
  await page.locator('.pin.active').waitFor()
  await shot('overview')
  await check('3D View')
  await click('Start tour')
  assert.equal(await page.locator('.story h2').innerText(), 'Rudrayani Temple')
  await click('Next stop')
  assert.equal(await page.locator('.story h2').innerText(), 'Dey Pukhu')
  await click('Previous stop')
  await click('Close tour')
  await click('Time and weather')
  await click('Rain')
  await check('Rain')
  await page.getByLabel('Hour').fill('21')
  assert.match(await button('Time and weather').textContent(), /9:00 PM/)
  await shot('rain')
  await click('Fog')
  await check('Fog')
  await click('Clear')
  await page.getByLabel('Hour').fill('15.5')
  await click('Time and weather')
  console.log('Tour, weather and time controls passed.')
  await click('Walk')
  await check('Walk')
  const needle = () => page.locator('#needle').getAttribute('style')
  const initial = await needle()
  await page.keyboard.down('ArrowLeft')
  await page.waitForFunction(
    (v) => document.querySelector('#needle').getAttribute('style') !== v,
    initial,
  )
  await page.keyboard.up('ArrowLeft')
  await page.keyboard.press('Space')
  await check('Walk')
  await page.keyboard.down('ShiftRight')
  await page.keyboard.down('w')
  await page.waitForTimeout(900)
  await page.keyboard.up('w')
  await page.keyboard.up('ShiftRight')
  await page.keyboard.press('Escape')
  await check('3D View')
  await click('Satellite')
  await check('Satellite')
  await page.waitForFunction(
    () =>
      [...document.querySelectorAll('.tiles img')].length > 0 &&
      [...document.querySelectorAll('.tiles img')].every((i) => i.complete),
    undefined,
    { timeout: 60000 },
  )
  if (online) {
    const count = await page
      .locator('.tiles img')
      .evaluateAll(
        (list) => list.filter((img) => img.naturalWidth === 256).length,
      )
    console.log(count + ' satellite tiles received')
    assert.equal(count, await page.locator('.tiles img').count())
  } else await page.locator('.tileError').waitFor()
  await page.locator('.swipe').fill('35')
  assert.match(await page.locator('.tiles canvas').getAttribute('style'), /65%/)
  await shot('satellite')
  await click('Street review')
  await check('Street review')
  await page.locator('.swipe').fill('100')
  await click('Zoom out')
  await click('Zoom out')
  await shot('roads')
  await click('Street review')
  console.log('Walk and satellite comparison passed.')
  await page.setViewportSize({ width: 390, height: 844 })
  await click('3D View')
  await click('Reset view')
  await page.waitForTimeout(1250)
  await shot('mobile')
  await click('Tour routes and stops')
  await page.getByText('Street views', { exact: true }).waitFor()
  for (const removed of [
    'Thalachhi doorsteps',
    'Timber gallery',
    'Brick shelter',
    'Temple-side shelter',
  ])
    assert.equal(await button(removed).count(), 0)
  await click('Ponds and spouts')
  assert.match(await page.locator('.story').textContent(), /1 of 3/)
  await click('Close tour')
  for (const [title, id] of [
    ['Rudrayani entrance', 'rudrayani-entrance'],
    ['Rudrayani gajur', 'rudrayani-gajur'],
    ['Neighbours in the square', 'residents'],
    ['Thalachhi Marg', 'lane'],
    ['Pond junction', 'corner'],
    ['Dey Pukhu bank', 'pond'],
    ['Dhungedhara', 'dhungedhara'],
    ['Across the square', 'square'],
    ['Rudrayani chaitya', 'chaitya'],
  ]) {
    await click('Tour routes and stops')
    await click(title)
    assert.equal(new URL(page.url()).searchParams.get('view'), id)
    await button('Show labels').waitFor()
    await shot(id)
  }
  await click('Next viewpoint')
  assert.equal(new URL(page.url()).searchParams.get('view'), 'lane')
  await click('Previous viewpoint')
  assert.equal(new URL(page.url()).searchParams.get('view'), 'chaitya')
  await click('Walk')
  await check('Walk')
  await click('Run')
  await check('Run')
  await click('Jump')
  await click('Run')
  await check('Run', 'false')
  await click('3D View')
  await click('Reset view')
  assert.equal(new URL(page.url()).searchParams.has('view'), false)
  await button('Hide labels').waitFor()
  await click('About and controls')
  await page.getByRole('dialog').waitFor()
  await page.keyboard.press('Escape')
  assert.deepEqual(issues, [])
  console.log('Mobile controls passed. No unexpected browser errors.')
} finally {
  await browser.close()
  server.httpServer.closeAllConnections()
  server.httpServer.close()
}
