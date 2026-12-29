import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer } from 'vite'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
})
try {
  const { streetLife, person } = await server.ssrLoadModule('/src/simulation/paths.ts')
  const { residents } = await server.ssrLoadModule('/src/simulation/residents.ts')
  const village = JSON.parse(readFileSync('public/village.json'))
  const s = streetLife(village)
  const data = readFileSync('public/residents.glb')
  const asset = await new GLTFLoader().parseAsync(
    data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
    '',
  )
  const skins = asset.scene.children.filter((m) => m.isSkinnedMesh)
  assert.equal(skins.length, 7)
  assert.equal(new Set(skins.map((m) => m.skeleton)).size, 1)
  assert.deepEqual(
    asset.animations.map((c) => c.name),
    ['Idle', 'Walk', 'Talk', 'Sit', 'Ride'],
  )
  for (const p of s.people) assert(skins.some((o) => o.name === p.look))
  const mixer = new T.AnimationMixer(asset.scene),
    walk = asset.animations[1]
  mixer.clipAction(walk).play()
  // Measure each planted ankle in world space including forward travel.
  for (const [side, start] of [
    ['L', 0],
    ['R', 0.5],
  ]) {
    const first = new T.Vector3()
    for (let j = 0; j <= 100; j++) {
      const t = start + j / 200
      mixer.setTime(walk.duration * t)
      const foot = asset.scene
        .getObjectByName('Foot' + side)
        .getWorldPosition(new T.Vector3())
      foot.z += 1.16 * t
      if (!j) first.copy(foot)
      assert(foot.distanceTo(first) < 0.001, 'foot drift above 1 mm')
    }
  }
  mixer.stopAllAction()
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(70, 1, 0.01, 1000)
  const draw = residents(scene, asset, () => 0, true)
  const group = Array.from({ length: 22 }, (_, i) =>
    person('Jacket', [0, i + 3], 0, 'Walk'),
  )
  assert.equal(draw(group, camera, 0.016).size, 9)
  assert.equal(scene.children.filter((s) => s.visible).length, 9)
  const first = scene.children.find((s) => s.visible && s.position.z === -3)
  const leg = first.getObjectByName('ThighL'),
    initial = leg.quaternion.clone()
  group[0].distance = 0.31
  draw(group, camera, 0.016)
  assert(leg.quaternion.angleTo(initial) > 0.1)
  camera.position.y = 130
  assert.equal(draw(group, camera, 0.016).size, 0)
  const modes = new Set()
  let min = Infinity
  assert(
    s.walkers.filter((w) => Math.hypot(w.actor.x, w.actor.n) < 32).length >= 5,
  )
  for (let i = 0; i < 1800; i++) {
    s.update(i * 0.1, 0.1)
    for (const [k, p] of s.people.entries()) {
      modes.add(p.motion)
      if (i % 3 === 0)
        assert(
          s.clear(p.x, p.n, 0.35),
          p.look + ' inside obstacle at ' + p.x + ',' + p.n,
        )
      for (let j = 0; j < k; j++) {
        const q = s.people[j]
        min = Math.min(min, (p.x - q.x) ** 2 + (p.n - q.n) ** 2)
      }
    }
  }
  assert(min >= 0.9 ** 2)
  assert.equal(modes.size, 4)
  assert(
    s.walkers.every((w) => w.actor.distance > 40),
    'blocked path',
  )
  console.log(
    'Rig, gait, mobile pool and 180 simulated seconds passed for',
    s.people.length,
    'residents. Closest spacing',
    Math.sqrt(min).toFixed(2),
    'm.',
  )
} finally {
  await server.close()
}
