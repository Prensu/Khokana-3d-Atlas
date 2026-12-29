import * as T from 'three'
import { Builder, local, mahogany, wood } from '../engine/mesh'
import { museumSite } from '../world/layout'

// The right-hand facade in the Dialogue Earth photograph, facing the lane.
export function museum(b: Builder) {
  const { x, n, angle: a, w, d } = museumSite
  const at = local(x, b.ground(x, n), -n, a)
  const box = (
    u: number,
    y: number,
    z: number,
    width: number,
    h: number,
    depth: number,
    color = wood,
  ) => b.prop(at(u, y, z), width, h, depth, color, a)
  const panel = (
    u: number,
    y: number,
    z: number,
    width: number,
    h: number,
    material: 'door' | 'screen',
  ) => {
    b.quad(
      material,
      0xffffff,
      at(u - width / 2, y - h / 2, z),
      at(u + width / 2, y - h / 2, z),
      at(u + width / 2, y + h / 2, z),
      at(u - width / 2, y + h / 2, z),
    )
  }
  const trim = 0x895232
  for (let j = 0; j < 4; j++) {
    const side = local(x, b.ground(x, n), -n, a + (j * Math.PI) / 2)
    const W = j % 2 ? d : w,
      D = j % 2 ? w : d
    b.quad(
      'brick',
      0xeac9ad,
      side(-W, -0.38, D),
      side(W, -0.38, D),
      side(W, 9, D),
      side(-W, 9, D),
      W / 2,
      2.5,
    )
    for (const y of [0.22, 3, 6, 8.9])
      b.prop(
        side(0, y, D),
        2 * W + 0.15,
        0.15,
        0.22,
        y < 1 ? 0xab9984 : wood,
        a + (j * Math.PI) / 2,
      )
  }
  for (const s of [-1, 1]) {
    b.quad(
      'tile',
      0xbb7051,
      at(-w - 0.65, 9, s * (d + 0.85)),
      at(w + 0.65, 9, s * (d + 0.85)),
      at(w + 0.65, 11, 0),
      at(-w - 0.65, 11, 0),
      6,
      2.5,
    )
    b.quad(
      'brick',
      0xce997d,
      at(s * w, 9, -d),
      at(s * w, 9, d),
      at(s * w, 11, 0),
      at(s * w, 11, 0),
      3,
      1,
    )
    box(0, 8.97, s * (d + 0.8), 2 * w + 1.4, 0.22, 0.2)
  }
  box(0, 11, 0, 2 * w + 1.5, 0.28, 0.32, 0x894529)
  for (let i = -7; i <= 7; i++)
    b.beam(at(i, 8.87, d + 0.63), at(i, 8.23, d), 0.13, wood)
  for (const u of [-5, 0, 5]) {
    box(u, 1.41, d + 0.04, 2.32, 2.7, 0.17, mahogany)
    panel(u, 1.38, d + 0.14, 2.08, 2.47, 'door')
    box(u, 2.74, d + 0.12, 2.6, 0.21, 0.32)
  }
  function windowAt(u: number, y: number, width: number) {
    box(u, y, d + 0.1, width + 0.28, 1.93, 0.25, mahogany)
    panel(u, y, d + 0.24, width, 1.63, 'screen')
    for (const s of [-1, 1]) {
      box(u, y + s * 0.95, d + 0.22, width + 0.58, 0.14, 0.46)
      box(u + (s * width) / 2, y, d + 0.26, 0.11, 1.8, 0.11, trim)
    }
    box(u, y + 0.43, d + 0.27, width, 0.11, 0.12)
  }
  for (const y of [4.45, 7.48]) for (const u of [-5, 5]) windowAt(u, y, 1.64)
  windowAt(0, 4.45, 1.65)
  for (const u of [-1.75, 0, 1.75]) windowAt(u, 7.48, 1.54)
  for (const y of [6.38, 8.57]) {
    box(0, y, d + 0.28, 5.9, 0.19, 0.55, mahogany)
    for (let j = -10; j <= 10; j++)
      b.orb(at(j * 0.26, y, d + 0.56), 0.077, 0.077, 0.045, trim)
  }
  lion(b, at, d + 0.3)
  // The lamp hangs on its own bracket below the lion.
  box(0, 5.36, d + 0.72, 0.07, 0.07, 0.62, mahogany)
  b.drum(at(0, 5.24, d + 0.96), 0.02, 0.2, mahogany)
  b.drum(at(0, 5.15, d + 0.96), 0.13, 0.07, mahogany)
  const bulb = new T.Mesh(
    new T.SphereGeometry(0.145, 14, 10),
    new T.MeshStandardMaterial({ color: 0xffedcc, emissive: 0xffbc55 }),
  )
  bulb.position.set(...at(0, 5.02, d + 0.96))
  const glow = new T.PointLight(0xffac47, 0, 4)
  glow.position.set(...at(0, 5.02, d + 1.2))
  b.scene.add(bulb, glow)
  const sign = document.createElement('canvas')
  sign.width = 768
  sign.height = 156
  const c = sign.getContext('2d')!
  c.fillStyle = '#2d6275'
  c.fillRect(0, 0, 768, 156)
  c.strokeStyle = c.fillStyle = '#f8e5bc'
  c.lineWidth = 5
  c.strokeRect(8, 8, 752, 140)
  c.font = 'bold 76px Georgia, serif'
  c.textAlign = 'center'
  c.fillText('Khokana Museum', 384, 103, 716)
  const map = new T.CanvasTexture(sign)
  map.colorSpace = T.SRGBColorSpace
  const board = new T.Mesh(
    new T.PlaneGeometry(3.75, 0.76),
    new T.MeshLambertMaterial({ map }),
  )
  board.position.set(...at(0, 3.43, d + 0.56))
  board.rotation.y = a
  b.scene.add(board)
  for (const u of [-6.8, 6.8]) {
    box(u, 3.65, d + 1, 0.18, 7.5, 0.18)
    box(u, 7.05, d + 1, 0.18, 0.14, 1.15)
    for (const v of [0.62, 1.38])
      b.drum(at(u, 7.21, d + v), 0.075, 0.21, 0xcfc1a3)
  }
  for (const v of [0.62, 1.38])
    for (let j = -4; j < 4; j++) {
      const wire = (i: number) => at(i * 1.7, 6.96 + 0.02 * i * i, d + v)
      b.beam(wire(j), wire(j + 1), 0.025, mahogany)
    }
  return (day: number) => {
    glow.intensity = 7 * (1 - day)
    bulb.material.emissiveIntensity = 4 * (1 - day)
  }
}

