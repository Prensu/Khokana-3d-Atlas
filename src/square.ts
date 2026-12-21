import type { Village } from './data'
import {
  gallerySite,
  galleryWay,
  pondSite,
  southSite,
  type Site,
} from './layout'
import { Builder, local, wood, mahogany, gold, type XYZ } from './mesh'

const timber = 0x663927,
  edge = 0x955334,
  stone = 0xb59980,
  red = 0xa73624
type Frame = ReturnType<typeof local>

export function squareBuilding(
  b: Builder,
  house: Village['buildings'][number],
) {
  if (house[4] !== galleryWay) return false
  pavilion(b, gallerySite, true)
  return true
}

export function roadsideShelters(b: Builder) {
  pavilion(b, pondSite, false)
  pavilion(b, southSite, false)
}

function pavilion(b: Builder, site: Site, gallery: boolean) {
  const { x, n, w, d, angle } = site
  const center: XYZ = [x, b.ground(x, n), -n]
  const at = local(...center, angle)
  const box = (
    x: number,
    y: number,
    z: number,
    width: number,
    h: number,
    depth: number,
    color: number,
  ) => b.prop(at(x, y, z), width, h, depth, color, angle)
  box(0, 0.12, 0, 2 * w + 0.12, 0.4, 2 * d + 0.12, 0x97432c)
  box(0, 0.34, 0, 2 * w + 0.2, 0.12, 2 * d + 0.2, stone)
  b.quad(
    'stone',
    0x928277,
    at(-w, 0.41, d),
    at(w, 0.41, d),
    at(w, 0.41, -d),
    at(-w, 0.41, -d),
    w * 0.48,
    d * 0.48,
  )
  const eave = gallery ? 5.58 : 3.3
  const overhang = gallery ? 0.81 : 0.68
  box(0, eave - 0.07, 0, 2 * (w + overhang), 0.14, 2 * (d + overhang), mahogany)
  if (gallery) {
    box(0, 2.9, 0, 2 * w + 0.34, 0.27, 2 * d + 0.34, timber)
    // A dark timber partition behind the colonnade.
    box(0, 1.58, -d + 1, 2 * w, 2.4, 0.22, mahogany)
    for (let j = -2; j <= 2; j++)
      box(
        (j * 2 * w) / 5,
        1.55,
        -d + 1.14,
        (2 * w) / 5 - 0.15,
        2.06,
        0.09,
        wood,
      )
    bell(b, at, angle, w - 0.72, d + 0.72)
  } else {
    // The rear room and the two open sides of the raised porch.
    box(0, 1.78, -d + 0.19, 2 * w - 0.04, 2.8, 0.36, 0x842819)
    wall(b, at, -w, w, 0.4, 3.2, -d + 0.38)
    box(0, 1.56, -d + 0.42, 1.12, 1.75, 0.18, mahogany)
    box(0, 1.55, -d + 0.51, 0.86, 1.52, 0.08, 0x2e1816)
    box(0, 0.8, -d + 0.66, 1.24, 0.12, 0.47, stone)
    b.orb(at(0, 1.19, -d + 0.67), 0.23, 0.35, 0.2, red)
    for (let j = 0; j < 2; j++)
      box(
        -w + 1.1,
        0.08 + j * 0.13,
        d + 0.42 - j * 0.26,
        1.6,
        0.16,
        0.52,
        stone,
      )
    for (let i = -2; i <= 2; i++)
      box(w + 0.61 + i * 0.09, 0.49, 0, 0.075, 0.07, 2.08, 0x584337)
    for (const z of [-0.86, 0.86])
      box(w + 0.61, 0.25, z, 0.32, 0.48, 0.11, mahogany)
  }
  for (let j = 0; j < 4; j++) {
    const a = angle + (j * Math.PI) / 2,
      side = local(...center, a)
    const half = j % 2 ? d : w,
      depth = j % 2 ? w : d
    const bar = (
      x: number,
      y: number,
      z: number,
      l: number,
      h: number,
      r: number,
      c: number,
    ) => b.prop(side(x, y, z), l, h, r, c, a)
    wall(b, side, -half - 0.064, half + 0.064, 0.01, 0.28, depth + 0.064)
    const span = half + overhang,
      lip = depth + overhang
    const ridge = Math.max(0, half - depth)
    const top = eave + (Math.min(w, d) + overhang) * 0.43
    const peak = side(ridge, top, Math.max(0, depth - half))
    const start = side(-ridge, top, Math.max(0, depth - half))
    b.quad(
      'tile',
      gallery ? 0xb29890 : 0xbb9f90,
      side(-span, eave, lip),
      side(span, eave, lip),
      peak,
      start,
      span / 1.18,
      (top - eave) * 1.28,
      (span - ridge) / 2.36,
    )
    b.beam(side(span, eave, lip), peak, 0.16, 0x81412b)
    if (ridge && j < 2) {
      b.beam(start, peak, 0.24, 0x773926)
      for (let i = -ridge; i < ridge; i += 0.31)
        bar(i, top + 0.1, 0, 0.27, 0.1, 0.29, 0x96523b)
    }
    // Small louvred gable visible from the lane beside the pond.
    if (!gallery && j === 1) {
      const v = lip - 0.35
      const h = eave + 0.82
      b.quad(
        'brick',
        0xc38172,
        side(-1.36, eave, v),
        side(1.36, eave, v),
        side(0, h, v),
        side(0, h, v),
      )
      bar(0, eave + 0.24, v + 0.03, 1.26, 0.4, 0.08, mahogany)
      for (let l = -4; l <= 4; l++)
        bar(l * 0.14, eave + 0.24, v + 0.1, 0.052, 0.39, 0.07, edge)
      for (const sign of [-1, 1]) {
        b.quad(
          'tile',
          0xb99b87,
          side(sign * 1.46, eave, v + 0.19),
          side(sign * 1.46, eave, v - 1.74),
          side(0, h, v - 1.74),
          side(0, h, v + 0.19),
          0.85,
          0.83,
        )
        b.beam(
          side(sign * 1.46, eave, v + 0.22),
          side(0, h, v + 0.22),
          0.13,
          timber,
        )
      }
    }
    bar(0, eave - 0.08, lip, 2 * span, 0.16, 0.14, timber)
    const count = Math.ceil((2 * span) / 0.28)
    for (let k = 0; k < count; k++) {
      const x = span * ((2 * (k + 0.5)) / count - 1)
      bar(x, eave - 0.19, lip - 0.4, 0.095, 0.14, 0.87, wood)
      if (gallery) {
        bar(x, eave - 0.34, lip - 0.02, 0.12, 0.28, 0.075, 0x95121a)
        bar(x, eave - 0.48, lip - 0.02, 0.1, 0.048, 0.08, gold)
      }
    }
    if (gallery) {
      bar(0, eave - 0.27, lip - 0.055, 2 * span, 0.36, 0.07, 0xb32020)
      bar(0, eave - 0.41, lip - 0.01, 2 * span, 0.028, 0.05, gold)
      galleryScreen(b, side, a, half, depth)
    } else if (j === 3 || j === 2) {
      wall(b, side, -half, half, 0.38, 3.19, depth)
      if (j === 3) {
        bar(0, 2.48, depth, 2 * half, 0.09, 0.12, 0xe2c39c)
        bar(0, 1.89, depth + 0.07, 1.42, 1.3, 0.14, mahogany)
        for (let i = -4; i <= 4; i++)
          bar(i * 0.145, 1.9, depth + 0.16, 0.05, 1.19, 0.06, timber)
      }
      continue
    }
    const left = -half + 0.14,
      right = half - 0.14
    const bays = gallery ? (j % 2 ? 3 : 5) : j === 0 ? 3 : 2
    const step = (right - left) / bays
    for (let k = 0; k <= bays; k++) {
      const x = left + k * step,
        z = depth - 0.14
      const brickPier = !gallery && (k === 0 || k === bays)
      const height = gallery ? 2.76 : 3.15
      if (brickPier) {
        bar(x, 1.76, z, 0.36, 2.73, 0.36, red)
        wall(b, side, x - 0.18, x + 0.18, 0.4, 3.12, z + 0.185)
      } else {
        bar(x, (0.4 + height) / 2, z, 0.18, height - 0.4, 0.18, wood)
        for (const y of [
          0.54,
          0.66,
          height - 0.52,
          height - 0.43,
          height - 0.21,
        ])
          bar(x, y, z, 0.245, 0.065, 0.245, timber)
        bar(x, height - 0.11, z, 0.51, 0.17, 0.29, wood)
      }
      b.beam(
        side(x, eave - 1.19, z),
        side(x, eave - 0.19, lip - 0.11),
        0.12,
        wood,
      )
      if (
        k === bays ||
        (!gallery && j === 0 && k === 0) ||
        (gallery && j === 1 && k === 1)
      )
        continue
      for (const y of [0.49, 1.37])
        bar(x + step / 2, y, z, step, 0.1, 0.13, timber)
      const slats = Math.round(step / 0.16)
      for (let m = 1; m < slats; m++)
        bar(x + (m * step) / slats, 0.93, z, 0.054, 0.85, 0.066, wood)
    }
  }
}

