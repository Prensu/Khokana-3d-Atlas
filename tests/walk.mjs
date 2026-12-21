import { strict as assert } from 'node:assert'
import { PerspectiveCamera, Vector3 } from 'three'
import { createServer } from 'vite'
import { readFileSync } from 'node:fs'

// Exercise the same walk integrator without depending on display frame rate.
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
})
try {
  const { Atlas, squareViews } = await server.ssrLoadModule('/src/engine.ts')
  const {
    gallerySite,
    shrineSite,
    pondSite,
    southSite,
    millSite,
    galleryWay,
    onMonument,
  } = await server.ssrLoadModule('/src/layout.ts')
  const { inside, places } = await server.ssrLoadModule('/src/data.ts')
  const data = JSON.parse(readFileSync('public/village.json', 'utf8'))
  const buildings = data.buildings.filter((h) => h[4] !== galleryWay)
  const pond = data.areas.filter(([, kind]) => kind === 'water').map(([p]) => p)
  assert(
    inside(
      gallerySite.x,
      gallerySite.n,
      data.buildings.find((h) => h[4] === galleryWay)[0],
    ),
  )
  assert.deepEqual(places[2].at, [millSite.x, millSite.n])
  for (const site of [gallerySite, shrineSite, pondSite, southSite, millSite]) {
    const { x, n, w, d, angle } = site
    assert(onMonument(x, n))
    for (const u of [-w, 0, w])
      for (const v of [-d, 0, d]) {
        const a = x + u * Math.cos(angle) + v * Math.sin(angle),
          b = n + u * Math.sin(angle) - v * Math.cos(angle)
        assert(!pond.some((p) => inside(a, b, p)), 'building in pond')
        const conflict = buildings.find(([p]) => inside(a, b, p))
        assert(
          !conflict,
          'site ' +
            x +
            ',' +
            n +
            ' intersects ' +
            conflict?.[4] +
            ' at ' +
            a +
            ',' +
            b,
        )
      }
  }
  for (const {
    id,
    eye: [x, , z],
  } of squareViews) {
    assert(
      !onMonument(x, -z) && !buildings.some(([p]) => inside(x, -z, p)),
      id + ' camera inside a building',
    )
  }
  const atlas = Object.assign(Object.create(Atlas.prototype), {
    mode: 'Walk',
    cam: new PerspectiveCamera(),
    keys: new Set(),
    pitch: 0,
    yaw: 0,
    lift: 0,
    velocity: 0,
    ground: () => 0,
    water: [],
    lots: [],
  })
  const overview = squareViews.find((view) => view.id === 'square')
  atlas.square = overview
  atlas.eye = new Vector3().fromArray(overview.eye)
  atlas.anchor = new Vector3().fromArray(overview.target)
  atlas.walkAt()
  assert.deepEqual(atlas.position, [19, -3.25])
  atlas.yaw = 0
  const p = atlas.cam.position
  p.set(65, 1.72, 0)
  atlas.jump()
  for (let i = 0; i < 27; i++) atlas.move(1 / 60)
  assert(p.y > 2.78 && p.y < 2.86)
  const vy = atlas.velocity
  atlas.jump()
  assert.equal(atlas.velocity, vy)
  for (let i = 0; i < 36; i++) atlas.move(1 / 60)
  assert.equal(p.y, 1.72)
  for (const shift of ['', 'ShiftLeft', 'ShiftRight', 'touch']) {
    p.z = 0
    atlas.keys = new Set(['KeyW', shift])
    atlas.running = shift === 'touch'
    for (let i = 0; i < 60; i++) atlas.move(1 / 60)
    assert(Math.abs(p.z + (shift ? 6 : 2.7)) < 0.001)
  }
  console.log(
    'Landmark sites, camera locations, jump, landing and running passed.',
  )
} finally {
  await server.close()
}
