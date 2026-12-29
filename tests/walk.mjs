import { strict as assert } from 'node:assert'
import { PerspectiveCamera, Vector3, MeshLambertMaterial, Scene } from 'three'
import { createServer } from 'vite'
import { readFileSync } from 'node:fs'

// Exercise the same walk integrator without depending on display frame rate.
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
})
try {
  const { Atlas, squareViews } = await server.ssrLoadModule('/src/engine/engine.ts')
  const {
    gallerySite,
    shrineSite,
    pondSite,
    dharaSite,
    southSite,
    millSite,
    galleryWay,
    onMonument,
  } = await server.ssrLoadModule('/src/world/layout.ts')
  const { inside, places, streetLine, terrain } =
    await server.ssrLoadModule('/src/world/data.ts')
  const data = JSON.parse(readFileSync('public/village.json', 'utf8'))
  const { elevations } = await server.ssrLoadModule('/src/world/frontages.ts')
  for (const [id, style] of Object.entries(elevations)) {
    const source = data.buildings.find((h) => h[4] === Number(id))
    assert(
      source && source[2] === 'estimate',
      'do not replace measured heights',
    )
    assert(style.street.every((i) => i >= 0 && i < source[0].length))
  }
  const height = terrain(
    JSON.parse(readFileSync('public/height.json', 'utf8')),
    data,
  )
  assert.equal(height(0, 0), 0)
  assert.equal(height(18.7, 28.9), 0)
  assert(height(27, -6) < height(19, -3))
  assert(data.roads.some(([line]) => streetLine(line).length > line.length))
  for (const [line] of data.roads) {
    const path = streetLine(line)
    assert.deepEqual(path[0], line[0])
    assert.deepEqual(path.at(-1), line.at(-1))
    assert(path.flat().every(Number.isFinite))
  }
  console.log('Frontage links, local grades and street endpoints passed.')
  const buildings = data.buildings.filter((h) => h[4] !== galleryWay)
  const pond = data.areas.filter(([, kind]) => kind === 'water').map(([p]) => p)
  assert(
    inside(
      gallerySite.x,
      gallerySite.n,
      data.buildings.find((h) => h[4] === galleryWay)[0],
    ),
  )
  assert.deepEqual(places.find((p) => p.id === 'oil').at, [
    millSite.x,
    millSite.n,
  ])
  for (const site of [
    gallerySite,
    shrineSite,
    pondSite,
    dharaSite,
    southSite,
    millSite,
  ]) {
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
  const { Clearance, nearWall } =
    await server.ssrLoadModule('/src/engine/clearance.ts')
  // Follow both offset lanes, including turnarounds and long spans with
  // endpoints outside the obstacle. Allow for bumpers, wheels and railings.
  const { vehicleRoutes } = await server.ssrLoadModule('/src/simulation/routes.ts')
  const routes = vehicleRoutes(data)
  assert(routes.length > 0)
  const { clearance: streetClear } = await server.ssrLoadModule('/src/simulation/paths.ts')
  const review = vehicleRoutes(data, true)
  const allowed = new Set(data.streets.filter((s) => s[2]).map((s) => s[0]))
  for (const runs of [routes, review]) {
    const radius = runs === routes ? 2.94 : 1.09
    const fits = streetClear(data, radius)
    for (const { path, way } of runs) {
      assert(allowed.has(way) && way !== 385614911)
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1],
          b = path[i]
        const count = Math.ceil(a.distanceTo(b) / 0.2)
        for (let j = 0; j <= count; j++) {
          const p = a.clone().lerp(b, j / count)
          assert(fits(p.x, -p.z, radius), 'obstruction on way ' + way)
        }
      }
    }
  }
  assert(review.length > 0)
  console.log(
    'Street review',
    review.length,
    'sections,',
    Math.round(review.reduce((s, r) => s + r.len, 0)),
    'metres',
  )
  const [tx, tn] = places.find((place) => place.id === 'temple').at
  for (const { path } of routes) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i]
      const dir = b.clone().sub(a).normalize()
      const count = Math.ceil(a.distanceTo(b) / 0.2)
      for (let j = 0; j <= count; j++) {
        const p = a.clone().lerp(b, j / count)
        for (const lane of [-0.92, 0.92, -0.78, 0.78]) {
          const x = p.x + lane * dir.z,
            n = -p.z + lane * dir.x
          assert(Math.hypot(x - tx, n - tn) >= 9.4, 'vehicle at temple')
          assert(
            !pond.some((ring) => nearWall(x, n, ring, 2.4)),
            'vehicle at pond',
          )
        }
      }
    }
  }
  const crossing = vehicleRoutes({
    buildings: [],
    streets: [[1, 'residential', true]],
    roads: [
      [
        [
          [-100, 0],
          [100, 0],
        ],
        4,
      ],
    ],
    areas: [
      [
        [
          [44, -4],
          [48, -4],
          [48, 4],
          [44, 4],
        ],
        'water',
      ],
    ],
  })
  assert.equal(crossing.length, 2) // The short middle section is discarded.
  assert(crossing[0].path.at(-1).x < -10 && crossing[1].path[0].x > 51)
  console.log('Checked both lanes on', routes.length, 'vehicle routes')
  const { Builder, buildings: generate } =
    await server.ssrLoadModule('/src/engine/mesh.ts')
  const { heritage } = await server.ssrLoadModule('/src/landmarks/heritage.ts')
  const { squareBuilding } = await server.ssrLoadModule('/src/landmarks/square.ts')
  const {
    shikali,
    museumSite,
    grounds,
    falchaAngle,
    westTrack,
    museumForecourt,
  } = await server.ssrLoadModule('/src/world/layout.ts')
  assert.deepEqual(
    places.map((p) => p.id),
    ['temple', 'pond', 'light', 'oil', 'kha', 'shikali', 'fields', 'hiti'],
  )
  assert(atlas.clear(shikali.x, shikali.n - 15))
  assert(!atlas.clear(shikali.x + 151, shikali.n))
  assert(!atlas.clear(shikali.x, shikali.n))
  for (const [u, v] of Object.values(grounds)) {
    assert(!atlas.clear(shikali.x + u, shikali.n - v))
    assert(Math.hypot(u, v) < shikali.radius)
  }
  const [fu, fv] = grounds.falcha
  // All three control points of the quadratic track must lie to the right
  // of the eave, allowing for the painted edges and a strip of grass.
  const [startX, startZ, bendX, bendZ] = westTrack
  for (const [u, v] of [
    [startX, startZ],
    [bendX, bendZ],
    [0, 6],
  ]) {
    const right =
      (u - fu) * Math.cos(falchaAngle) - (v - fv) * Math.sin(falchaAngle)
    assert(right > 6.86 + 1.45 + 0.5, 'falcha must stay left of the track')
  }
  assert(
    atlas.clear(shikali.x - 53, shikali.n - 2),
    'old falcha footprint is open',
  )
  assert(
    atlas.clear(shikali.x - 53, shikali.n + 16),
    'previous falcha site is open',
  )
  assert(
    !atlas.clear(
      shikali.x + fu + 5 * Math.cos(falchaAngle),
      shikali.n - fv + 5 * Math.sin(falchaAngle),
    ),
    'rotated falcha end wall',
  )
  assert(
    atlas.clear(
      shikali.x + fu + 4 * Math.sin(falchaAngle),
      shikali.n - fv - 4 * Math.cos(falchaAngle),
    ),
    'falcha approach is clear',
  )
  assert(atlas.clear(shikali.x - 30, shikali.n + 12))
  assert(height(shikali.x, shikali.n) > height(shikali.x - 100, shikali.n))
  assert.equal(
    data.buildings.filter((h) => museumForecourt.has(h[4])).length,
    5,
  )
  const block = [
    [0, 0],
    [2, 0],
    [2, 2],
    [0, 2],
  ]
  assert(nearWall(2.39, 1, block))
  assert(!nearWall(2.41, 1, block))
  atlas.lots = buildings.map(([p]) => ({
    p,
    x: -500,
    u: 500,
    n: -500,
    v: 500,
  }))
  atlas.water = pond
  for (let stage = 0; stage < 4; stage++) {
    atlas.cam.position.set(0, 0, 0)
    atlas.inspectMill(stage)
    assert(
      atlas.clear(...atlas.position),
      'mill stage ' + stage + ' too close to wall',
    )
  }
  for (const [i, place] of places.entries()) {
    atlas.walkAt(i)
    assert(atlas.clear(...atlas.position), place.name + ' walk entry blocked')
  }
  atlas.lots = []
  atlas.water = []
  const roofs = new Clearance(),
    scene = new Scene()
  const mat = new MeshLambertMaterial()
  const builder = new Builder(
    scene,
    new Proxy({}, { get: () => mat }),
    height,
    roofs,
  )
  globalThis.innerWidth = 1440
  let tankCount = 0
  const drum = builder.drum.bind(builder)
  builder.drum = (pos, r, h, color, ...args) => {
    if (color === 0x817971) {
      tankCount++
      assert(Math.hypot(pos[0], pos[2]) > 60)
    }
    drum(pos, r, h, color, ...args)
  }
  generate(
    builder,
    data,
    (b, house) => house[4] === museumSite.way || squareBuilding(b, house),
  )
  assert.equal(tankCount, 8)
  const templeIndex = roofs.boxes.length
  heritage(builder)
  const templeBounds = roofs.boxes[templeIndex]
  const templePin = places.find((place) => place.id === 'temple')
  assert(
    templeBounds.max.y > 18 && templeBounds.max.y < templePin.height,
    'temple marker clears the raised canopy',
  )
  const gajur = squareViews.find((v) => v.id === 'rudrayani-gajur')
  assert(templeBounds.containsPoint(new Vector3(...gajur.target)))
  assert(
    gajur.target[1] > 16,
    'gajur view targets the crown above the top roof',
  )
  const entrance = squareViews.find((v) => v.id === 'rudrayani-entrance')
  assert(
    atlas.clear(entrance.eye[0], -entrance.eye[2]),
    'entrance viewpoint has walk clearance',
  )
  const dhara = scene.getObjectByName('Dhungedhara stonework')
  assert(dhara?.isMesh && dhara.geometry.index, 'missing carved spout')
  for (const attr of Object.values(dhara.geometry.attributes))
    assert(attr.array.every(Number.isFinite), 'invalid stonework vertex')
  const view = squareViews.find((v) => v.id === 'dhungedhara')
  assert(atlas.clear(view.eye[0], -view.eye[2]), 'dhara approach blocked')
  assert(!atlas.clear(dharaSite.x, dharaSite.n), 'wall must block walking')
  const alongSpout = (distance) => [
    dharaSite.x + distance * Math.sin(dharaSite.angle),
    dharaSite.n - distance * Math.cos(dharaSite.angle),
  ]
  const shop = data.buildings.find((house) => house[4] === 428846637)
  // Check the full wall and both projecting piers against the shop verge.
  for (const side of [-1, 1]) {
    for (const end of [-dharaSite.d, dharaSite.d]) {
      const [x, n] = alongSpout(end)
      assert(
        !nearWall(
          x + side * dharaSite.w * Math.cos(dharaSite.angle),
          n + side * dharaSite.w * Math.sin(dharaSite.angle),
          shop[0],
          1.6,
        ),
        'dhara must leave room beyond the shop threshold',
      )
    }
  }
  assert(atlas.clear(24.09, 16.13), 'previous dhara site is open')
  assert.equal(dhara.rotation.y, pondSite.angle - Math.PI / 2)
  assert.deepEqual(dhara.scale.toArray(), [1.15, 1.15, 1.15])
  assert(atlas.clear(...alongSpout(2.85)), 'lane in front of spout stays open')
  const [fx, fn] = alongSpout(6)
  const dx = fx - pondSite.x,
    dn = fn - pondSite.n
  const c = Math.cos(pondSite.angle),
    s = Math.sin(pondSite.angle)
  assert(
    Math.abs(dx * c + dn * s) < pondSite.w &&
      Math.abs(dx * s - dn * c) < pondSite.d,
    'spout points towards the pond falcha',
  )
  assert(scene.children.some((m) => m.isInstancedMesh))
  assert(roofs.boxes.length > 0)
  for (const mesh of scene.children) {
    if (!mesh.isMesh) continue
    assert.equal(mesh.material.opacity, 1)
    assert.equal(mesh.material.transparent, false)
    assert.equal(mesh.material.onBeforeCompile, mat.onBeforeCompile)
  }
  let count = 0
  for (const {
    at: [x, n],
  } of places.filter((p) => ['temple', 'pond'].includes(p.id))) {
    for (let i = 0; i < 360; i++) {
      const angle = (i * Math.PI) / 180
      for (const radius of [2, 6, 12, 15, 20, 25, 30, 40, 60]) {
        const eye = new Vector3(
          x + radius * Math.cos(angle),
          2,
          -n + radius * Math.sin(angle),
        )
        eye.y = roofs.floor(eye.x, eye.z, eye.y)
        for (const box of roofs.boxes) {
          if (
            eye.x >= box.min.x - 1 &&
            eye.x <= box.max.x + 1 &&
            eye.z >= box.min.z - 1 &&
            eye.z <= box.max.z + 1
          )
            assert(eye.y >= box.max.y + 3 - 1e-6)
        }
        count++
      }
    }
  }
  console.log(
    count,
    'orbit and zoom positions cleared model roofs. Opaque materials and tank counts passed.',
  )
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
