import * as T from 'three'
import { random } from '../world/data'
import type { Builder } from '../engine/mesh'

// Seeded surface grain stays fixed when restarting the ride.
export function grass() {
  const image = document.createElement('canvas')
  image.width = image.height = 512
  const c = image.getContext('2d')!,
    rnd = random(7392)
  c.fillStyle = '#d7d3a6'
  c.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 45000; i++) {
    c.fillStyle = i % 3 ? '#51552335' : '#ffffca88'
    c.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 3, 1 + rnd() * 8)
  }
  const map = new T.CanvasTexture(image)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(78, 145)
  map.anisotropy = 4
  return map
}

export function horizon(scene: T.Scene) {
  const group = new T.Group()
  for (let j = 0; j < 3; j++) {
    const vertices: number[] = []
    const rnd = random(543 + j)
    for (let i = 0; i <= 180; i++) {
      const t = (2 * Math.PI * i) / 180
      const height =
        61 -
        15 * j +
        11 * Math.sin(5 * t + j) +
        7 * Math.sin(13 * t + 4 * j) +
        rnd() * 4
      const x = (445 - j * 45) * Math.cos(t),
        z = (445 - j * 45) * Math.sin(t)
      vertices.push(x, -105, z, x, height, z)
    }
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    const index = []
    for (let i = 0; i < 360; i += 2)
      index.push(i, i + 1, i + 2, i + 2, i + 1, i + 3)
    geom.setIndex(index)
    group.add(
      new T.Mesh(
        geom,
        new T.MeshBasicMaterial({
          color: [0xadbfcb, 0x9fadb0, 0x8b9f97][j],
          fog: false,
          side: T.DoubleSide,
        }),
      ),
    )
  }
  scene.add(group)
  return group
}

export function pole(b: Builder, x: number, n: number) {
  const y = b.ground(x, n)
  b.drum([x, y + 3.4, -n], 0.092, 6.8, 0x685746)
  b.prop([x, y + 6.4, -n], 1.15, 0.1, 0.11, 0x3b3430)
  for (const s of [-0.4, 0, 0.4])
    b.drum([x + s, y + 6.52, -n], 0.053, 0.17, 0xd6c5ad)
}
