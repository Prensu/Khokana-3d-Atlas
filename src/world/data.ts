import {
  millSite,
  museumSite,
  shikali,
  grounds,
  distanceToShikali,
} from './layout'
export type Point = [number, number] // metres east, north, matching the upload
export interface Village {
  name: string
  lat: number
  lon: number
  size: number
  buildings: [Point[], number, string, string, number][]
  roads: [Point[], number][]
  fronts?: Record<number, number>
  streets?: [number, string, boolean][]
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
export type PlaceId =
  'temple' | 'pond' | 'oil' | 'kha' | 'fields' | 'hiti' | 'light' | 'shikali'
export type Place = {
  id: PlaceId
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
    id: 'temple',
    name: 'Rudrayani Temple',
    type: 'Chwe Lachi',
    at: [-0.17, 0.19],
    height: 18.55,
    eye: [27, 7.5, 24],
    walk: [13, 5.5],
    text: 'This three-roofed temple is the heart of Khokana. It is home to Rudrayani, the mother goddess who protects the village. During Shikali Jatra, she leaves this temple and is carried by chariot to Shikali.',
  },
  {
    id: 'pond',
    name: 'Dey Pukhu',
    type: 'Sacred pond',
    at: [18.7, 28.9],
    height: 0.4,
    eye: [15, 27, 15],
    walk: [10, 21],
    text: "Dey Pukhu means God's Pond. Local legend says Rudrayani Temple once stood much taller, and that its upper roofs fell into this water during an earthquake. Each August, around Gai Jatra, the village gathers here for the pond's own festival, Dey Pukhu Jatra.",
  },
  {
    id: 'light',
    name: 'Khokana Museum',
    type: 'Bijuli Ghar',
    at: [museumSite.x + 2.9, museumSite.n + 1.4],
    height: 8.8,
    eye: [16, 4.2, 21],
    walk: [museumSite.x + 5, museumSite.n + 7.1],
    text: "Bijuli Ghar, the house of light, was the first house in Nepal to get electricity. In 1911, under Prime Minister Chandra Shumsher, power from Pharping, Nepal's first hydropower plant, was tested here. Locals say the light was switched on once and stayed lit for three years. The 2015 earthquake badly damaged the house, so this model shows how it looked before.",
  },
  {
    id: 'oil',
    name: 'Mustard oil mill',
    type: 'Illustrative workshop',
    at: [millSite.x, millSite.n],
    height: 4.2,
    eye: [-7.8, 2.4, 2.8],
    walk: [-43, -10.5],
    text: "Khokana is famous for its mustard oil. In 1996, Nepal put the village and its oil-making tradition on its Tentative List for UNESCO World Heritage. Follow the steps to see how seeds become oil. This mill's location is an estimate.",
  },
  {
    id: 'kha',
    name: 'Kha Pukhu',
    type: 'Village pond',
    at: [241, 50],
    height: 0.5,
    eye: [32, 30, 37],
    walk: [221, 53],
    text: 'Kha Pukhu is one of the old ponds around Khokana. Most of them were once filled by the Rajkulo, a royal canal that carried water from Tika Bhairab. Ponds like this stored water for the village and its fields.',
  },
  {
    id: 'shikali',
    name: 'Shikali',
    type: 'Home of Shikali Jatra',
    at: [shikali.x, shikali.n],
    height: 9.3,
    eye: [-9, 1, -18],
    walk: [shikali.x + 2, shikali.n - 14],
    text: "Shikali is Khokana's mother goddess, also called Ajima. When much of Nepal celebrates Dashain, Khokana celebrates Shikali Jatra instead. Rudrayani's chariot comes here from the village, and masked dancers become gods on this open field.",
  },
  {
    id: 'fields',
    name: 'Mustard fields',
    type: 'Agricultural landscape',
    at: [362, -225],
    height: 1,
    eye: [28, 15, -24],
    walk: [361, -240],
    text: 'In the cooler months, yellow mustard flowers cover parts of the valley. The map shows real farmland. The crops shown here may change from year to year.',
  },
  {
    id: 'hiti',
    name: 'Tarpa Pukhu Hiti',
    type: 'Stone water spout',
    at: [-433.43, 80.79],
    height: 2,
    eye: [5, 5, -10],
    walk: [-430, 75],
    text: 'A hiti is a public water spout. People walked down the steps to collect water and meet their neighbours. The spout is on the map. We estimated the shape of the stone basin.',
  },
]
export function placeIndex(id: string) {
  return places.findIndex((p) => p.id === id)
}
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
    const u = Math.max(
        0,
        Math.min(d.rows[0].length - 1.001, d.x + x / d.spacing),
      ),
      v = Math.max(0, Math.min(d.rows.length - 1.001, d.y - n / d.spacing)),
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
  const hill = land(shikali.x, shikali.n)
  return (x: number, n: number) => {
    const dist = distanceToShikali(x, n)
    if (dist < 112) {
      // Level dance area with a shallow grassy bank behind the grove.
      const t = Math.max(0, (dist - 62) / 50)
      // Level the pond bed through the outer railing, including nearby terrain vertices.
      const pondDistance = Math.hypot(
        x - shikali.x - grounds.grove[0],
        n - shikali.n + grounds.grove[1],
      )
      const bank = Math.max(0, Math.min(1, (pondDistance - 11) / 8))
      const shoulder =
        bank *
        bank *
        (3 - 2 * bank) *
        3.2 *
        Math.exp(
          -(
            ((x - shikali.x - 38) / 26) ** 2 +
            ((n - shikali.n - 46) / 12) ** 2
          ),
        )
      return (
        hill + shoulder * (1 - t) + (land(x, n) - hill) * t * t * (3 - 2 * t)
      )
    }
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