// A carved lion face in the Newar style: flame-like mane, bulging eyes, broad
// nose, and an open mouth with fangs. The carving is an interpretation.
function lion(b: Builder, at: ReturnType<typeof local>, z: number) {
  const y = 5.85,
    gilt = 0xb9803a,
    amber = 0x85502a,
    ivory = 0xf6ead2,
    crimson = 0x9c2018
  const oval = (
    u: number,
    v: number,
    f: number,
    w: number,
    h: number,
    deep: number,
    color: number,
  ) => b.orb(at(u, y + v, z + f), w, h, deep, color)
  // Two rows of pointed locks radiate from the face.
  for (const [count, inner, outer, size, front, color] of [
    [18, 0.3, 0.6, 0.15, 0, amber],
    [14, 0.26, 0.49, 0.14, 0.1, gilt],
  ])
    for (let i = 0; i < count; i++) {
      const t = ((i + 0.5) * Math.PI * 2) / count
      const ray = (r: number, f: number) =>
        at(r * 1.08 * Math.cos(t), y + r * 0.76 * Math.sin(t), z + f)
      const mid = (inner + outer) / 2 + 0.02
      b.beam(ray(inner, front), ray(mid, front + 0.05), size, color)
      b.beam(
        ray(mid - 0.03, front + 0.05),
        ray(outer, front),
        size * 0.5,
        color,
      )
    }
  // Broad skull, cheeks and heavy brow.
  oval(0, 0.02, 0.16, 0.34, 0.31, 0.22, amber)
  oval(0, 0.22, 0.24, 0.17, 0.09, 0.14, gilt)
  // Open mouth, tongue and beard.
  oval(0, -0.19, 0.33, 0.2, 0.12, 0.1, 0x2a100d)
  oval(0, -0.23, 0.41, 0.1, 0.045, 0.07, crimson)
  oval(0, -0.33, 0.3, 0.17, 0.065, 0.13, gilt)
  for (const s of [-1, 1]) {
    // Small round ears, set wide and high.
    oval(0.31 * s, 0.27, 0.12, 0.095, 0.095, 0.06, amber)
    oval(0.31 * s, 0.27, 0.17, 0.05, 0.05, 0.035, crimson)
    b.beam(
      at(0.05 * s, y + 0.1, z + 0.4),
      at(0.25 * s, y + 0.21, z + 0.31),
      0.065,
      gilt,
    )
    oval(0.145 * s, 0.07, 0.36, 0.082, 0.075, 0.05, ivory)
    oval(0.14 * s, 0.065, 0.405, 0.038, 0.042, 0.02, 0x1d1411)
    // Raised muzzle either side of the nose, with whisker bosses.
    oval(0.115 * s, -0.085, 0.4, 0.13, 0.07, 0.1, gilt)
    oval(0.27 * s, -0.09, 0.27, 0.1, 0.12, 0.1, amber)
    b.beam(
      at(0.12 * s, y - 0.12, z + 0.46),
      at(0.12 * s, y - 0.23, z + 0.45),
      0.034,
      ivory,
    )
  }
  for (const u of [-0.045, 0, 0.045])
    b.prop(
      at(u, y - 0.145, z + 0.45),
      0.034,
      0.04,
      0.03,
      ivory,
      museumSite.angle,
    )
  // Wide flat nose.
  oval(0, 0.0, 0.46, 0.1, 0.055, 0.06, crimson)
  oval(0, 0.08, 0.4, 0.05, 0.1, 0.05, gilt)
}
