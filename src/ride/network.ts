import type { Point, Village } from '../world/data'
import { nearWall } from '../engine/clearance'

export interface Region {
  points: Record<number, Point>
  edges: [number, number, number, number][]
  stops: [string, number, number, Point][]
  houses: Village['buildings']
  water: Point[][]
}
export const gap = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
export const heading = (a: Point, b: Point) =>
  Math.atan2(b[0] - a[0], b[1] - a[1])
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
export const mix = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
]
export function roads(data: Region) {
  const { points, edges } = data
  const links = new Map<number, number[]>()
  for (const [a, b] of edges) {
    for (const [i, j] of [
      [a, b],
      [b, a],
    ]) {
      if (!links.has(i)) links.set(i, [])
      links.get(i)!.push(j)
    }
  }
  const cells = new Map<string, Point[][]>()
  for (const ring of [...data.houses.map((h) => h[0]), ...data.water]) {
    const xs = ring.map((v) => v[0]),
      ns = ring.map((v) => v[1])
    for (
      let i = Math.floor((Math.min(...xs) - 1) / 20);
      i <= Math.floor((Math.max(...xs) + 1) / 20);
      i++
    )
      for (
        let j = Math.floor((Math.min(...ns) - 1) / 20);
        j <= Math.floor((Math.max(...ns) + 1) / 20);
        j++
      ) {
        const k = i + ',' + j
        if (!cells.has(k)) cells.set(k, [])
        cells.get(k)!.push(ring)
      }
  }
  function clear([x, n]: Point, r = 0.56) {
    return !cells
      .get(Math.floor(x / 20) + ',' + Math.floor(n / 20))
      ?.some((poly) => nearWall(x, n, poly, r))
  }
  const spans = edges.map(([a, b, w]) => {
    const [x, n] = points[a],
      dx = points[b][0] - x,
      dn = points[b][1] - n
    return { a, b, w, x, n, dx, dn, l2: dx * dx + dn * dn }
  })
  function nearest(p: Point) {
    let best = Infinity,
      edge = spans[0],
      fraction = 0
    for (const s of spans) {
      const x = p[0] - s.x,
        n = p[1] - s.n
      const t = Math.max(0, Math.min(1, (x * s.dx + n * s.dn) / s.l2))
      const d = (x - s.dx * t) ** 2 + (n - s.dn * t) ** 2
      if (d < best) {
        best = d
        edge = s
        fraction = t
      }
    }
    return {
      edge,
      distance: Math.sqrt(best),
      center: mix(points[edge.a], points[edge.b], fraction),
    }
  }
  // Solve once per destination, including when the rider takes a different turn.
  function navigate(end: number) {
    const cost = new Map([[end, 0]]),
      next = new Map<number, number>(),
      open = new Set([end])
    while (open.size) {
      let a = open.values().next().value!
      for (const b of open) if (cost.get(b)! < cost.get(a)!) a = b
      open.delete(a)
      for (const b of links.get(a) ?? []) {
        const d = cost.get(a)! + gap(points[a], points[b])
        if (d < (cost.get(b) ?? Infinity)) {
          cost.set(b, d)
          next.set(b, a)
          open.add(b)
        }
      }
    }
    if (cost.size !== links.size) throw Error('Disconnected destination')
    return (p: Point) => {
      const {
        edge: { a, b },
        center,
      } = nearest(p)
      const via = (i: number) => gap(center, points[i]) + cost.get(i)!
      let i = via(a) < via(b) ? a : b
      const distance = via(i)
      const line = [center, points[i]]
      while (i !== end) {
        i = next.get(i)!
        line.push(points[i])
      }
      return { distance, line }
    }
  }
  return { nearest, navigate, clear }
}
export function ahead(line: Point[], distance: number) {
  for (let i = 1; i < line.length; i++) {
    const len = gap(line[i - 1], line[i])
    if (len > distance) return mix(line[i - 1], line[i], distance / len)
    distance -= len
  }
  return line[line.length - 1]
}
