import { motorcycle } from './motorcycle'
import { pavement, pondEdges } from './paving'
import { town } from './fronts'
import { grass, horizon, pole } from './scenery'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Builder, type XYZ } from '../engine/mesh'
import { materials } from '../engine/materials'
import { grove } from '../world/trees'
import { random, type DEM, type Point } from '../world/data'
import { residents } from '../simulation/residents'
import { person } from '../simulation/paths'
import { ahead, heading, gap, mix, type Region } from './network'
import type { Bike } from './motion'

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
  const sky = document.createElement('canvas')
  sky.width = 4
  sky.height = 256
  const paint = sky.getContext('2d')!,
    gradient = paint.createLinearGradient(0, 0, 0, 256)
  gradient.addColorStop(0, '#7aaacb')
  gradient.addColorStop(0.29, '#fae6ce')
  gradient.addColorStop(0.7, '#fae6ce')
  paint.fillStyle = gradient
  paint.fillRect(0, 0, 4, 256)
  scene.background = new T.CanvasTexture(sky)
  scene.background.colorSpace = T.SRGBColorSpace
  scene.fog = new T.FogExp2(0xeddaca, 0.0062)
  const sun = new T.DirectionalLight(0xffdfb2, 2.26)
  const hills = horizon(scene)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(innerWidth < 720 ? 768 : 1536)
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
  scene.add(sun, new T.HemisphereLight(0xdce7ff, 0xffc395, 1.52))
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
  town(b, data, bike)
  const grit = random(145)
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
      strip(-w - 1.35, w + 1.35, 0xbda987, -0.055)
      strip(-w, w, 0x737279, 0)
      if (i > 1 && i < count - 2) {
        for (const s of [-1, 1]) {
          const l = side(p, s * (w + 0.08)),
            r = side(q, s * (w + 0.08))
          const slab = s * (w + 0.91)
          strip(
            s * (w + 0.15),
            s * (w + 1.21),
            i % 2 ? 0xc7bba5 : 0xcabfae,
            0.083,
          )
          b.beam(
            xyz(l, 0.048),
            xyz(r, 0.048),
            0.18,
            i % 2 ? 0x998f80 : 0xaba296,
          )
          b.beam(
            xyz(side(p, s * w), 0.089),
            xyz(side(p, s * (w + 1.2)), 0.089),
            0.018,
            0x645950,
          )
          strip(s * (w - 0.34), s * w, 0x59595d, 0.008)
          if (i % 14 === 5) {
            const mid = mix(p, q, 0.5)
            b.prop(xyz(side(mid, slab), 0.1), 0.4, 0.03, 0.68, 0x35373b, -theta)
            for (let k = 1; k < 7; k++)
              b.prop(
                xyz(side(mix(p, q, 0.35 + k * 0.04), slab), 0.126),
                0.38,
                0.02,
                0.025,
                0x787679,
                -theta,
              )
          }
        }
        if (grit() < 0.068) strip(-w * 0.69, -w * 0.31, 0x5f6068, 0.014)
      }
      if (Math.min(i, count - 1 - i) < 2) continue
      if (width >= 6 && i % 3 === 0) strip(-0.055, 0.055, 0xffdb87, 0.022)
      for (const s of [-1, 1])
        strip(s * (w - 0.28), s * (w - 0.19), 0xded5be, 0.023)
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
    // Project junctions onto the same ground and UV grid as the road strips.
    const rim = (i: number) =>
      xyz(
        [
          x + (Math.cos((i * Math.PI) / 10) * width) / 2,
          n + (Math.sin((i * Math.PI) / 10) * width) / 2,
        ],
        -0.01,
      )
    for (let i = 0; i < 20; i += 2)
      b.quad(
        'plain',
        0x737279,
        xyz([x, n], -0.01),
        rim(i),
        rim(i + 1),
        rim(i + 2),
      )
  }
  pavement(b)
  pondEdges(b, data)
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
  const rubberShadow = new T.Mesh(
    new T.PlaneGeometry(1.1, 2.7).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
  )
  const image = document.createElement('canvas')
  image.width = image.height = 96
  const pen = image.getContext('2d')!,
    falloff = pen.createRadialGradient(48, 48, 0, 48, 48, 48)
  falloff.addColorStop(0, '#1c1011')
  falloff.addColorStop(0.56, '#1c1011bb')
  falloff.addColorStop(1, '#1c101100')
  pen.fillStyle = falloff
  pen.fillRect(0, 0, 96, 96)
  rubberShadow.material.map = new T.CanvasTexture(image)
  scene.add(rubberShadow)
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
      sun.position.set(x + 70, y + 42, 5 - n)
      sun.target.position.set(x, y, -n)
      sun.shadow.needsUpdate = true
      sun.shadow.autoUpdate = false
    }
    const pitch = Math.atan(
      (ground(x + dx, n + dn) - ground(x - dx, n - dn)) / 2,
    )
    rubberShadow.position.set(x, y + 0.055, -n)
    rubberShadow.rotation.set(-pitch, Math.PI - yaw, 0, 'YXZ')
    model.position.set(x, y, -n)
    model.rotation.set(-pitch, Math.PI - yaw, bike.lean, 'YXZ')
    personOnBike.x = x - 0.15 * dx
    personOnBike.n = n - 0.15 * dn
    personOnBike.yaw = Math.PI - yaw
    let boom = 0
    for (let d = 0.25; d <= 4.65; d += 0.25) {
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
    last.y = Math.max(y, ground(last.x, -last.z)) + 2.17
    cam.position.copy(last)
    cam.lookAt(x + dx * 3, y + 1.05, -n - dn * 3)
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
