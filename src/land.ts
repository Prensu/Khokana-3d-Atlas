import * as T from 'three'
import { Builder, wood, type XYZ } from './mesh'
import { inside, center, random, type Village } from './data'

export function landscape(b: Builder, data: Village, land: T.Texture) {
  const { scene, ground } = b,
    r = random(87)
  const g = new T.PlaneGeometry(1280, 1280, 170, 170).rotateX(-Math.PI / 2)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++)
    pos.setY(i, ground(pos.getX(i), -pos.getZ(i)))
  g.computeVertexNormals()
  land.colorSpace = T.SRGBColorSpace
  land.anisotropy = 4
  const base = new T.Mesh(g, new T.MeshLambertMaterial({ map: land }))
  base.receiveShadow = true
  scene.add(base)
  // A distant, illustrative valley rim surrounds the measured height grid.
  for (let j = 0; j < 2; j++) {
    const radius = 960 + j * 330
    const edge = (i: number, h: number): XYZ => [
      Math.sin(i * 0.031416) * radius,
      h,
      Math.cos(i * 0.031416) * radius,
    ]
    const level = (i: number) =>
      90 +
      85 * j +
      60 * Math.sin(6 * i * 0.031416) +
      34 * Math.sin(17 * i * 0.031416) +
      27 * r()
    let prev = level(0)
    for (let i = 1; i <= 200; i++) {
      const y = level(i)
      b.quad(
        'plain',
        j ? 0x85979b : 0x728679,
        edge(i - 1, -120),
        edge(i, -120),
        edge(i, y),
        edge(i - 1, prev),
      )
      prev = y
    }
  }
  const town = data.areas.find((a) => a[1] === 'town')?.[0] || []
  // Tessellated paving follows the terrain. Mortar and offset stone courses are metre-scaled.
  function pave(
    x: number,
    n: number,
    w: number,
    h: number,
    angle: number,
    up: number,
    color: number,
  ) {
    const v = (a: number, d: number): XYZ => {
      const u = x + Math.cos(angle) * a - Math.sin(angle) * d,
        y = n + Math.sin(angle) * a + Math.cos(angle) * d
      return [u, ground(u, y) + up, -y]
    }
    b.quad(
      'stone',
      color,
      v(-w / 2, -h / 2),
      v(w / 2, -h / 2),
      v(w / 2, h / 2),
      v(-w / 2, h / 2),
      w / 4,
      h / 4,
    )
  }
  pave(2, 5, 39, 26, -0.49, 0.032, 0xffefdd)
  pave(14.5, 26, 29, 22, 1.01, 0.043, 0xf0dfd3)
  pave(240, 50, 41, 33, 1.1, 0.044, 0xd9ceba)
  const segments: number[][] = []
  for (const [path, w] of data.roads) {
    for (let i = 1; i < path.length; i++) {
      const [a, c] = path[i - 1],
        [x, y] = path[i],
        dx = x - a,
        dn = y - c,
        l = Math.hypot(dx, dn)
      if (l < 0.1) continue
      segments.push([a, c, dx, dn, w])
      const count = Math.ceil(l / 4)
      for (let k = 0; k < count; k++) {
        const e = a + (dx * (k + 0.5)) / count,
          n = c + (dn * (k + 0.5)) / count
        if (Math.max(Math.abs(e), Math.abs(n)) > 560) continue
        pave(
          e,
          n,
          l / count + 0.11,
          w,
          Math.atan2(dn, dx),
          0.075 + 0.001 * (i % 4),
          0xe1d6c6,
        )
      }
    }
  }
  const ponds = data.areas.filter(([p, k]) => k === 'water' && p.length < 15)
  for (const [p] of ponds) {
    const [a, c] = center(p),
      h = ground(a, c) + 0.105
    const coords = p.map(([x, n]) => new T.Vector2(x, n))
    const water = new T.Mesh(
      new T.ShapeGeometry(new T.Shape(coords)).rotateX(-Math.PI / 2),
      new T.MeshPhongMaterial({
        color: 0x459998,
        specular: 0x5a8382,
        shininess: 72,
        side: T.DoubleSide,
      }),
    )
    water.position.y = h
    water.receiveShadow = true
    scene.add(water)
    for (let i = 0; i < p.length; i++) {
      const [x, y] = p[i],
        [u, v] = p[(i + 1) % p.length],
        l = Math.hypot(u - x, v - y)
      const m = Math.ceil(l / 1.23),
        angle = Math.atan2(v - y, u - x)
      b.prop(
        [(u + x) / 2, h + 0.13, -(y + v) / 2],
        l,
        0.47,
        0.62,
        0x816456,
        angle,
      )
      for (let k = 0; k < m; k++) {
        const f = (k + 0.5) / m
        b.prop(
          [x + f * (u - x), h + 0.43, -(y + f * (v - y))],
          l / m - 0.02,
          0.18,
          0.77,
          k % 3 ? 0xc2a587 : 0xd1b79d,
          angle,
        )
        if (k % 4 === 0)
          b.prop(
            [x + f * (u - x), h + 0.61, -(y + f * (v - y))],
            0.4,
            0.36,
            0.4,
            0x836858,
            angle,
          )
      }
    }
    for (let i = 0; i < 160; i++) {
      const x = a + r() * 36 - 18,
        n = c + r() * 36 - 18
      if (inside(x, n, p))
        b.prop(
          [x, h + 0.03, -n],
          0.18 + r() * 0.88,
          0.017,
          0.05,
          r() < 0.3 ? 0x91c5b7 : 0x64aba2,
          0.08,
        )
    }
  }
  b.flush()
  const lots = data.buildings
    .map(([p]) => ({ p, x: p.map((t) => t[0]), y: p.map((t) => t[1]) }))
    .map(({ x, y }) => [
      Math.min(...x),
      Math.max(...x),
      Math.min(...y),
      Math.max(...y),
    ])
  function free(x: number, y: number) {
    return (
      !lots.some(
        ([a, d, c, e]) => x > a - 1 && x < d + 1 && y > c - 1 && y < e + 1,
      ) &&
      !ponds.some(([p]) => inside(x, y, p)) &&
      !segments.some(([a, c, dx, dy, w]) => {
        const f = Math.min(
          1,
          Math.max(0, ((x - a) * dx + (y - c) * dy) / (dx * dx + dy * dy)),
        )
        return (x - a - dx * f) ** 2 + (y - c - dy * f) ** 2 < (w / 2 + 1) ** 2
      })
    )
  }
  function tree(x: number, n: number, h: number, detail: boolean) {
    const y = ground(x, n),
      z = -n
    const c = [
      0x67803c, 0x829437, 0x879e44, 0x598052, 0x537949, 0xa7a149, 0x657b3a,
    ][Math.floor(r() * 7)]
    b.drum([x, y + h * 0.32 - 0.25, z], h * 0.036, h * 0.68 + 0.5, wood)
    b.orb([x, y + h * 0.65, z], h * 0.319, h * 0.34, h * 0.308, c)
    if (detail) {
      for (let j = 0; j < 6; j++) {
        const angle = j * 2.4,
          dx = Math.cos(angle) * h * 0.227,
          dz = Math.sin(angle) * h * 0.227
        const top = y + h * (0.55 + 0.26 * r())
        b.beam([x, y + 0.3 * h, z], [x + dx, top, z + dz], h * 0.029, wood)
        b.orb(
          [x + dx, top, z + dz],
          h * 0.195,
          h * 0.23,
          h * 0.201,
          new T.Color(c).multiplyScalar(0.73 + r() * 0.62).getHex(),
        )
      }
      b.orb(
        [x, y + h * 0.91, z],
        h * 0.22,
        h * 0.19,
        h * 0.21,
        new T.Color(c).multiplyScalar(1.38).getHex(),
      )
    }
  }
  for (const [x, y, h] of [
    [7, 11, 5.4],
    [16, 9, 5.8],
    [5, -6, 4.1],
    [-8, -3, 4],
    [-11, 17, 6.9],
    [30, 12, 7.6],
    [23, -14, 8.5],
    [20, 19, 6.2],
    [-4, 14, 7],
    [12, 15, 6],
    [27, 22, 7],
    [29, 32, 5],
    [3, 16, 4.5],
    [-17, -19, 6],
    [30, -12, 7],
    [-24, 11, 6],
    [39, 15, 8],
    [-10, 32, 8],
    [-22, -5, 5],
    [3, -22, 6],
  ])
    if (free(x, y)) tree(x, y, h, true)
  const forest = data.areas.filter((a) => a[1] === 'trees')
  const zones = new Map<string, number[][]>()
  for (let j = 0; j < 5200; j++) {
    const x = (r() - 0.5) * (j < 1680 ? 360 : 1100),
      n = (r() - 0.5) * (j < 1680 ? 300 : 1100)
    if (Math.hypot(x, n) < 30 || !free(x, n)) continue
    if (
      !inside(x, n, town) &&
      !forest.some(([p]) => inside(x, n, p)) &&
      r() < 0.8
    )
      continue
    const key = [x, n].map((v) => Math.round(v / 95)).join(',')
    if (!zones.has(key)) zones.set(key, [])
    zones.get(key)!.push([x, n, 3 + r() * 6.6])
  }
  for (const zone of zones.values()) {
    for (const [x, n, h] of zone) tree(x, n, h, Math.hypot(x, n) < 155)
    b.flush()
  }
}

// Rows of flowering mustard inside a mapped farmland polygon, clear of mapped structures.
export function mustard(b: Builder) {
  const r = random(498)
  for (let row = 0; row < 54; row++)
    for (let j = 0; j < 63; j++) {
      const x = 340 + row * 0.81 + r() * 0.34,
        n = -246 + j * 0.7 + r() * 0.35
      if (Math.abs(x - 361) < 1.2 || Math.abs(n + 232) < 1) continue
      const y = b.ground(x, n),
        h = 0.57 + r() * 0.35
      b.prop([x, y + h * 0.28, -n], 0.42, h, 0.41, 0x839332, 0.24)
      b.prop([x, y + h * 0.75, -n], 0.038, h * 0.55, 0.038, 0x758830)
      const flower = r() < 0.3 ? 0xf4ae09 : 0xffd218
      b.orb([x, y + h, -n], 0.21, 0.112, 0.185, flower)
      if (j % 3 === 0)
        b.orb(
          [x + 0.1, y + h + 0.093, -n + 0.071],
          0.124,
          0.08,
          0.116,
          0xffe339,
        )
    }
  b.flush()
}
