import type { Clearance } from './clearance'
import { elevations, frontage } from '../world/frontages'
import * as T from 'three'
import type { Palette } from './materials'
import { center, random, type Village } from '../world/data'
export type XYZ = [number, number, number]
export type Ground = (x: number, n: number) => number
type Surface = keyof Omit<Palette, 'day' | 'night' | 'glow'>
const cube = new T.BoxGeometry(),
  ball = new T.DodecahedronGeometry(1),
  round = new T.CylinderGeometry(1, 1, 1, 12),
  cone = new T.CylinderGeometry(0, 1, 1, 12)
export const V = T.Vector3
export const dist = (a: XYZ, b: XYZ) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
export const wood = 0x512d20,
  mahogany = 0x361e19,
  gold = 0xf6b840
export function local(x: number, y: number, z: number, a: number) {
  const c = Math.cos(a),
    s = Math.sin(a)
  return (u: number, h: number, v: number): XYZ => [
    x + u * c + v * s,
    h + y,
    z - u * s + v * c,
  ]
}
// Static faces are batched by material. Repeated props share geometry.
export class Builder {
  private building?: T.Box3
  private point = new V()
  private bounds = new T.Box3()
  beginBuilding() {
    this.building = this.clearance?.add()
  }
  endBuilding() {
    this.building = undefined
  }
  private batches = new Map<
    Surface,
    { p: number[]; uv: number[]; color: number[] }
  >()
  private instancedMat = new T.MeshLambertMaterial({ flatShading: true })
  private instances = new Map<T.BufferGeometry, [T.Matrix4, T.Color][]>()
  constructor(
    public scene: T.Scene,
    public m: Palette,
    public ground: Ground,
    public clearance?: Clearance,
  ) {}
  quad(
    mat: Surface,
    color: number,
    a: XYZ,
    b: XYZ,
    c: XYZ,
    d: XYZ,
    u = 1,
    v = 1,
    inset = 0,
  ) {
    let batch = this.batches.get(mat)
    if (!batch) {
      batch = { p: [], uv: [], color: [] }
      this.batches.set(mat, batch)
    }
    const col = new T.Color(color)
    for (const q of [a, b, c, a, c, d]) {
      if (this.building) this.building.expandByPoint(this.point.set(...q))
      batch.p.push(...q)
      batch.color.push(col.r, col.g, col.b)
    }
    batch.uv.push(0, 0, u, 0, u - inset, v, 0, 0, u - inset, v, inset, v)
  }
  prop(
    p: XYZ,
    w: number,
    h: number,
    d: number,
    color: number,
    angle = 0,
    shape: T.BufferGeometry = cube,
    q?: T.Quaternion,
  ) {
    let list = this.instances.get(shape)
    if (!list) {
      list = []
      this.instances.set(shape, list)
    }
    list.push([
      new T.Matrix4().compose(
        new V(...p),
        q || new T.Quaternion().setFromAxisAngle(new V(0, 1, 0), angle),
        new V(w, h, d),
      ),
      new T.Color(color),
    ])
    if (this.building) {
      if (!shape.boundingBox) shape.computeBoundingBox()
      this.bounds
        .copy(shape.boundingBox!)
        .applyMatrix4(list[list.length - 1][0])
      this.building.union(this.bounds)
    }
  }
  orb(p: XYZ, w: number, h: number, d: number, color: number) {
    this.prop(p, w, h, d, color, 0, ball)
  }
  drum(p: XYZ, r: number, h: number, color: number, tip = false) {
    this.prop(p, r, h, r, color, 0, tip ? cone : round)
  }
  beam(a: XYZ, b: XYZ, size: number, color: number, depth = size) {
    const x = new V(...a),
      y = new V(...b),
      delta = y.clone().sub(x)
    this.prop(
      x.lerp(y, 0.5).toArray(),
      size,
      delta.length(),
      depth,
      color,
      0,
      cube,
      new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), delta.normalize()),
    )
  }
  flush() {
    for (const [key, { p, uv, color }] of this.batches) {
      const g = new T.BufferGeometry()
      for (const [k, v, n] of [
        ['position', p, 3],
        ['uv', uv, 2],
        ['color', color, 3],
      ] as const)
        g.setAttribute(k, new T.Float32BufferAttribute(v, n))
      g.computeVertexNormals()
      const mesh = new T.Mesh(g, this.m[key])
      mesh.receiveShadow = true
      mesh.castShadow = key !== 'stone'
      this.scene.add(mesh)
    }
    for (const [g, list] of this.instances) {
      const mesh = new T.InstancedMesh(g, this.instancedMat, list.length)
      list.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m)
        mesh.setColorAt(i, c)
      })
      mesh.castShadow = mesh.receiveShadow = true
      this.scene.add(mesh)
    }
    this.instances.clear()
    this.batches.clear()
  }
}
// One spacious flat roof per compass octant, independent of screen size.
const tankWays = new Set([
  452526966, 1246877595, 452533095, 452532987, 428846652, 1248231474, 341000235,
  340999731,
])
export function buildings(
  b: Builder,
  data: Pick<Village, 'buildings' | 'fronts'>,
  custom: (b: Builder, house: Village['buildings'][number]) => boolean,
) {
  const rnd = random(12)
  // Separate neighbourhoods so the GPU can skip blocks outside the frustum.
  const groups = new Map<string, Village['buildings']>()
  for (const house of data.buildings) {
    const key = center(house[0])
      .map((v) => Math.round(v / 105))
      .join(',')
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(house)
  }
  for (const houses of groups.values()) {
    for (const house of houses) {
      b.beginBuilding()
      if (custom(b, house)) continue
      const [p, estimate, source, taggedRoof, id] = house
      const style = source === 'estimate' ? elevations[id] : undefined
      const h = style ? style.levels * style.storey : estimate
      const roof = taggedRoof || style?.roof
      const [x, n] = center(p),
        base = b.ground(x, n),
        top = base + h
      let angle = 0,
        max = 0,
        area = 0
      const entry = data.fronts?.[id]
      const detail = Math.hypot(x, n) < (innerWidth < 760 ? 78 : 140)
      const floors = Math.max(1, Math.round(h / 3.1)),
        tint = [0xfbe2d0, 0xeba785, 0xfff6dc, 0xdac5ac, 0xf3c2a1, 0xf1ddcc][
          id % 6
        ]
      for (let j = 0; j < p.length; j++) {
        const [a, y] = p[j],
          [c, f] = p[(j + 1) % p.length],
          dx = c - a,
          dn = f - y,
          l = Math.hypot(dx, dn)
        area += a * f - y * c
        if (l > max) {
          max = l
          angle = Math.atan2(dn, dx)
        }
        if (l < 0.03) continue
        if (style) {
          frontage(b, style, j, id, [a, y], [c, f], [x, n], base, h)
          continue
        }
        const at = local(a, base, -y, Math.atan2(dn, dx))
        const low =
          Math.min(0, b.ground(a, y) - base, b.ground(c, f) - base) - 0.45
        b.quad(
          'brick',
          0x876858,
          at(0, low, 0),
          at(l, low, 0),
          at(l, 0.24, 0),
          at(0, 0.24, 0),
          l / 3,
          (0.24 - low) / 3,
        )
        const bays = Math.max(1, Math.round(l / 3.15))
        for (let k = 0; k < floors; k++) {
          const bottom = Math.max(0.24, (h * k) / floors),
            up = (h * (k + 1)) / floors
          const face = (u: number, v: number, m: Surface, count: number) =>
            b.quad(
              m,
              tint,
              at(u, bottom, 0),
              at(v, bottom, 0),
              at(v, up, 0),
              at(u, up, 0),
              count,
            )
          if (l < 1.85) face(0, l, 'brick', l / 3)
          else if (k === 0 && entry !== undefined && j !== entry) {
            face(0, l, 'brick', l / 3)
          } else if (k === 0) {
            face(0, l / bays, 'door', 1)
            if (bays > 1) face(l / bays, l, 'wall', bays - 1)
          } else face(0, l, rnd() < 0.35 ? 'lit' : 'wall', bays)
          // Beyond the detailed centre, concentrate trim on the lane side.
          if (!detail && entry === j) {
            const theta = Math.atan2(dn, dx)
            b.prop(at(l / 2, up - 0.09, 0), l, 0.18, 0.22, wood, theta)
            for (let i = 0; i < bays; i++) {
              const u = ((i + 0.5) * l) / bays
              b.prop(
                at(u, bottom + (up - bottom) * 0.84, 0),
                (0.8 * l) / bays,
                0.14,
                0.36,
                mahogany,
                theta,
              )
              if (k || i)
                b.prop(
                  at(u, bottom + (up - bottom) * 0.29, 0),
                  (0.77 * l) / bays,
                  0.11,
                  0.34,
                  wood,
                  theta,
                )
            }
          }
          if (detail && l > 2) {
            b.prop(
              at(l / 2, up - 0.085, 0),
              l,
              0.17,
              0.23,
              wood,
              Math.atan2(dn, dx),
            )
            if (k > 0)
              for (let i = 0; i < bays; i++) {
                const u = ((i + 0.5) * l) / bays
                b.prop(
                  at(u, bottom + (up - bottom) * 0.29, 0),
                  (l / bays) * 0.75,
                  0.13,
                  0.37,
                  mahogany,
                  Math.atan2(dn, dx),
                )
                b.prop(
                  at(u, bottom + (up - bottom) * 0.84, 0),
                  (l / bays) * 0.79,
                  0.13,
                  0.33,
                  wood,
                  Math.atan2(dn, dx),
                )
                if (k === floors - 1 && id % 3 && l > 3) {
                  const theta = Math.atan2(dn, dx)
                  const w = (l / bays) * 0.77
                  b.prop(at(u, up - 0.44, 0), w, 0.1, 0.85, mahogany, theta)
                  b.prop(
                    at(u, up - 0.35, 0),
                    w + 0.11,
                    0.095,
                    0.88,
                    id % 5 ? 0x8b4127 : 0x764233,
                    theta,
                  )
                  for (const sign of [-1, 1]) {
                    const col = u + sign * w * 0.414
                    b.prop(at(col, up - 1.31, 0), 0.12, 1.7, 0.28, wood, theta)
                    b.prop(
                      at(col, up - 0.69, 0),
                      0.2,
                      0.31,
                      0.48,
                      mahogany,
                      theta,
                    )
                    b.prop(
                      at(col, up - 0.89, 0),
                      0.17,
                      0.08,
                      0.34,
                      0xbb7441,
                      theta,
                    )
                  }
                }
              }
          }
        }
      }
      const c = Math.cos(angle),
        s = Math.sin(angle)
      const us = p.map(([a, y]) => a * c + y * s),
        vs = p.map(([a, y]) => a * s - y * c)
      const mid = (r: number[]) => (Math.max(...r) + Math.min(...r)) / 2
      const L = Math.max(...us) - Math.min(...us),
        W = Math.max(...vs) - Math.min(...vs)
      const at = local(
        mid(us) * c + mid(vs) * s,
        top,
        mid(vs) * c - mid(us) * s,
        angle,
      )
      if (
        roof === 'flat' ||
        Math.abs(area) < 1.51 * L * W ||
        (!roof && id % 9 === 0)
      ) {
        const coords = p.map(([x, y]) => new T.Vector2(x, -y))
        for (const [i, j, k] of T.ShapeUtils.triangulateShape(coords, [])) {
          const v = (r: number): XYZ => [p[r][0], top, -p[r][1]]
          b.quad('plain', 0xc3ab90, v(i), v(j), v(k), v(i))
        }
        if (detail) {
          for (let j = 0; j < p.length; j++) {
            const [a, y] = p[j],
              [c, f] = p[(j + 1) % p.length]
            b.beam([a, top + 0.14, -y], [c, top + 0.14, -f], 0.27, 0xcba489)
          }
          if (style && L > 7 && W > 5 && (id % 2 || id === 359250124)) {
            const px = -L * 0.2,
              pz = W * 0.13
            b.prop(
              at(px, 1.04, pz),
              2.87,
              2.1,
              2.57,
              style.finish === 'brick' ? 0x9b5341 : style.wall,
              angle,
            )
            b.prop(at(px, 2.15, pz), 3.15, 0.16, 2.87, 0xbba797, angle)
            b.prop(at(px, 1, pz + 1.306), 0.92, 1.92, 0.08, wood, angle)
            b.prop(
              at(px + 0.87, 1.35, pz + 1.306),
              0.53,
              0.48,
              0.08,
              mahogany,
              angle,
            )
          }
          if (style && L > 6 && W > 4) {
            for (let i = 0; i < p.length; i++) {
              const [x, n] = p[i],
                [x2, n2] = p[(i + 1) % p.length]
              b.beam([x, top + 0.64, -n], [x2, top + 0.64, -n2], 0.04, 0x554c43)
              const count = Math.ceil(Math.hypot(x2 - x, n2 - n) / 0.78)
              for (let k = 0; k < count; k++) {
                const t = k / count
                b.prop(
                  [x + (x2 - x) * t, top + 0.4, -n - (n2 - n) * t],
                  0.032,
                  0.48,
                  0.032,
                  0x504b45,
                )
              }
            }
          }
        }
        if (tankWays.has(id) && Math.hypot(x, n) > 60) {
          b.drum([x, top + 0.45, -n], 0.42, 0.9, 0x817971)
          for (const y of [0.08, 0.44, 0.84])
            b.drum([x, top + y, -n], 0.44, 0.04, 0x726c65)
          b.drum([x, top + 0.94, -n], 0.29, 0.08, 0x67625d)
        }
        continue
      }
      const u = L / 2 + 0.28,
        v = W / 2 + 0.5,
        rise = Math.min(3, W * 0.28 + 0.18)
      const hip =
        roof === 'gabled' || (!roof && id % 3 === 1)
          ? 0
          : Math.min(u - 0.12, v * 0.86)
      const color = [
        0xffe0bb, 0xe0b994, 0xde997d, 0x979598, 0xfcc79a, 0xb9b1b8, 0xffedce,
      ][id % 7]
      b.prop(at(0, -0.09, 0), 2 * u, 0.24, 2 * v, mahogany, angle)
      for (const side of [-1, 1]) {
        const left = at(-u, 0, side * v),
          right = at(u, 0, side * v),
          hi = at(u - hip, rise, 0),
          lo = at(-u + hip, rise, 0)
        // The fascia and ridge project past the brickwork.
        b.quad('tile', color, left, right, hi, lo, L / 2.7, v / 2.8, hip / 2.7)
        b.beam(at(-u, 0.03, side * v), at(u, 0.03, side * v), 0.12, 0x904930)
        const apex = side === 1 ? hi : lo,
          A = at(side * u, 0, -v),
          B = at(side * u, 0, v)
        b.quad(
          hip ? 'tile' : 'brick',
          hip ? color : tint,
          A,
          B,
          apex,
          apex,
          (2 * v) / 2.7,
          rise / 2,
          v / 2.7,
        )
        if (hip) {
          b.beam(A, apex, 0.16, 0x98523b)
          b.beam(B, apex, 0.16, 0x98523b)
        }
      }
      b.prop(
        at(0, rise + 0.04, 0),
        2 * (u - hip) + 0.46,
        0.21,
        0.23,
        0x88422e,
        angle,
      )
    }
    b.endBuilding()
    b.flush()
  }
}
