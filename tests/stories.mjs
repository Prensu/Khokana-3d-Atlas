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
  const assets = new Set()
  p.on('response', (r) => {
    if (r.ok() && r.url().endsWith('.mp3'))
      assets.add(new URL(r.url()).pathname)
  })
  await p.addInitScript(() => {
    window.heard = []
    document.addEventListener(
      'timeupdate',
      (e) => {
        const a = e.target
        if (
          a instanceof HTMLAudioElement &&
          a.currentTime > 0.25 &&
          !a.error &&
          a.duration > 5
        )
          window.heard.push(new URL(a.currentSrc).pathname)
      },
      true,
    )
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
  async function play(name, file) {
    await button('Play ' + name).click()
    await p.waitForFunction((f) => window.heard.includes(f), file)
    assert(assets.has(file))
    console.log('Audio advanced', file)
  }
  assert.equal(await p.locator('.accounts a').count(), 0)
  await play('Bhim Lal Maharjan', '/bhim-lal.mp3')
  await play('Kanchha Maharjan', '/kanchha.mp3')
  await button('Village sounds').click()
  assert.equal(
    await button('Village sounds').getAttribute('aria-pressed'),
    'false',
  )
  await button('Village sounds').click()
  await button('Next stop').click()
  assert.equal(await p.locator('.story h2').innerText(), 'Kha Pukhu')
  assert.equal(await p.locator('.accounts').count(), 0)
  await button('Previous stop').click()
  await button('Previous stop').click()
  assert.equal(new URL(p.url()).searchParams.get('story'), 'light')
  assert.equal(await p.locator('.story h2').innerText(), 'Khokana Museum')
  await play('Madan Krishna Maharjan', '/madan-krishna.mp3')
  await button('Previous stop').click()
  await p
    .getByText(/Dey Pukhu means God’s Pond|Dey Pukhu means God's Pond/)
    .waitFor()
  await button('Previous stop').click()
  await p
    .locator('.story')
    .getByText(/Shikali Jatra/)
    .waitFor()
  await button('Village sounds').waitFor({ state: 'detached' })
  assert.equal(await p.getByText(/Oil press thumps/).count(), 0)
  assert(!assets.has('/temple-bell.mp3'))
  assert(
    !(await p.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .some((e) => e.name.endsWith('/temple-bell.mp3')),
    )),
  )
  assert.deepEqual(issues, [])
  console.log('Passed stories and sound captions')
} finally {
  await b.close()
}
