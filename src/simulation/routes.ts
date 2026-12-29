import * as T from 'three'
import {
  streetLine,
  places,
  placeIndex,
  type Point,
  type Village,
} from '../world/data'
import { nearWall } from '../engine/clearance'

import { onMonument } from '../world/layout'
import { clearance } from './paths'

// Both lanes fit inside this envelope: 0.92 m offset + 2.05 m body
// radius + 0.25 m between samples, with clearance for the pond railing.
export function vehicleRoutes(data: Village, review = false) {
  // The review tests a single centred motorcycle. Ambient traffic needs
  // enough room for cars in both directions, including their lateral offset.
  const radius = review ? 1.35 : 3.2
  const clear = clearance(data, radius)
  const margin = 3.6
  const [east, north] = places[placeIndex('temple')].at
  const water = data.areas
    .filter(([, kind]) => kind === 'water')
    .map(([ring]) => {
      const xs = ring.map((p) => p[0]),
        ns = ring.map((p) => p[1])
      return {
        ring,
        left: Math.min(...xs) - margin,
        right: Math.max(...xs) + margin,
        bottom: Math.min(...ns) - margin,
        top: Math.max(...ns) + margin,
      }
    })
  return data.roads
    .flatMap(([p, w], index) => {
      const street = data.streets?.[index]
      if (!street?.[2] || w < (review ? 3 : 4)) return []
      // Split before animating so the return trip also stays on safe pavement.
      const runs: Point[][] = []
      let run: Point[] = []
      const line = streetLine(p)
      for (let i = 1; i < line.length; i++) {
        const [a, b] = line[i - 1],
          [u, v] = line[i]
        let previousSafe = 0
        const steps = Math.ceil(Math.hypot(u - a, v - b) / 0.5)
        for (let k = i === 1 ? 0 : 1; k <= steps; k++) {
          const t = k / (steps || 1),
            x = a + (u - a) * t,
            n = b + (v - b) * t
          if (
            !clear(x, n, radius) ||
            onMonument(x, n, radius) ||
            Math.hypot(x - east, n - north) < 7.4 + margin ||
            water.some(
              ({ ring, left, right, bottom, top }) =>
                x >= left &&
                x <= right &&
                n >= bottom &&
                n <= top &&
                nearWall(x, n, ring, margin),
            )
          ) {
            if (run.length) runs.push(run)
            run = []
            previousSafe = 0
          } else {
            // Retain bends and cut points only, never bridge an excluded gap.
            if (previousSafe >= 2) run.pop()
            previousSafe++
            run.push([x, n])
          }
        }
      }
      runs.push(run)
      return runs.map((points) => ({ points, way: street[0] }))
    })
    .map(({ points, way }) => {
      const path = points.map(([x, n]) => new T.Vector3(x, 0, -n))
      const lengths = [0]
      for (let i = 1; i < path.length; i++)
        lengths.push(lengths[i - 1] + path[i].distanceTo(path[i - 1]))
      return { way, path, lengths, len: lengths.at(-1)! }
    })
    .filter((v) => v.len > (review ? 5 : 30))
}
