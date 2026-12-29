import { grass, horizon, pole } from './scenery'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Builder, buildings, type XYZ } from '../engine/mesh'
import { materials } from '../engine/materials'
import { grove } from '../world/trees'
import { random, type DEM, type Point } from '../world/data'
import { residents } from '../simulation/residents'
import { person } from '../simulation/paths'
import { ahead, heading, gap, mix, type Region } from './network'
import type { Bike } from './motion'

function motorcycle() {
  const group = new T.Group()
  const paint = new T.MeshStandardMaterial({ color: 0xb9381d, roughness: 0.38 })
  const dark = new T.MeshStandardMaterial({ color: 0x242327 })
  const steel = new T.MeshStandardMaterial({ color: 0xa2a49e })
  const box = new T.BoxGeometry()
  function part(
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const m = new T.Mesh(box, mat)
    m.scale.set(w, h, d)
    m.position.set(x, y, z)
    group.add(m)
    return m
  }
  for (const z of [-0.72, 0.72]) {
    const tyre = new T.Mesh(new T.TorusGeometry(0.25, 0.085, 10, 32), dark)
    tyre.rotation.y = Math.PI / 2
    tyre.position.set(0, 0.34, z)
    group.add(tyre)
    const hub = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 0.13, 20), steel)
    hub.rotation.z = Math.PI / 2
    hub.position.copy(tyre.position)
    group.add(hub)
  }
  part(dark, 0, 0.49, 0, 0.31, 0.36, 0.88)
  part(paint, 0, 0.69, 0, 0.44, 0.21, 1.5)
  part(dark, 0, 0.82, -0.29, 0.39, 0.1, 0.87)
  part(steel, 0, 0.78, 0.62, 0.085, 0.93, 0.085).rotation.x = -0.23
  part(dark, 0, 1.21, 0.51, 0.76, 0.055, 0.06)
  for (const s of [-1, 1]) {
    part(steel, 0.36 * s, 1.35, 0.5, 0.022, 0.29, 0.022)
    part(dark, 0.36 * s, 1.49, 0.5, 0.17, 0.12, 0.042)
    part(steel, 0.135 * s, 0.44, -0.6, 0.04, 0.46, 0.06).rotation.x = 0.45
  }
  part(
    new T.MeshBasicMaterial({ color: 0xff361f }),
    0,
    0.71,
    -0.77,
    0.28,
    0.09,
    0.06,
  )
  part(dark, 0, 0.56, -0.86, 0.29, 0.16, 0.05)
  part(steel, 0.25, 0.34, -0.48, 0.1, 0.12, 0.82)
  return group
}

