import { millSite } from './layout'
export type Point = [number, number] // metres east, north, matching the upload
export interface Village {
  name: string
  lat: number
  lon: number
  size: number
  buildings: [Point[], number, string, string, number][]
  roads: [Point[], number][]
  areas: [Point[], string][]
  stops: [number, number, number, string, string, number][]
}
export interface DEM {
  x: number
  y: number
  spacing: number
  rows: number[][]
}
export type Mode = '3D View' | 'Walk' | 'Satellite'
export type Weather = 'Clear' | 'Rain' | 'Fog'
export type Place = {
  name: string
  type: string
  at: Point
  height: number
  eye: [number, number, number]
  walk: Point
  text: string
}
export const places: Place[] = [
  {
    name: 'Rudrayani Temple',
    type: 'Chwe Lachi',
    at: [-0.17, 0.19],
    height: 17,
    eye: [22, 15, 26],
    walk: [13, 5.5],
    text: 'Look up at the inclined timber lattice beneath the first roof. This three-tiered shrine to Khokana’s guardian goddess anchors Chwe Lachi square. Each year, Sikali Jatra brings the community together in honour of Rudrayani. Masked dancers carry the story of the deities into the village.',
  },
  {
    name: 'Dey Pukhu',
    type: 'Sacred water',
    at: [18.7, 28.9],
    height: 0.4,
    eye: [15, 27, 15],
    walk: [10, 21],
    text: 'Dey Pukhu sits beside Chwe Lachi. On 23 May 1996, Nepal submitted Khokana and its mustard-oil heritage to UNESCO’s Tentative List. The proposal links the industry to the village courtyards and drainage. World Heritage inscription is a separate step.',
  },
  {
    name: 'Mustard oil mill',
    type: 'Illustrative workshop',
    at: [millSite.x, millSite.n],
    height: 4.2,
    eye: [-7.8, 2.4, 2.8],
    walk: [-43, -10.5],
    text: 'Khokana’s millers worked wooden presses by hand. Compare the beam with a later machine.',
  },
  {
    name: 'Khaa Pukhu',
    type: 'Eastern approach',
    at: [241, 50],
    height: 0.5,
    eye: [32, 30, 37],
    walk: [221, 53],
    text: 'Look west from the pond towards the village. In the story of Bijuli Ghar, a home in Khokana was the first in Nepal to receive electric light, around 1911. This is a family account. This pond marks the eastern approach to the village.',
  },
  {
    name: 'Mustard fields',
    type: 'Agricultural landscape',
    at: [362, -225],
    height: 1,
    eye: [28, 15, -24],
    walk: [361, -240],
    text: 'Mustard flowers turn parts of the valley yellow in the cool season. Khokana’s oil-making tradition links these fields with the presses in town. The farmland outline is mapped here. Individual crops and plot divisions are illustrative.',
  },
  {
    name: 'Tarpa Pukhu Hiti',
    type: 'Stone water spout',
    at: [-433.43, 80.79],
    height: 2,
    eye: [5, 5, -10],
    walk: [-430, 75],
    text: 'A hiti is a public water spout, often reached by descending stone steps. Across the Kathmandu Valley these places supplied water and gave neighbours a place to meet. This model marks the mapped spout with an illustrative stone basin.',
  },
]
export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function inside(x: number, y: number, p: Point[]) {
  let hit = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[i],
      [c, d] = p[j]
    if (b > y != d > y && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit
  }
  return hit
}
export function center(p: Point[]): Point {
  return p.reduce<Point>(
    (v, q) => [v[0] + q[0] / p.length, v[1] + q[1] / p.length],
    [0, 0],
  )
}
export function terrain(d: DEM, data: Village) {
  function sample(x: number, n: number) {
    const u = d.x + x / d.spacing,
      v = d.y - n / d.spacing,
      i = Math.floor(u),
      j = Math.floor(v)
    const a = u - i,
      b = v - j
    return (
      (1 - b) * (d.rows[j][i] * (1 - a) + d.rows[j][i + 1] * a) +
      b * (d.rows[j + 1][i] * (1 - a) + d.rows[j + 1][i + 1] * a)
    )
  }
  const base = sample(0, 0)
  const ponds = data.areas
    .filter(([p, k]) => k === 'water' && p.length < 15)
    .map(([p]) => [
      ...center(p),
      Math.max(
        ...p.map(([x, n]) => Math.hypot(x - center(p)[0], n - center(p)[1])),
      ) + 5,
    ])
  function land(x: number, n: number) {
    const t = Math.min(1, Math.max(0, (Math.hypot(x * 0.78, n) - 85) / 160))
    return (sample(x, n) - base) * t * t * (3 - 2 * t)
  }
  return (x: number, n: number) => {
    // Keep temple, shelters and pond level. Gentle approach slopes are
    // inferred because the DEM cannot resolve these lanes. Blend out by 70 m.
    const reach = Math.hypot(x, n)
    if (reach < 70) {
      const down =
        Math.max(0, x - 17 - n * 0.35) * Math.max(0, Math.min(1, (16 - n) / 9))
      const grade = 0.015 * Math.max(0, -x - 10) - 0.014 * down
      return grade * Math.min(1, (70 - reach) / 27)
    }
    for (const [a, b, r] of ponds) {
      const delta = Math.hypot(x - a, n - b) - r
      if (delta < 18) {
        const t = Math.max(0, delta / 18)
        return land(a, b) * (1 - t) + land(x, n) * t
      }
    }
    return land(x, n)
  }
}

// Round bends on the approaches, preserving the mapped endpoints at the
// junction. Only the render/traffic polyline changes, never the OSM layer.
export function streetLine(line: Point[]): Point[] {
  const path: Point[] = []
  for (let i = 0; i < line.length; i++) {
    const p = line[i]
    if (i === 0 || i === line.length - 1 || Math.hypot(...p) > 36) {
      path.push(p)
      continue
    }
    const tangent = ([x, n]: Point): Point => {
      const f = Math.min(
        0.35,
        3.2 / Math.max(0.01, Math.hypot(x - p[0], n - p[1])),
      )
      return [p[0] + (x - p[0]) * f, p[1] + (n - p[1]) * f]
    }
    const [a, b] = tangent(line[i - 1]),
      [x, n] = tangent(line[i + 1])
    for (let k = 0; k <= 8; k++) {
      const t = k / 8,
        u = 1 - t
      path.push([
        u * u * a + 2 * u * t * p[0] + t * t * x,
        u * u * b + 2 * u * t * p[1] + t * t * n,
      ])
    }
  }
  return path
}
