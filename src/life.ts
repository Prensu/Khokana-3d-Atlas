import * as T from 'three'
import { random, type Village } from './data'
import type { Ground } from './mesh'

export function traffic(scene: T.Scene, data: Village, ground: Ground) {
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
  const routes = data.roads
    .filter(([, w]) => w >= 4)
    .map(([p, width]) => {
      const path = p.map(([x, n]) => new T.Vector3(x, 0, -n))
      const lengths = [0]
      for (let i = 1; i < path.length; i++)
        lengths.push(lengths[i - 1] + path[i].distanceTo(path[i - 1]))
      return { path, width, lengths, len: lengths.at(-1)! }
    })
    .filter((v) => v.len > 30)
  const agents = routes.flatMap((route, i) => {
    const near = route.path.some((p) => p.length() < 100)
    return Array.from({ length: near ? 10 : 3 }, (_, j) => ({
      route,
      kind: j === 0 && i % 2 === 0 ? 'car' : j < 2 ? 'bike' : 'walk',
      offset: r() * route.len * 2,
      color: [
        0xefe4ba, 0x357276, 0xd9341a, 0xdd9023, 0x802943, 0x385183, 0x5c7837,
      ][Math.floor(r() * 7)],
      rate: 0.84 + r() * 0.3,
      side: r() * 0.35,
    }))
  })
  const dummy = new T.Object3D()
  const dir = new T.Vector3(),
    p = new T.Vector3()
  return (t: number) => {
    bodies.count = wheels.count = 0
    for (const actor of agents) {
      const {
        route: { path, lengths, len, width },
        kind,
        offset,
        color,
        rate,
        side,
      } = actor
      const d =
        (offset +
          t * rate * (kind === 'walk' ? 1.14 : kind === 'car' ? 4 : 5)) %
        (2 * len)
      const s = d < len ? d : len * 2 - d
      let i = 1
      while (i < lengths.length - 1 && lengths[i] < s) i++
      dir.subVectors(path[i], path[i - 1]).normalize()
      p.copy(path[i - 1]).addScaledVector(dir, s - lengths[i - 1])
      if (Math.max(Math.abs(p.x), Math.abs(p.z)) > 500) continue
      if (d >= len) dir.negate()
      const lane =
        kind === 'walk' ? width / 2 - side : kind === 'bike' ? 0.92 : 0.78
      p.x += lane * dir.z
      p.z -= lane * dir.x
      p.y = ground(p.x, -p.z) + 0.1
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
        glass = 0x41545a,
        skin = 0xb6774f
      part(
        0,
        0.03,
        0,
        kind === 'car' ? 1.55 : 0.46,
        0.028,
        kind === 'car' ? 3.2 : kind === 'bike' ? 1.54 : 0.56,
        0x857464,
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
        part(0, 1.17, -0.04, 0.45, 0.66, 0.32, glass, 0.28)
        part(0, 1.65, 0.11, 0.36, 0.37, 0.37, black)
        for (const k of [-1, 1]) {
          part(0.24 * k, 1.22, 0.26, 0.13, 0.14, 0.63, glass)
          part(0.22 * k, 0.64, 0.13, 0.15, 0.56, 0.19, black, -0.14)
        }
      } else {
        const phase = Math.sin(t * rate * 6 + offset)
        part(0, 1.1, 0, 0.43, 0.67, 0.28, color)
        part(0, 1.59, 0.04, 0.29, 0.33, 0.29, skin)
        part(0, 1.76, 0.01, 0.32, 0.13, 0.31, black)
        for (const k of [-1, 1]) {
          part(
            0.113 * k,
            0.415,
            0.16 * phase * k,
            0.165,
            0.82,
            0.19,
            glass,
            -phase * 0.41 * k,
          )
          part(
            0.265 * k,
            1.064,
            -0.126 * phase * k,
            0.124,
            0.63,
            0.17,
            color,
            phase * 0.44 * k,
          )
        }
      }
    }
    for (const m of [bodies, wheels]) {
      m.frustumCulled = false
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
  }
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
