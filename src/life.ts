import * as T from 'three'
import {
  streetLine,
  random,
  places,
  placeIndex,
  type Point,
  type Village,
} from './data'
import { nearWall } from './clearance'
import type { Ground } from './mesh'

import { onMonument } from './layout'
import { clearance, streetLife, person } from './paths'
import { residents } from './residents'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
// Both lanes fit inside this envelope: 0.92 m offset + 2.05 m body
// radius + 0.25 m between samples, with clearance for the pond railing.
export function vehicleRoutes(data: Village, review = false) {
  // The review tests a single centred motorcycle. Ambient traffic needs
  // enough room for cars in both directions, including their lateral offset.
  const radius = review ? 1.35 : 3.2
  const clear = clearance(data, radius)
  const margin = 3.6
  const [east, north] = places[placeIndex('temple')].at
  const water = data.areas
    .filter(([, kind]) => kind === 'water')
    .map(([ring]) => {
      const xs = ring.map((p) => p[0]),
        ns = ring.map((p) => p[1])
      return {
        ring,
        left: Math.min(...xs) - margin,
        right: Math.max(...xs) + margin,
        bottom: Math.min(...ns) - margin,
        top: Math.max(...ns) + margin,
      }
    })
  return data.roads
    .flatMap(([p, w], index) => {
      const street = data.streets?.[index]
      if (!street?.[2] || w < (review ? 3 : 4)) return []
      // Split before animating so the return trip also stays on safe pavement.
      const runs: Point[][] = []
      let run: Point[] = []
      const line = streetLine(p)
      for (let i = 1; i < line.length; i++) {
        const [a, b] = line[i - 1],
          [u, v] = line[i]
        let previousSafe = 0
        const steps = Math.ceil(Math.hypot(u - a, v - b) / 0.5)
        for (let k = i === 1 ? 0 : 1; k <= steps; k++) {
          const t = k / (steps || 1),
            x = a + (u - a) * t,
            n = b + (v - b) * t
          if (
            !clear(x, n, radius) ||
            onMonument(x, n, radius) ||
            Math.hypot(x - east, n - north) < 7.4 + margin ||
            water.some(
              ({ ring, left, right, bottom, top }) =>
                x >= left &&
                x <= right &&
                n >= bottom &&
                n <= top &&
                nearWall(x, n, ring, margin),
            )
          ) {
            if (run.length) runs.push(run)
            run = []
            previousSafe = 0
          } else {
            // Retain bends and cut points only, never bridge an excluded gap.
            if (previousSafe >= 2) run.pop()
            previousSafe++
            run.push([x, n])
          }
        }
      }
      runs.push(run)
      return runs.map((points) => ({ points, way: street[0] }))
    })
    .map(({ points, way }) => {
      const path = points.map(([x, n]) => new T.Vector3(x, 0, -n))
      const lengths = [0]
      for (let i = 1; i < path.length; i++)
        lengths.push(lengths[i - 1] + path[i].distanceTo(path[i - 1]))
      return { way, path, lengths, len: lengths.at(-1)! }
    })
    .filter((v) => v.len > (review ? 5 : 30))
}

