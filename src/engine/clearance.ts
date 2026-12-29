import * as T from 'three'
import { inside, type Point } from '../world/data'

export function nearWall(x: number, n: number, p: Point[], margin = 0.4) {
  if (inside(x, n, p)) return true
  return p.some(([a, b], i) => {
    const [u, v] = p[(i + 1) % p.length],
      dx = u - a,
      dn = v - b
    const t = T.MathUtils.clamp(
      ((x - a) * dx + (n - b) * dn) / (dx * dx + dn * dn || 1),
      0,
      1,
    )
    return (x - a - t * dx) ** 2 + (n - b - t * dn) ** 2 < margin ** 2
  })
}

// Keep roof bounds separate from rendering so orbiting never changes building materials.
export class Clearance {
  readonly boxes: T.Box3[] = []
  add() {
    const box = new T.Box3()
    this.boxes.push(box)
    return box
  }
  floor(x: number, z: number, base: number) {
    let h = base
    for (const box of this.boxes) {
      const dx = Math.max(0, box.min.x - x, x - box.max.x),
        dz = Math.max(0, box.min.z - z, z - box.max.z)
      if (dx > 12 || dz > 12) continue
      const w = 1 - T.MathUtils.smoothstep(Math.hypot(dx, dz), 2, 12)
      h = Math.max(h, base + (box.max.y + 3 - base) * w)
    }
    return h
  }
}
