import * as T from 'three'
import { random } from '../world/data'

export function rain(scene: T.Scene) {
  const geom = new T.BufferGeometry(),
    p = new Float32Array(3000 * 6),
    r = random(15)
  for (let i = 0; i < p.length; i += 6) {
    p[i] = r() * 90 - 45
    p[i + 1] = r() * 60 - 30
    p[i + 2] = r() * 90 - 45
    p[i + 3] = p[i] + 0.12
    p[i + 4] = p[i + 1] - 0.72
    p[i + 5] = p[i + 2]
  }
  geom.setAttribute('position', new T.BufferAttribute(p, 3))
  const drops = new T.LineSegments(
    geom,
    new T.LineBasicMaterial({
      color: 0xd8effa,
      transparent: true,
      opacity: 0.49,
      depthWrite: false,
    }),
  )
  scene.add(drops)
  return (camera: T.Camera, enabled: boolean, dt: number) => {
    drops.visible = enabled
    if (!enabled) return
    drops.position.copy(camera.position)
    for (let i = 1; i < p.length; i += 6) {
      p[i] -= dt * 22
      if (p[i] < -30) p[i] += 60
      p[i + 3] = p[i] - 0.72
    }
    geom.attributes.position.needsUpdate = true
  }
}
