import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  })
  p.setDefaultTimeout(90000)
  const issues = []
  // Test speech dispatch without requiring an OS voice on headless Linux.
  await p.addInitScript(() => {
    window.spoken = []
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        speak(u) {
          window.spoken.push(u.text)
        },
        cancel() {},
      },
    })
  })
  p.on('pageerror', (e) => issues.push(e.message))
  const button = (name) => p.getByRole('button', { name, exact: true })
  await p.goto((process.env.URL || 'http://127.0.0.1:4197/') + '?story=oil')
  await p.locator('.loading').waitFor({ state: 'hidden' })
  await button('Village sounds').click()
  for (const name of ['Seed', 'Roast', 'Press', 'Oil']) {
    await button(name).click()
    await p.getByText(/Oil press thumps/).waitFor()
    assert.equal(await button(name).getAttribute('aria-pressed'), 'true')
    if (process.env.SCREENSHOTS)
      await p.screenshot({
        path: process.env.SCREENSHOTS + '/' + name + '.jpg',
      })
    console.log(name)
  }
  const account = p.locator('.account').first()
  await account.locator('summary').click()
  await account.getByText(/kharpan/).waitFor()
  await button('Read aloud').click()
  assert.match(await p.evaluate(() => window.spoken[0]), /Bhim Lal/)
  await button('Stop narration').click()
  await button('Next stop').click()
  await p
    .locator('.story')
    .getByText(/In the story of Bijuli Ghar/)
    .waitFor()
  await button('Previous stop').click()
  await button('Previous stop').click()
  await p.getByText(/23 May 1996/).waitFor()
  await button('Previous stop').click()
  await p
    .locator('.story')
    .getByText(/Each year, Sikali/)
    .waitFor()
  await p.getByText(/Temple bell rings/).waitFor()
  await button('Village sounds').click()
  assert.equal(
    await button('Village sounds').getAttribute('aria-pressed'),
    'false',
  )
  assert.deepEqual(issues, [])
  console.log('Passed stories and sound captions')
} finally {
  await b.close()
}