export function traffic(scene: T.Scene, data: Village, ground: Ground) {
  const crowd = streetLife(data)
  // The people arrive after the village is on screen. See populate below.
  let draw: ReturnType<typeof residents> | undefined
  const r = random(421)
  const bodies = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshLambertMaterial(),
    1800,
  )
  const wheels = new T.InstancedMesh(
    new T.CylinderGeometry(1, 1, 1, 12).rotateZ(Math.PI / 2),
    bodies.material,
    320,
  )
  scene.add(bodies, wheels)
  const routes = vehicleRoutes(data)
  const agents = routes.flatMap((route, i) => {
    return Array.from({ length: 2 }, (_, j) => ({
      route,
      kind: j === 0 && i % 2 === 0 ? 'car' : 'bike',
      rider: person('Rider', [0, 0], 0, 'Ride', r()),
      position: new T.Vector3(),
      forward: new T.Vector3(),
      show: false,
      offset: r() * route.len * 2,
      color: [
        0xefe4ba, 0x357276, 0xd9341a, 0xdd9023, 0x802943, 0x385183, 0x5c7837,
      ][Math.floor(r() * 7)],
      rate: 0.84 + r() * 0.3,
    }))
  })
  const dummy = new T.Object3D()
  const dir = new T.Vector3(),
    p = new T.Vector3()
  function populate(asset: GLTF) {
    draw = residents(scene, asset, ground, innerWidth < 760)
  }
  function update(t: number, dt: number, camera: T.PerspectiveCamera) {
    crowd.update(t, dt)
    const walkers = crowd.people
    const candidates = walkers.slice()
    bodies.count = wheels.count = 0
    for (const actor of agents) {
      const {
        route: { path, lengths, len },
        kind,
        offset,
        color,
        rate,
      } = actor
      actor.show = false
      const d = (offset + t * rate * (kind === 'car' ? 4 : 5)) % (2 * len)
      const s = d < len ? d : len * 2 - d
      let i = 1
      while (i < lengths.length - 1 && lengths[i] < s) i++
      dir.subVectors(path[i], path[i - 1]).normalize()
      p.copy(path[i - 1]).addScaledVector(dir, s - lengths[i - 1])
      if (Math.max(Math.abs(p.x), Math.abs(p.z)) > 500) continue
      if (d >= len) dir.negate()
      const lane = kind === 'bike' ? 0.92 : 0.78
      p.x += lane * dir.z
      p.z -= lane * dir.x
      const local = Math.max(Math.abs(p.x), Math.abs(p.z)) < 32
      p.y = ground(p.x, -p.z) + (local ? 0.039 : 0.082)
      if (p.distanceToSquared(camera.position) > 120 ** 2) continue
      if (
        kind === 'car' &&
        walkers.some((q) => {
          const x = q.x - p.x,
            z = -q.n - p.z
          return (
            Math.abs(x * dir.z - z * dir.x) < 1.17 &&
            Math.abs(x * dir.x + z * dir.z) < 2.14
          )
        })
      )
        continue
      if (kind === 'bike') {
        const rider = actor.rider
        rider.x = p.x - 0.15 * dir.x
        rider.n = -p.z + 0.15 * dir.z
        rider.yaw = Math.atan2(dir.x, dir.z)
        if (
          !crowd.clear(rider.x, rider.n, 0.44) ||
          candidates.some(
            (q) => (q.x - rider.x) ** 2 + (q.n - rider.n) ** 2 < 0.86 ** 2,
          )
        )
          continue
        candidates.push(rider)
      }
      actor.position.copy(p)
      actor.forward.copy(dir)
      actor.show = true
    }
    const visible = draw?.(candidates, camera, dt)
    for (const actor of agents) {
      const { kind, color } = actor
      if (!actor.show || (kind === 'bike' && !visible?.has(actor.rider)))
        continue
      p.copy(actor.position)
      dir.copy(actor.forward)
      const angle = Math.atan2(dir.x, dir.z)
      const part = (
        x: number,
        y: number,
        z: number,
        w: number,
        h: number,
        l: number,
        c: number,
        tilt = 0,
        wheel = false,
      ) => {
        const mesh = wheel ? wheels : bodies
        dummy.position.set(
          p.x + x * dir.z + z * dir.x,
          p.y + y,
          p.z - x * dir.x + z * dir.z,
        )
        dummy.rotation.set(tilt, angle, 0, 'YXZ')
        dummy.scale.set(w, h, l)
        dummy.updateMatrix()
        mesh.setMatrixAt(mesh.count, dummy.matrix)
        mesh.setColorAt(mesh.count++, new T.Color(c))
      }
      const black = 0x282127,
        glass = 0x41545a
      part(
        0,
        0.009,
        0,
        kind === 'car' ? 1.55 : 0.46,
        0.014,
        kind === 'car' ? 3.2 : 1.54,
        0x735e52,
      )
      if (kind === 'car') {
        part(0, 0.61, 0, 1.65, 0.66, 3.54, color)
        part(0, 1.09, -0.19, 1.5, 0.62, 2.12, glass)
        part(0, 1.45, -0.19, 1.54, 0.1, 2.04, color)
        for (const k of [-1, 1]) {
          for (const m of [-1, 1])
            part(k * 0.77, 0.33, m * 1.12, 0.33, 0.21, 0.33, black, 0, true)
          part(k * 0.48, 0.69, 1.78, 0.4, 0.19, 0.05, 0xffefad)
          part(k * 0.56, 0.69, -1.78, 0.29, 0.18, 0.05, 0xad140c)
          part(k * 0.75, 1.1, -0.25, 0.05, 0.59, 0.12, color)
        }
      } else if (kind === 'bike') {
        for (const k of [-1, 1])
          part(0, 0.315, k * 0.73, 0.315, 0.16, 0.315, black, 0, true)
        part(0, 0.57, 0, 0.44, 0.39, 1.37, color)
        part(0, 0.8, -0.23, 0.41, 0.12, 0.88, black)
        part(0, 0.82, 0.61, 0.1, 0.86, 0.1, black, -0.22)
        part(0, 1, 0.71, 0.27, 0.22, 0.2, 0xffe593)
        part(0, 1.19, 0.46, 0.65, 0.04, 0.055, black)
      }
    }
    for (const m of [bodies, wheels]) {
      m.frustumCulled = false
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
  }
  return { update, populate }
}

export function rain(scene: T.Scene) {
  const geom = new T.BufferGeometry(),
    p = new Float32Array(3000 * 6),
    r = random(15)
  for (let i = 0; i < p.length; i += 6) {
    p[i] = r() * 90 - 45
    p[i + 1] = r() * 60 - 30
    p[i + 2] = r() * 90 - 45
    p[i + 3] = p[i] + 0.12
    p[i + 4] = p[i + 1] - 0.72
    p[i + 5] = p[i + 2]
  }
  geom.setAttribute('position', new T.BufferAttribute(p, 3))
  const drops = new T.LineSegments(
    geom,
    new T.LineBasicMaterial({
      color: 0xd8effa,
      transparent: true,
      opacity: 0.49,
      depthWrite: false,
    }),
  )
  scene.add(drops)
  return (camera: T.Camera, enabled: boolean, dt: number) => {
    drops.visible = enabled
    if (!enabled) return
    drops.position.copy(camera.position)
    for (let i = 1; i < p.length; i += 6) {
      p[i] -= dt * 22
      if (p[i] < -30) p[i] += 60
      p[i + 3] = p[i] - 0.72
    }
    geom.attributes.position.needsUpdate = true
  }
}
