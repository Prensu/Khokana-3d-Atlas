import { inside, random, streetLine, type Point, type Village } from '../world/data'
import { galleryWay, onMonument } from '../world/layout'

const scales = {
  Daura: 1.01,
  Haku: 0.902,
  Sari: 0.957,
  Kurta: 0.928,
  Elder: 0.98,
  Jacket: 1.046,
  Rider: 1,
}
export type Look = keyof typeof scales
export type Motion = 'Idle' | 'Walk' | 'Talk' | 'Sit' | 'Ride'
export function person(
  look: Look,
  [x, n]: Point,
  yaw: number,
  motion: Motion,
  phase = 0,
) {
  return { look, x, n, yaw, motion, phase, scale: scales[look], distance: 0 }
}
export type Person = ReturnType<typeof person>
const separation = 0.91
const poles = [
  [8.95, 15.38],
  [20.75, 2.32],
  [33.5, -6.4],
  [-7.3, 14],
  [13.23, -6.28],
  [12.58, -4.91],
]
// Reject entire paths up front. East/north coordinates, in metres.
export function clearance(data: Village, padding = 2) {
  const rings = [
    ...data.buildings.filter((h) => h[4] !== galleryWay).map((h) => h[0]),
    ...data.areas.filter((a) => a[1] === 'water').map((a) => a[0]),
  ]
  const cells = new Map<string, Point[][]>()
  for (const p of rings) {
    const x = p.map((q) => q[0]),
      n = p.map((q) => q[1])
    for (
      let i = Math.floor((Math.min(...x) - padding) / 16);
      i <= Math.floor((Math.max(...x) + padding) / 16);
      i++
    )
      for (
        let j = Math.floor((Math.min(...n) - padding) / 16);
        j <= Math.floor((Math.max(...n) + padding) / 16);
        j++
      ) {
        const key = i + ',' + j
        if (!cells.has(key)) cells.set(key, [])
        cells.get(key)!.push(p)
      }
  }
  return (x: number, n: number, r = 0.53) => {
    if (
      Math.max(Math.abs(x), Math.abs(n)) > 496 ||
      Math.hypot(x + 0.17, n - 0.19) < 7.05 + r ||
      poles.some(([a, b]) => Math.hypot(x - a, n - b) < r + 0.41)
    )
      return false
    for (const [a, b] of [
      [0, 0],
      [r, 0],
      [-r, 0],
      [0, r],
      [0, -r],
    ])
      if (onMonument(x + a, n + b)) return false
    for (const p of cells.get(Math.floor(x / 16) + ',' + Math.floor(n / 16)) ??
      []) {
      if (inside(x, n, p)) return false
      for (let k = 0; k < p.length; k++) {
        const [a, b] = p[k],
          [c, d] = p[(k + 1) % p.length],
          u = c - a,
          v = d - b
        const f = Math.max(
          0,
          Math.min(1, ((x - a) * u + (n - b) * v) / (u * u + v * v || 1)),
        )
        if ((x - a - u * f) ** 2 + (n - b - v * f) ** 2 < r * r) return false
      }
    }
    return true
  }
}

