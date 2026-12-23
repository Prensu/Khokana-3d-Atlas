import * as T from 'three'
import { Builder, local, wood, mahogany, gold, type XYZ } from './mesh'
import { random } from './data'
import { shikali } from './layout'

// Two low, broad tiled roofs and three gilded pinnacles in the Commons photo.
export function buildShikali(b: Builder) {
  b.beginBuilding()
  const { x, n } = shikali,
    y = b.ground(x, n),
    at = local(x, y, -n, 0)
  const r = random(782)
  const box = (
    u: number,
    h: number,
    v: number,
    w: number,
    t: number,
    d: number,
    color = wood,
  ) => b.prop(at(u, h, v), w, t, d, color)
  const red = 0x983829,
    cream = 0xf3e4c7
  for (let i = 0; i < 3; i++)
    box(0, 0.1 + i * 0.2, 0, 11 - i * 0.7, 0.2, 8 - i * 0.7, 0xb19980)
  box(0, 2.19, 0, 8.2, 3.22, 5.2, red)
  box(0, 2.02, 2.61, 4.4, 2.94, 0.13, mahogany)
  for (let i = -10; i <= 10; i++) box(i * 0.2, 2, 2.72, 0.048, 2.83, 0.07, wood)
  for (const s of [-1, 1]) {
    box(3.08 * s, 2.11, 2.65, 1.46, 3, 0.16, cream)
    for (const v of [-3.24, 3.24]) {
      box(s * 4.84, 2.1, v, 0.26, 3.25, 0.26, mahogany)
      box(s * 4.84, 3.35, v, 0.54, 0.32, 0.54, red)
    }
  }
  box(0, 6.04, 0, 5.86, 1.52, 3.35, wood)
  for (let i = -6; i <= 6; i++) box(0.44 * i, 6.21, 1.7, 0.17, 1, 0.1, cream)
  for (const [h, w, d, rise, ridge] of [
    [3.68, 6, 4.35, 1.96, 2.22],
    [6.67, 4, 2.95, 1.49, 1.87],
  ]) {
    box(0, h - 0.1, 0, 2 * w, 0.22, 2 * d, red)
    for (let j = 0; j < 4; j++) {
      const side = local(x, y + h, -n, (j * Math.PI) / 2),
        W = j % 2 ? d : w,
        D = j % 2 ? w : d
      function edge(t: number, f: number): XYZ {
        const k = t * (1 - f)
        return side(
          k * W + (j % 2 ? 0 : ridge * t * f),
          rise * (0.7 * f + 0.3 * f * f) + 0.29 * k ** 6,
          D * (1 - f) + (j % 2 ? ridge * f : 0),
        )
      }
      for (let i = -12; i < 12; i++) {
        const u = i / 12,
          v = (i + 1) / 12
        for (let l = 0; l < 4; l++)
          b.quad(
            'tile',
            r() > 0.5 ? 0x8b7660 : 0x958069,
            edge(u, l / 4),
            edge(v, l / 4),
            edge(v, (l + 1) / 4),
            edge(u, (l + 1) / 4),
            0.3,
            0.45,
          )
        b.beam(edge(u, 0), edge(v, 0), 0.13, mahogany)
        b.prop(side(u * W, -0.2, D), 0.055, 0.31, 0.06, i % 3 ? cream : red)
      }
      b.beam(edge(1, 0), edge(1, 1), 0.135, 0xad8f64)
    }
  }
  for (const h of [0.73, 2.71, 3.41]) box(0, h, 2.77, 4.68, 0.095, 0.12, wood)
  for (const s of [-1, 1]) {
    box(s * 2.28, 2.05, 2.77, 0.2, 2.96, 0.27, wood)
    box(s * 2.28, 3.31, 2.77, 0.41, 0.26, 0.41, red)
    box(s * 4.84, 0.79, 3.24, 0.42, 0.45, 0.42, 0xae9b83)
    b.beam(at(s * 4.84, 2.87, 3.24), at(s * 4.14, 3.56, 3.24), 0.14, wood)
  }
  for (const h of [8.14, 8.66]) box(0, h, 0, 3.95, 0.095, 1.28, 0x766956)
  box(0, 8.38, 0, 3.68, 0.62, 1.14, cream)
  for (const i of [-1, 0, 1]) {
    b.drum(at(i * 1.22, 8.8, 0), 0.4, 0.2, gold)
    b.drum(at(i * 1.22, 9.04, 0), 0.345, 0.24, 0xd49a32)
    b.drum(at(i * 1.22, 9.17, 0), 0.36, 0.065, gold)
    b.drum(at(i * 1.22, 9.51, 0), 0.33, 0.69, gold, true)
    b.orb(at(i * 1.22, 9.89, 0), 0.063, 0.09, 0.063, gold)
  }
  b.beam(at(0, 9.7, 0.18), at(0, 6.68, 3), 0.095, gold)
  b.beam(at(0, 6.68, 3), at(0, 3.55, 4.45), 0.095, gold)
  b.beginBuilding()
  // Keep the centre of the meadow open.
  box(-30, 0.18, -12, 9, 0.4, 5, 0xa8876b)
  for (const u of [-34, -30, -26])
    for (const v of [-14, -10]) box(u, 1.85, v, 0.19, 3, 0.19)
  for (const s of [-1, 1])
    b.quad(
      'tile',
      0xb25f43,
      at(-35, 3.3, -12 + s * 3),
      at(-25, 3.3, -12 + s * 3),
      at(-25, 4.8, -12),
      at(-35, 4.8, -12),
      4,
      2,
    )
  b.endBuilding()
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4,
      dist = 48 + 55 * r(),
      u = x + Math.cos(a) * dist,
      v = n + Math.sin(a) * dist,
      h = b.ground(u, v)
    b.drum([u, h + 2.3, -v], 0.23, 5, wood)
    for (let j = 0; j < 13; j++)
      b.orb(
        [u + r() * 4 - 2, h + 4 + r() * 3, -v + r() * 4 - 2],
        1.8,
        1.72,
        1.9,
        j % 2 ? 0x657e39 : 0x496332,
      )
  }
  b.flush()
  meadow(b, x, n, y)
}