export async function createScene(
  data: Region,
  bike: Bike,
  dem: DEM,
  canvas: HTMLCanvasElement,
) {
  const gltf = await new GLTFLoader().loadAsync('/residents.glb')
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(60, 1, 0.08, 600)
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  function resize() {
    cam.aspect = innerWidth / innerHeight
    cam.fov = cam.aspect < 1 ? 72 : 57
    cam.updateProjectionMatrix()
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        1.4,
        Math.sqrt(2000000 / (innerWidth * innerHeight)),
      ),
    )
    renderer.setSize(innerWidth, innerHeight)
  }
  resize()
  window.addEventListener('resize', resize)
  scene.background = new T.Color(0xc1dae7)
  scene.fog = new T.FogExp2(0xe3ded1, 0.0067)
  const sun = new T.DirectionalLight(0xffe0ae, 1.98)
  const hills = horizon(scene)
  renderer.shadowMap.enabled = innerWidth >= 720
  renderer.shadowMap.type = T.PCFShadowMap
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, {
    left: -36,
    right: 36,
    top: 36,
    bottom: -36,
    near: 2,
    far: 180,
  })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.055
  sun.shadow.bias = -0.0004
  scene.add(sun.target)
  scene.add(sun, new T.HemisphereLight(0xfffaff, 0xd4ac91, 1.65))
  // Reduce vertical exaggeration at road scale. Use the atlas height grid.
  function ground(x: number, n: number) {
    const u = T.MathUtils.clamp(
      dem.x + x / dem.spacing,
      0,
      dem.rows[0].length - 1.01,
    )
    const v = T.MathUtils.clamp(
      dem.y - n / dem.spacing,
      0,
      dem.rows.length - 1.01,
    )
    const i = Math.floor(u),
      j = Math.floor(v),
      lerp = T.MathUtils.lerp
    const row = (k: number) => lerp(dem.rows[k][i], dem.rows[k][i + 1], u - i)
    return 0.38 * (lerp(row(j), row(j + 1), v - j) - 1300)
  }
  const b = new Builder(scene, materials(), ground)
  buildings(b, { buildings: data.houses }, () => false)
  const rand = random(451)
  const land = new T.PlaneGeometry(2200, 4050, 340, 620)
    .rotateX(-Math.PI / 2)
    .translate(600, 0, -700)
  const pos = land.attributes.position
  const colors = []
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      n = -pos.getZ(i)
    pos.setY(i, ground(x, n) - 0.15)
    const f = 0.76 + 0.1 * Math.sin(x * 0.05) + rand() * 0.16
    colors.push(0.38 * f, 0.46 * f, 0.19 * f)
  }
  land.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  land.computeVertexNormals()
  const soil = new T.Mesh(
    land,
    new T.MeshLambertMaterial({ vertexColors: true, map: grass() }),
  )
  soil.receiveShadow = true
  scene.add(soil)
  const widths = new Map<number, number>()
  const poles = new Map<number, Point>()
  for (const [a, c, width] of data.edges) {
    for (const i of [a, c]) widths.set(i, Math.max(width, widths.get(i) ?? 0))
  }
  const xyz = ([x, n]: Point, y = 0): XYZ => [x, ground(x, n) + y, -n]
  const trees: XYZ[] = []
  for (const [a, c, width] of data.edges) {
    const start = data.points[a],
      end = data.points[c],
      len = gap(start, end),
      theta = heading(start, end)
    const side = (p: Point, d: number): Point => [
      p[0] + Math.cos(theta) * d,
      p[1] - Math.sin(theta) * d,
    ]
    const count = Math.ceil(len / 2)
    for (const id of [a, c]) {
      if (
        poles.has(id) ||
        gap(data.points[id], data.points[data.stops[0][1]]) < 12
      )
        continue
      const p = side(data.points[id], width / 2 + 1)
      if (
        bike.network.clear(p, 0.5) &&
        bike.network.nearest(p).distance > width / 2 + 0.3
      ) {
        poles.set(id, p)
        pole(b, ...p)
      }
    }
    const left = poles.get(a),
      right = poles.get(c)
    if (left && right && len < 90) {
      for (const offset of [-0.4, 0.4]) {
        const wire = (t: number): XYZ => {
          const [x, n] = mix(left, right, t)
          return [x + offset, ground(x, n) + 6.59 - 3.1 * t * (1 - t), -n]
        }
        for (let k = 0; k < 6; k++)
          b.beam(wire(k / 6), wire((k + 1) / 6), 0.025, 0x302827)
      }
    }
    for (let i = 0; i < count; i++) {
      const p = mix(start, end, i / count),
        q = mix(start, end, (i + 1) / count)
      function strip(l: number, r: number, col: number, h: number) {
        b.quad(
          'plain',
          col,
          xyz(side(p, l), h),
          xyz(side(p, r), h),
          xyz(side(q, r), h),
          xyz(side(q, l), h),
        )
      }
      const w = width / 2
      strip(-w - 0.45, w + 0.45, 0xb1a18a, -0.032)
      strip(-w, w, 0x5b5956, 0)
      if (Math.min(i, count - 1 - i) < 2) continue
      if (width >= 6 && i % 3 === 0) strip(-0.055, 0.055, 0xffe1a1, 0.014)
      for (const s of [-1, 1])
        strip(s * (w - 0.28), s * (w - 0.19), 0xe8dfce, 0.012)
    }
    for (let i = 0; i < len; i += 9) {
      const t = side(
        mix(start, end, i / len),
        (width / 2 + 2 + rand() * 9) * (rand() < 0.5 ? -1 : 1),
      )
      if (bike.network.clear(t, 0.95) && bike.network.nearest(t).distance > 6)
        trees.push([...t, 5 + rand() * 6])
    }
  }
  for (const [id, width] of widths) {
    const [x, n] = data.points[id]
    b.drum([x, ground(x, n) - 0.21, -n], width / 2, 0.405, 0x5b5956)
  }
  for (const ring of data.water) {
    const pts = ring.map(([x, n]) => new T.Vector2(x, n))
    for (const [a, c, d] of T.ShapeUtils.triangulateShape(pts, [])) {
      b.quad(
        'plain',
        0x367c80,
        xyz(ring[a]),
        xyz(ring[c]),
        xyz(ring[d]),
        xyz(ring[d]),
      )
    }
  }
  // Illustrative mast at the mapped Radio Nepal tower point.
  const [tx, tn] = data.stops[4][3],
    base = ground(tx, tn)
  for (let i = 0; i < 14; i++) {
    const col = i % 2 ? 0xf5eada : 0xb63622
    for (const s of [-1, 1]) {
      const d = 2 - i * 0.13
      b.beam(
        [tx + s * d, base + i * 4, -tn],
        [tx + s * (d - 0.13), base + i * 4 + 4, -tn],
        0.24,
        col,
      )
      b.beam(
        [tx + s * d, base + i * 4, -tn],
        [tx - s * (d - 0.13), base + i * 4 + 4, -tn],
        0.12,
        col,
      )
    }
  }
  const foliage = grove(b, trees)
  const draw = residents(scene, gltf, ground, true),
    personOnBike = person('Rider', [0, 0], 0, 'Ride')
  const model = motorcycle()

  scene.add(model)
  const marks = Array.from({ length: 9 }, () => {
    const g = new T.Group()
    for (const s of [-1, 1]) {
      const arm = new T.Mesh(
        new T.BoxGeometry(0.17, 0.04, 0.72),
        new T.MeshBasicMaterial({ color: 0xffc242 }),
      )
      arm.position.x = s * 0.25
      arm.rotation.y = -s * 0.82
      g.add(arm)
    }
    scene.add(g)
    return g
  })
  const polePoints = Array.from(poles.values())
  const last = new T.Vector3()
  return (dt: number, line: Point[]) => {
    const { p, yaw } = bike,
      [x, n] = p,
      dx = Math.sin(yaw),
      dn = Math.cos(yaw)
    const y = ground(x, n)
    hills.position.set(x, y, -n)
    // Keep static shadows stable between short camera moves.
    if (Math.hypot(x - sun.target.position.x, n + sun.target.position.z) > 12) {
      sun.position.set(x - 60, y + 65, 28 - n)
      sun.target.position.set(x, y, -n)
      sun.shadow.needsUpdate = true
      sun.shadow.autoUpdate = false
    }
    model.position.set(x, y, -n)
    model.rotation.set(0, Math.PI - yaw, bike.lean, 'YXZ')
    personOnBike.x = x - 0.15 * dx
    personOnBike.n = n - 0.15 * dn
    personOnBike.yaw = Math.PI - yaw
    let boom = 0
    for (let d = 0.25; d <= 5.5; d += 0.25) {
      const eye: Point = [x - d * dx, n - d * dn]
      if (
        !bike.network.clear(eye, 0.35) ||
        polePoints.some(
          ([u, v]) => (u - eye[0]) ** 2 + (v - eye[1]) ** 2 < 0.16,
        )
      )
        break
      boom = d
    }
    last.set(x - dx * boom, 0, -n + dn * boom)
    last.y = Math.max(y, ground(last.x, -last.z)) + 2.55
    cam.position.copy(last)
    cam.lookAt(x + dx * 3, y + 0.82, -n - dn * 3)
    foliage(cam.position)
    draw([personOnBike], cam, dt)
    marks.forEach((mark, i) => {
      const d = 7 + i * 5,
        t = ahead(line, d),
        q = ahead(line, d + 0.8)
      mark.visible = gap(t, q) > 0.1
      mark.position.set(...xyz(t, 0.095))
      mark.rotation.y = Math.PI - heading(t, q)
    })
    renderer.render(scene, cam)
  }
}
