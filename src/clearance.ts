import * as T from 'three'
import { inside, type Point } from './data'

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

// Slot zero is scenery. Each other slot represents one structure, including
// all its instanced props. Bounds come from the generated roof and facade.
export class Clearance {
  readonly boxes = [new T.Box3()]
  private opacity = new Uint8Array(2048).fill(255)
  readonly texture = new T.DataTexture(
    this.opacity,
    this.opacity.length,
    1,
    T.RedFormat,
  )
  private ray = new T.Ray()
  private hit = new T.Vector3()
  constructor() {
    this.texture.needsUpdate = true
  }
  add() {
    if (this.boxes.length >= this.opacity.length)
      throw Error('Building texture full')
    return this.boxes.push(new T.Box3()) - 1
  }
  material(source: T.Material) {
    const mat = source.clone()
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.buildingOpacity = { value: this.texture }
      shader.vertexShader =
        'attribute float buildingId; uniform sampler2D buildingOpacity; varying float visibility;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
    visibility=texelFetch(buildingOpacity,ivec2(int(buildingId),0),0).r;`,
        )
      // Screen-door transparency preserves depth testing between merged walls.
      shader.fragmentShader =
        'varying float visibility;\n' +
        shader.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          `#include <clipping_planes_fragment>
    if(visibility<1.0 && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(0.06711,0.00584))))>visibility) discard;`,
        )
    }
    return mat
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
  fade(eye: T.Vector3, target: T.Vector3, dt: number, active: boolean) {
    this.ray.origin.copy(eye)
    this.ray.direction.subVectors(target, eye).normalize()
    const distance = eye.distanceTo(target)
    let changed = false
    for (let i = 1; i < this.boxes.length; i++) {
      const box = this.boxes[i]
      const blocked =
        active &&
        !box.containsPoint(target) &&
        this.ray.intersectBox(box, this.hit) &&
        this.hit.distanceTo(eye) < distance - 0.1
      const old = this.opacity[i],
        goal = blocked ? 51 : 255
      if (old === goal) continue
      const step = Math.ceil(900 * dt)
      this.opacity[i] = old + T.MathUtils.clamp(goal - old, -step, step)
      changed = true
    }
    if (changed) this.texture.needsUpdate = true
  }
}