// A single feathered texture on the level crown keeps the open grass
// legible at walking height without adding thousands of individual meshes.
function meadow(b: Builder, x: number, n: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const c = canvas.getContext('2d')!,
    r = random(1611)
  c.fillStyle = '#92aa57'
  c.fillRect(0, 0, 1024, 1024)
  for (let i = 0; i < 700; i++) {
    const u = r() * 1024,
      v = r() * 1024
    const wash = c.createRadialGradient(u, v, 0, u, v, 10 + 60 * r())
    wash.addColorStop(0, i % 2 ? '#dcca6944' : '#42682f33')
    wash.addColorStop(1, '#91ac5800')
    c.fillStyle = wash
    c.fillRect(u - 72, v - 72, 144, 144)
  }
  for (let i = 0; i < 135000; i++) {
    c.fillStyle = i % 2 ? '#53713558' : '#e6d57c60'
    c.fillRect(r() * 1024, r() * 1024, 1 + r() * 2, 0.9)
  }
  const fade = c.createRadialGradient(512, 512, 394, 512, 512, 512)
  fade.addColorStop(0, 'black')
  fade.addColorStop(1, 'transparent')
  c.globalCompositeOperation = 'destination-in'
  c.fillStyle = fade
  c.fillRect(0, 0, 1024, 1024)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const grass = new T.Mesh(
    new T.PlaneGeometry(82, 82),
    new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false }),
  )
  grass.rotation.x = -Math.PI / 2
  grass.position.set(x, h + 0.025, -n)
  grass.receiveShadow = true
  b.scene.add(grass)
}