export function streetLife(data: Village) {
  const clear = clearance(data),
    rand = random(429)
  const people: Person[] = []
  const pairs: Person[][] = []
  function chat(a: Look, b: Look, p: Point, q: Point) {
    const yaw = Math.atan2(q[0] - p[0], p[1] - q[1])
    const pair = [
      person(a, p, yaw - 0.27, 'Talk'),
      person(b, q, yaw + Math.PI + 0.2, 'Idle', 0.42),
    ]
    pairs.push(pair)
    people.push(...pair)
  }
  chat('Daura', 'Haku', [12.54, 8.3], [13.91, 8.68])
  chat('Kurta', 'Jacket', [-5.46, 15.21], [-4.46, 15.9])
  // Middle and eastern doors on the carved frontage, way 1248231446.
  const doors = data.buildings.find((b) => b[4] === 1248231446)![0]
  const [[a, b], [c, d]] = doors,
    alpha = Math.atan2(d - b, c - a)
  for (const [i, look] of (['Elder', 'Jacket'] as const).entries()) {
    const f = 0.557 + i * 0.225
    people.push(
      person(
        look,
        [
          a + (c - a) * f - 0.68 * Math.sin(alpha),
          b + (d - b) * f + 0.68 * Math.cos(alpha),
        ],
        Math.PI + alpha,
        'Sit',
        i * 0.21,
      ),
    )
  }
  type Walker = {
    actor: Person
    path: Point[]
    index: number
    step: number
    wait: number
    speed: number
    pace: number
    breakIn: number
  }
  const walkers: Walker[] = []
  function patrol(look: Look, points: Point[], pace: number) {
    const path = streetLine(points)
    for (let i = 1; i < path.length; i++) {
      const [x, n] = path[i - 1],
        [u, v] = path[i],
        steps = Math.ceil(Math.hypot(u - x, v - n) / 0.22)
      for (let j = 0; j <= steps; j++)
        if (!clear(x + ((u - x) * j) / steps, n + ((v - n) * j) / steps))
          return false
    }
    const actor = person(
      look,
      path[0],
      Math.atan2(path[1][0] - path[0][0], path[0][1] - path[1][1]),
      'Walk',
      rand(),
    )
    walkers.push({
      actor,
      path,
      index: 1,
      step: 1,
      wait: 0,
      speed: pace,
      pace,
      breakIn: 4 + rand() * 12,
    })
    people.push(actor)
    return true
  }
  // Follow opposite verges through the square, leaving space for vehicles.
  patrol(
    'Kurta',
    [
      [17.6, 1.26],
      [9.4, 5.72],
      [3.4, 9.2],
      [-3.2, 12.78],
    ],
    1.17,
  )
  patrol(
    'Sari',
    [
      [7.5, 12],
      [8, 17.8],
      [9.52, 22.6],
    ],
    0.96,
  )
  patrol(
    'Jacket',
    [
      [14.7, -2.55],
      [21.2, -5.97],
      [29.8, -11.5],
    ],
    1.32,
  )
  patrol(
    'Daura',
    [
      [6.8, 21.75],
      [8.9, 25.32],
      [12.47, 31.4],
    ],
    1.04,
  )
  patrol(
    'Elder',
    [
      [-3.6, 8.4],
      [-10.4, 12.13],
      [-16.35, 15.46],
    ],
    0.89,
  )
  // Additional residents along long mapped sections outside the central square.
  const looks: Look[] = ['Kurta', 'Sari', 'Jacket', 'Haku', 'Elder', 'Daura']
  for (const [points, w] of data.roads) {
    if (w < 3.7) continue
    for (let i = 1; i < points.length; i++) {
      const [x, n] = points[i - 1],
        [u, v] = points[i],
        len = Math.hypot(u - x, v - n)
      if (len < 16) continue
      const side = (rand() < 0.5 ? -1 : 1) * (w / 2 - 0.25)
      const at = (f: number): Point => [
        x + ((u - x) * f + (v - n) * side) / len,
        n + ((v - n) * f - (u - x) * side) / len,
      ]
      const mid = len / 2,
        span = Math.min(21, mid - 2),
        [e, h] = at(mid)
      if (
        Math.hypot(e, h) < 38 + span ||
        walkers.some(
          (t) => Math.hypot(t.actor.x - e, t.actor.n - h) < span + 23,
        )
      )
        continue
      patrol(
        looks[Math.floor(rand() * looks.length)],
        [at(mid - span), at(mid + span)],
        0.91 + rand() * 0.37,
      )
    }
  }
  function update(t: number, dt: number) {
    for (const [i, pair] of pairs.entries()) {
      const beat = (t + i * 3) % 11
      pair[0].motion = beat < 4.85 ? 'Talk' : 'Idle'
      pair[1].motion = beat > 5.32 && beat < 10.22 ? 'Talk' : 'Idle'
    }
    for (const w of walkers) {
      const p = w.actor,
        [x, n] = w.path[w.index],
        dx = x - p.x,
        dn = n - p.n,
        dist = Math.hypot(dx, dn)
      w.wait = Math.max(0, w.wait - dt)
      const yaw = Math.atan2(dx, -dn) - p.yaw
      if (w.wait < 0.68)
        p.yaw += Math.atan2(Math.sin(yaw), Math.cos(yaw)) * Math.min(1, dt * 7)
      if (w.wait > 0) {
        p.motion = 'Idle'
        continue
      }
      w.speed = Math.min(w.pace, w.speed + dt * 2.8)
      const step = Math.min(dist, w.speed * dt)
      const u = p.x + (dx * step) / (dist || 1),
        v = p.n + (dn * step) / (dist || 1)
      if (
        people.some(
          (q) => q !== p && (q.x - u) ** 2 + (q.n - v) ** 2 < separation ** 2,
        )
      ) {
        w.speed = 0
        p.motion = 'Idle'
        continue
      }
      p.x = u
      p.n = v
      p.distance += step
      p.motion = 'Walk'
      if (step >= dist) {
        if (w.index === 0 || w.index === w.path.length - 1) {
          w.step *= -1
          w.wait = 2.2 + rand() * 4
          w.speed = 0
        }
        w.index += w.step
      }
      if ((w.breakIn -= dt) <= 0) {
        w.wait = 1.6 + rand() * 2
        w.breakIn = 9 + rand() * 14
        w.speed = 0
      }
    }
  }
  return { people, walkers, update, clear }
}
