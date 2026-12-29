import { distanceToShikali, museumSite, grounds, shikali } from './layout'
import { grove } from './trees'
import * as T from 'three'
import { Builder, local, type XYZ } from '../engine/mesh'
import { streetLine, inside, center, random, type Village } from './data'

export function landscape(
  b: Builder,
  data: Village,
  land: T.Texture,
  paving: T.Texture,
) {
  const { scene, ground } = b,
    r = random(87)
  const g = new T.PlaneGeometry(1280, 1280, 170, 170).rotateX(-Math.PI / 2)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++)
    pos.setY(
      i,
      ground(pos.getX(i), -pos.getZ(i)) -
        (Math.max(Math.abs(pos.getX(i)), Math.abs(pos.getZ(i))) < 31
          ? 0.18
          : 0),
    )
  g.computeVertexNormals()
  land.colorSpace = T.SRGBColorSpace
  land.anisotropy = 4
  const base = new T.Mesh(g, new T.MeshLambertMaterial({ map: land }))
  base.receiveShadow = true
  scene.add(base)
  // A coarse valley surrounds the original textured square. Share its
  // boundary vertices so the two surfaces meet even on steep slopes.
  const axis = Array.from({ length: 171 }, (_, i) => -640 + (i * 1280) / 170)
  for (let i = 1; i <= 44; i++) {
    axis.push(640 + i * 32)
    axis.unshift(-640 - i * 32)
  }
  const plotRandom = random(101)
  const plot = (x: number, n: number): XYZ => [x, ground(x, n), -n]
  const fieldColors = [0x9aab65, 0xb6b65b, 0x869858, 0x92a454, 0xa6b466]
  for (let i = 1; i < axis.length; i++)
    for (let j = 1; j < axis.length; j++) {
      const x = axis[i - 1],
        n = axis[j - 1],
        u = axis[i],
        v = axis[j]
      if (x >= -640 && u <= 640 && n >= -640 && v <= 640) continue
      const near = distanceToShikali((x + u) / 2, (n + v) / 2)
      const color =
        near < 65 ? 0x93ad58 : fieldColors[Math.floor(plotRandom() * 5)]
      const steps = near < 220 ? 6 : 1
      const pt = (a: number, c: number) =>
        plot(x + ((u - x) * a) / steps, n + ((v - n) * c) / steps)
      for (let a = 0; a < steps; a++)
        for (let c = 0; c < steps; c++) {
          b.quad(
            'plain',
            color,
            pt(a, c),
            pt(a + 1, c),
            pt(a + 1, c + 1),
            pt(a, c + 1),
          )
          if (near > 65 && steps > 1 && a === 0)
            b.beam(pt(0, c), pt(0, c + 1), 0.28, 0x899149)
          if (near > 65 && steps > 1 && c === 0)
            b.beam(pt(a, 0), pt(a + 1, 0), 0.34, 0x718244)
        }
    }
  b.flush()
  // A distant, illustrative valley rim surrounds the measured height grid.
  for (let j = 0; j < 2; j++) {
    const radius = 1900 + j * 330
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
  // One continuous wearing surface at the four-way junction avoids
  // overlapping strips, breaks in the bond and flickering at low angles.
  const apron = new T.PlaneGeometry(72, 72, 96, 96).rotateX(-Math.PI / 2)
  const p = apron.attributes.position
  for (let j = 0; j < p.count; j++) {
    const x = p.getX(j),
      n = -p.getZ(j)
    p.setY(j, ground(x, n) + 0.035)
  }
  apron.computeVertexNormals()
  paving.colorSpace = T.SRGBColorSpace
  paving.anisotropy = 8
  const courtyard = new T.Mesh(
    apron,
    new T.MeshLambertMaterial({ map: paving }),
  )
  courtyard.receiveShadow = true
  scene.add(courtyard)
  pave(240, 50, 41, 33, 1.1, 0.044, 0xd9ceba)
  const segments: number[][] = []
  for (const [line, w] of data.roads) {
    const path = streetLine(line)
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
        if (
          Math.max(Math.abs(e), Math.abs(n)) > 560 ||
          Math.max(Math.abs(e), Math.abs(n)) < 33.6
        )
          continue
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
    const dey = Math.hypot(a - 18.7, c - 28.9) < 3
    const coords = p.map(([x, n]) => new T.Vector2(x, n))
    const water = new T.Mesh(
      new T.ShapeGeometry(new T.Shape(coords)).rotateX(-Math.PI / 2),
      new T.MeshPhongMaterial({
        color: dey ? 0x537f77 : 0x459998,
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
      if (dey) {
        // Low brick boundary with a stone coping and pale rail between posts.
        const frame = local(x, h, -y, angle)
        for (const sign of [-1, 1])
          b.quad(
            'brick',
            0xcea091,
            frame(0, -0.09, 0.32 * sign),
            frame(l, -0.09, 0.32 * sign),
            frame(l, 0.4, 0.32 * sign),
            frame(0, 0.4, 0.32 * sign),
            l / 3,
            0.16,
          )
        for (const height of [0.76, 0.98])
          b.prop(frame(l / 2, height, 0), l, 0.048, 0.054, 0xc4c6bd, angle)
        const posts = Math.ceil(l / 2.45)
        for (let j = 0; j < posts; j++) {
          const u = (j * l) / posts
          b.prop(frame(u, 0.785, 0), 0.34, 0.78, 0.34, 0x995642, angle)
          b.prop(frame(u, 1.18, 0), 0.45, 0.1, 0.45, 0xe4dacc, angle)
          b.drum(frame(u, 1.31, 0), 0.25, 0.19, 0xece4d5, true)
        }
      }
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
        if (!dey && k % 4 === 0)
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
  const trees: XYZ[] = []
  for (const [x, y, h] of [
    [-8, -3, 4],
    [-11, 17, 6.9],
    [30, 13, 5.7],
    [25, -16, 6.4],
    [27, 22, 7],
    [29, 32, 5],
    [-17, -19, 6],
    [30, -12, 7],
    [-24, 11, 6],
    [39, 15, 8],
    [-10, 32, 8],
    [-22, -5, 5],
    [3, -22, 6],
  ])
    if (free(x, y)) trees.push([x, y, h])
  const forest = data.areas.filter((a) => a[1] === 'trees')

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
    trees.push([x, n, 3 + r() * 6.6])
  }
  // Use the same branching geometry, leaf detail and distance switching as the village.
  const seed = random(782)
  const plant = (u: number, v: number, h: number) =>
    trees.push([shikali.x + u, shikali.n - v, h])
  plant(grounds.chautara[0], grounds.chautara[1], 8.2)
  const [gx, gz] = grounds.grove
  for (const i of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
    const t = (i * Math.PI) / 6 + 0.08 * seed()
    plant(gx + 6.85 * Math.sin(t), gz + 6.85 * Math.cos(t), 6.3 + seed() * 3.8)
  }
  for (let i = 0; i < 29; i++) {
    const t = i * 2.4,
      d = 67 + seed() * 34
    plant(Math.sin(t) * d, Math.cos(t) * d, 5.5 + seed() * 5)
  }
  // Keep procedural trees out of the cleared museum sightline.
  const { x, n, angle } = museumSite
  const c = Math.cos(angle),
    s = Math.sin(angle)
  return grove(
    b,
    trees.filter(([u, v]) => {
      const forward = (u - x) * s - (v - n) * c
      const across = (u - x) * c + (v - n) * s
      return forward < 2 || forward > 37 || Math.abs(across) > 10
    }),
  )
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
