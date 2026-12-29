import * as T from 'three'
import { local, type Builder, type XYZ } from '../engine/mesh'
import { center, random, type Point } from '../world/data'
import { gap, mix, type Region } from './network'
import type { Bike } from './motion'

// One 1024px sheet, generated once. Rows are plaster and fired brick,
// columns are windows, front doors, shop shutters and blank returns.
function elevations() {
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const g = c.getContext('2d')!,
    rnd = random(326)
  const rect = (
    fill: string | CanvasGradient,
    x: number,
    y: number,
    w: number,
    h: number,
  ) => {
    g.fillStyle = fill
    g.fillRect(x, y, w, h)
  }
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 4; col++) {
      g.save()
      g.translate(col * 256, row * 256)
      g.beginPath()
      g.rect(0, 0, 256, 256)
      g.clip()
      const brick = row >= 2
      rect(brick ? '#9f7966' : '#f6f3e9', 0, 0, 256, 256)
      if (brick)
        for (let i = 0; i < 32; i++)
          for (let x = -12 * (i % 2); x < 256; x += 24)
            rect(
              'hsl(' + (12 + 9 * rnd()) + ',46%,' + (40 + rnd() * 16) + '%)',
              x,
              i * 8,
              23,
              7,
            )
      for (let i = 0; i < 500; i++)
        rect('#5834200a', rnd() * 256, rnd() * 256, 2 + rnd() * 14, rnd() * 20)
      const shade = g.createLinearGradient(0, 0, 0, 256)
      shade.addColorStop(0, '#2c1c1a8a')
      shade.addColorStop(0.19, '#23192404')
      shade.addColorStop(0.84, '#33211a00')
      shade.addColorStop(1, '#48332840')
      rect(shade, 0, 0, 256, 256)
      const frame = brick ? '#43281e' : '#373a3b'
      if (col < 2) {
        const w = col === 0 ? 166 : 118,
          x = (256 - w) / 2,
          y = row % 2 ? 39 : 53,
          h = row % 2 ? 149 : 121
        rect('#311c1244', x - 6, y + 5, w + 12, h + 12)
        rect(frame, x - 5, y - 6, w + 10, h + 14)
        const glass = g.createLinearGradient(0, y, 0, y + h)
        glass.addColorStop(0, '#1e2832')
        glass.addColorStop(0.22, '#425a65')
        glass.addColorStop(0.65, row % 2 ? '#859b9d' : '#63757c')
        glass.addColorStop(0.68, '#39474c')
        glass.addColorStop(1, '#192b36')
        rect(glass, x, y, w, h)
        if (col === 1)
          for (const k of [0, 1])
            for (let i = 0; i < 9; i++)
              rect(
                i % 2 ? '#e8ceaa95' : '#fce3bf88',
                x + k * (w - 27) + i * 3,
                y,
                3,
                h,
              )
        for (let i = 0; i <= 4; i++) rect(frame, x + (w * i) / 4 - 2, y, 4, h)
        rect(frame, x, y + 29, w, 5)
        rect('#ece2cd', x - 9, y + h + 6, w + 18, 6)
        rect('#241b1690', x - 9, y + h + 12, w + 18, 4)
        if (brick)
          for (let j = 0; j < 6; j++) rect('#26141488', x, y + 9 + j * 18, w, 2)
      } else if (col === 2) {
        rect('#2c2322', 36, 49, 184, 207)
        if (row % 2) {
          for (let i = 0; i < 36; i++)
            rect(i % 2 ? '#627674' : '#596765', 43, 57 + i * 5, 170, 4)
          rect('#292226', 40, 27, 176, 30)
          rect('#f2d585', 48, 35, 160, 3)
        } else {
          for (let j = 0; j < 2; j++) {
            const x = 48 + j * 82
            rect('#764832', x, 57, 78, 191)
            for (let i = 0; i < 3; i++) {
              rect('#392318', x + 7, 65 + i * 60, 64, 51)
              rect('#965e40', x + 10, 69 + i * 60, 58, 44)
            }
            rect('#e1ab56', x + (j ? 5 : 67), 148, 6, 17)
          }
        }
      }
      g.restore()
    }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function town(b: Builder, data: Region, bike: Bike) {
  const skin = new T.MeshLambertMaterial({
    map: elevations(),
    vertexColors: true,
    side: T.DoubleSide,
  })
  const blocks = new Map<string, Region['houses']>()
  for (const h of data.houses) {
    const [x, n] = center(h[0]),
      k = Math.floor(x / 85) + ',' + Math.floor(n / 85)
    if (!blocks.has(k)) blocks.set(k, [])
    blocks.get(k)!.push(h)
  }
  const lime = [
    0xedd8ad, 0xf1ba96, 0x91c7bb, 0xe2cc99, 0xb1c9cf, 0xf4e4ca, 0xe2a595,
  ]
  for (const block of blocks.values()) {
    const positions: number[] = [],
      colors: number[] = [],
      uv: number[] = []
    for (const [ring, height, , , id] of block) {
      const [x, n] = center(ring),
        base = b.ground(x, n),
        roof = base + height
      const rnd = random(id * 437),
        brick = n < 220 ? rnd() < 0.6 : rnd() < 0.19
      const wall = brick ? 0xffe3cf : lime[Math.floor(rnd() * lime.length)]
      const rim = brick ? 0x583930 : 0xeee1ca
      const floorCount = Math.max(1, Math.round(height / 3.1))
      const footprint = ring.map(([a, c]) => new T.Vector2(a, c))
      const sign = T.ShapeUtils.area(footprint) > 0 ? 1 : -1
      const road = bike.network.nearest([x, n])
      for (let j = 0; j < ring.length; j++) {
        // Keep local +Z outside even when OSM polygon winding differs.
        const a = ring[j],
          c = ring[(j + 1) % ring.length],
          len = gap(a, c)
        if (len < 0.04) continue
        const [start, end] = sign > 0 ? [a, c] : [c, a]
        const angle = Math.atan2(end[1] - start[1], end[0] - start[0])
        const at = local(start[0], base, -start[1], angle)
        const middle = mix(a, c, 0.5)
        const near = bike.network.nearest(middle)
        const outside = at(len / 2, 0, 0.7)
        const front =
          near.distance < 22 &&
          near.distance < road.distance + 0.3 &&
          len > 2.3 &&
          bike.network.clear([outside[0], -outside[2]], 0.12)
        const projection = front && near.distance > near.edge.w / 2 + 1.25
        const bays = Math.max(1, Math.round(len / 3.3)),
          span = len / bays
        function ledge(
          y: number,
          w: number,
          h: number,
          d: number,
          v: number,
          color: number,
          u = len / 2,
        ) {
          b.prop(at(u, y, v), w, h, d, color, angle)
        }
        const low =
          Math.min(0, b.ground(...a) - base, b.ground(...c) - base) - 0.45
        b.quad(
          'stone',
          0x997e66,
          at(0, low, 0),
          at(len, low, 0),
          at(len, 0.22, 0),
          at(0, 0.22, 0),
          len / 3,
          1,
        )
        for (let storey = 0; storey < floorCount; storey++) {
          const y = (storey * height) / floorCount,
            top = ((storey + 1) * height) / floorCount
          const balcony =
            projection && storey > 0 && (storey === 1 || id % 3 === 0)
          const row = (brick ? 2 : 0) + (id % 2)
          for (let i = 0; i < bays; i++) {
            const u = i * span,
              v = u + span
            const col =
              len < 1.65
                ? 3
                : !storey && front && (i === 0 || id % 2)
                  ? 2
                  : (i + id) % 2
            const tint = new T.Color(wall).multiplyScalar(
              storey === 0 ? 0.81 : 1,
            )
            const bay = [
              at(u, y || 0.22, 0),
              at(v, y || 0.22, 0),
              at(v, top, 0),
              at(u, top, 0),
            ]
            for (const k of [0, 1, 2, 0, 2, 3]) {
              positions.push(...bay[k])
              colors.push(tint.r, tint.g, tint.b)
              uv.push(
                (col + (k === 0 || k === 3 ? 0.01 : 0.99)) / 4,
                1 - (row + (k < 2 ? 0.99 : 0.01)) / 4,
              )
            }
          }
          if (front) {
            ledge(top - 0.06, len + 0.08, 0.13, 0.22, 0.055, rim)
            if (balcony) {
              ledge(y, len, 0.16, 1, 0.45, rim)
              for (const h of [0.37, 0.61, 0.91])
                ledge(y + h, len, 0.045, 0.04, 0.91, 0x383539)
              const bars = Math.ceil(len / 0.44)
              for (let k = 0; k <= bars; k++)
                ledge(
                  y + 0.47,
                  0.045,
                  0.89,
                  0.045,
                  0.91,
                  0x353437,
                  (len * k) / bars,
                )
            }
            if (!storey && projection && id % 2) {
              const awning = [0x207876, 0x933e33, 0xc38139][id % 3]
              ledge(2.65, len, 0.1, 0.96, 0.44, awning)
              ledge(2.54, len, 0.24, 0.06, 0.91, awning)
              ledge(2.44, len, 0.04, 0.07, 0.92, 0xf4dfb2)
            }
          }
        }
        if (near.distance < 35) ledge(height + 0.18, len, 0.35, 0.17, 0, rim)
      }
      for (const [i, j, k] of T.ShapeUtils.triangulateShape(footprint, [])) {
        const v = (i: number): XYZ => [ring[i][0], roof, -ring[i][1]]
        b.quad('plain', 0x94897c, v(i), v(j), v(k), v(k))
      }
      if (id % 3 && height > 5 && Math.abs(T.ShapeUtils.area(footprint)) > 30) {
        b.drum([x, roof + 0.64, -n], 0.54, 1.24, 0x323738)
        for (const h of [0.16, 0.35, 0.96, 1.15])
          b.drum([x, roof + h, -n], 0.57, 0.05, 0x484b49)
        b.drum([x, roof + 1.28, -n], 0.31, 0.12, 0x272b2d)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.computeVertexNormals()
    const m = new T.Mesh(g, skin)
    m.receiveShadow = m.castShadow = true
    b.scene.add(m)
    b.flush()
  }
}