function wall(
  b: Builder,
  at: Frame,
  l: number,
  r: number,
  base: number,
  top: number,
  z: number,
) {
  b.quad(
    'brick',
    0xf6b5ac,
    at(l, base, z),
    at(r, base, z),
    at(r, top, z),
    at(l, top, z),
    (r - l) / 3,
    (top - base) / 3,
  )
}

function galleryScreen(b: Builder, at: Frame, a: number, w: number, d: number) {
  const z = d + 0.09
  const bar = (
    x: number,
    y: number,
    l: number,
    h: number,
    r: number,
    c: number,
  ) => b.prop(at(x, y, z + 0.045), l, h, r, c, a)
  b.quad(
    'screen',
    0xbe9884,
    at(-w, 3, z),
    at(w, 3, z),
    at(w, 5.5, z),
    at(-w, 5.5, z),
    w * 1.1,
    1.44,
  )
  for (const y of [3.02, 3.22, 5.14, 5.36]) {
    bar(0, y, 2 * w + 0.28, 0.16, 0.22, wood)
    bar(0, y - 0.085, 2 * w + 0.32, 0.038, 0.26, edge)
  }
  const bays = w > 3.5 ? 5 : 3,
    step = (2 * w) / bays
  for (let i = 0; i <= bays; i++) {
    const x = -w + step * i
    bar(x, 4.14, 0.18, 2.18, 0.19, timber)
    for (const dx of [-0.15, 0.15]) bar(x + dx, 4.14, 0.045, 2.02, 0.13, wood)
    if (i === bays) break
    const mid = x + step / 2
    if (i === (bays - 1) / 2) {
      for (const s of [-1, 1]) {
        bar(mid + s * 0.32, 4.18, 0.6, 1.76, 0.14, mahogany)
        bar(mid + s * 0.32, 4.19, 0.47, 1.46, 0.16, wood)
        for (const y of [3.63, 4.73])
          bar(mid + s * 0.32, y, 0.56, 0.07, 0.2, timber)
      }
    } else {
      for (let k = 1; k < 12; k++)
        bar(x + (step * k) / 12, 4.18, 0.038, 1.85, 0.065, wood)
      for (let k = 1; k < 10; k++)
        bar(mid, 3.26 + k * 0.18, step, 0.038, 0.074, wood)
    }
  }
}

function bell(b: Builder, at: Frame, a: number, x: number, z: number) {
  b.prop(at(x, 0.14, z), 0.88, 0.28, 0.6, stone, a)
  for (const s of [-1, 1])
    b.prop(at(x + s * 0.36, 0.94, z), 0.09, 1.36, 0.1, wood, a)
  b.prop(at(x, 1.64, z), 0.97, 0.09, 0.14, timber, a)
  for (const [y, r, h] of [
    [1.5, 0.05, 0.24],
    [1.29, 0.2, 0.24],
    [1.1, 0.24, 0.21],
    [0.96, 0.29, 0.08],
    [0.86, 0.05, 0.13],
  ])
    b.drum(at(x, y, z), r, h, 0x9e7340)
}
