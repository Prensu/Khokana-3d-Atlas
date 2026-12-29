import * as T from 'three'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import type { Ground } from '../engine/mesh'
import type { Motion, Person } from './paths'

const cycleMetres = 1.16
function softContact() {
  const size = 48,
    pixels = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const r =
      Math.hypot(
        ((i % size) + 0.5) / size - 0.5,
        (Math.floor(i / size) + 0.5) / size - 0.5,
      ) * 2
    pixels.set(
      [255, 255, 255, Math.round(160 * Math.max(0, 1 - r * r) ** 3)],
      i * 4,
    )
  }
  const map = new T.DataTexture(pixels, size, size)
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return new T.Mesh(
    new T.PlaneGeometry(1.12, 1.44).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map,
      color: 0x281f1d,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetUnits: -1,
      polygonOffsetFactor: -1,
    }),
  )
}

export function residents(
  scene: T.Scene,
  asset: GLTF,
  ground: Ground,
  mobile: boolean,
) {
  const skins = asset.scene.children.filter(
    (o): o is T.SkinnedMesh => o instanceof T.SkinnedMesh,
  )
  const outfits = new Map(skins.map((m) => [m.name, m.geometry]))
  // Keep just one skin attached when cloning. GPU mesh buffers and all
  // animation clips are shared. Each independent pose needs its own bones.
  const template = new T.Group()
  template.add(asset.scene.getObjectByName('Hips')!, skins[0])
  const contact = softContact()
  function slot() {
    const root = clone(template)
    const mesh = root.children[1] as T.SkinnedMesh
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    const shade = contact.clone()
    root.add(shade)
    scene.add(root)
    const mixer = new T.AnimationMixer(root)
    const actions = new Map(
      asset.animations.map((c) => [c.name, mixer.clipAction(c)]),
    )
    const walk = actions.get('Walk')!
    walk.paused = true
    let current: Motion | undefined
    let previous: T.AnimationAction | undefined
    let owner: Person | undefined
    let elapsed = 0
    function render(p: Person, dt: number, far: boolean) {
      if (owner !== p) {
        mixer.stopAllAction()
        owner = p
        current = undefined
        previous = undefined
        mesh.geometry = outfits.get(p.look)!
        root.scale.setScalar(p.scale)
        shade.position.z = p.motion === 'Sit' ? 0.5 : 0.04
      }
      root.visible = true
      root.rotation.y = p.yaw
      const local = Math.max(Math.abs(p.x), Math.abs(p.n)) < 33.6
      const y = ground(p.x, p.n) + (local ? 0.035 : 0.078)
      root.position.set(p.x, y, -p.n)
      shade.position.y = 0.009
      // Tilt the contact patch to the local grade.
      const dx = ground(p.x + 0.5, p.n) - ground(p.x - 0.5, p.n)
      const dn = ground(p.x, p.n + 0.5) - ground(p.x, p.n - 0.5)
      shade.rotation.set(
        -dn * Math.cos(p.yaw) - dx * Math.sin(p.yaw),
        0,
        dx * Math.cos(p.yaw) - dn * Math.sin(p.yaw),
      )
      elapsed += dt
      if (current === p.motion && far && elapsed < 0.095) return
      if (current !== p.motion) {
        const action = actions.get(p.motion)!
        previous?.stop()
        previous = current ? actions.get(current) : undefined
        action.reset().play()
        action.time = p.phase * action.getClip().duration
        if (previous) action.crossFadeFrom(previous, 0.29, false)
        current = p.motion
      }
      // Use arc length, including slowdowns. Never integrate frame time
      // into the gait clock, even when distant poses update at 10 Hz.
      walk.paused = true
      walk.time =
        ((p.distance / (cycleMetres * p.scale) + p.phase) % 1) *
        walk.getClip().duration
      mixer.update(elapsed)
      if (previous && previous.getEffectiveWeight() === 0) {
        previous.stop()
        previous = undefined
      }
      elapsed = 0
    }
    return {
      root,
      render,
      get owner() {
        return owner
      },
    }
  }
  const pool = Array.from({ length: mobile ? 9 : 17 }, slot)
  const clip = new T.Frustum(),
    matrix = new T.Matrix4(),
    sphere = new T.Sphere(new T.Vector3(), 1.21)
  const maxDistance = mobile ? 85 : 110
  return (people: Person[], camera: T.PerspectiveCamera, dt: number) => {
    camera.updateMatrixWorld()
    clip.setFromProjectionMatrix(
      matrix.multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      ),
    )
    const nearby: { p: Person; d: number }[] = []
    for (const p of people) {
      const d =
        (p.x - camera.position.x) ** 2 +
        (p.n + camera.position.z) ** 2 +
        (camera.position.y - 1) ** 2
      if (d > maxDistance ** 2) continue
      sphere.center.set(p.x, ground(p.x, p.n) + 0.98, -p.n)
      if (clip.intersectsSphere(sphere)) nearby.push({ p, d })
    }
    nearby.sort((a, b) => a.d - b.d)
    const visible = new Set(nearby.slice(0, pool.length).map((q) => q.p))
    const free = pool.filter((s) => !s.owner || !visible.has(s.owner))
    for (const s of free) s.root.visible = false
    for (const { p, d } of nearby.slice(0, pool.length)) {
      const s = pool.find((s) => s.owner === p) ?? free.pop()!
      s.render(p, dt, d > 24 ** 2)
    }
    return visible
  }
}
