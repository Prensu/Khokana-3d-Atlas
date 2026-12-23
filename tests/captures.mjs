import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const p = await browser.newPage()
  p.setDefaultTimeout(90000)
  const issues = []
  p.on('pageerror', (e) => issues.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(0, 400))
  })
  const click = (name) => p.getByRole('button', { name, exact: true }).click()
  const url = process.env.URL || 'http://localhost:4197/'
  for (const [size, width, height] of [
    ['desktop', 1440, 900],
    ['phone', 390, 844],
  ]) {
    if (process.env.PHONE && size !== 'phone') continue
    await p.setViewportSize({ width, height })
    async function shot(id) {
      await p.waitForTimeout(id === 'shikali' ? 3200 : 1800)
      await p.locator('.pin.active').waitFor({ state: 'visible' })
      await p.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => resolve(true)),
            ),
          ),
      )
      await p.screenshot({
        path:
          (process.env.SCREENSHOTS || 'screenshots') +
          '/' +
          size +
          '-' +
          id +
          '.jpg',
        quality: 93,
      })
      console.log(size, id)
    }
    if (process.env.SHIKALI) {
      await p.goto(url + '?story=shikali')
      await p.locator('.loading').waitFor({ state: 'hidden' })
      await p.waitForTimeout(3000)
      await shot('shikali')
      continue
    }
    await p.goto(url + (process.env.MUSEUM ? '?story=light' : ''))
    await p.locator('.loading').waitFor({ state: 'hidden' })
    if (!process.env.MUSEUM) {
      await shot('home')
      await click('Start tour')
      await click('Next stop')
      await shot('dey')
      await click('Next stop')
    }
    await shot('museum')
    for (const hour of ['21', '15.5']) {
      await click('Time and weather')
      await p.getByLabel('Hour').fill(hour)
      await click('Time and weather')
      if (hour === '21') await shot('night')
    }
    if (process.env.MUSEUM) continue
    await click('Next stop')
    await click('Next stop')
    await shot('kha')
    await click('Next stop')
    await shot('shikali')
  }
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
