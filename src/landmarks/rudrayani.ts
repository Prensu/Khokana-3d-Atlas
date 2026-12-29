import { Builder, local, wood, mahogany, type XYZ } from '../engine/mesh'
import { places, placeIndex } from '../world/data'

// The long front faces the open square. Coordinates here are metres in
// the temple frame, with positive z outwards through the central doorway.
const [east, north] = places[placeIndex('temple')].at
const angle = Math.PI - 0.49
export const templePoint = local(east, 0, -north, angle)
type Frame = typeof templePoint
const lime = 0xffefdb,
  gilt = 0xefbd58,
  brass = 0xbd8544,
  iron = 0x302528,
  timber = 0x602f24,
  vermilion = 0xad392e,
  charcoal = 0x221817
const signs = [-1, 1]

// Half extents at the eaves and at the junction with the storey above.
// The upper roof finishes on a short rectangular ridge, not a point.
const tiers = [
  { eave: 5.45, top: 7.24, w: 6.84, d: 5.91, rw: 3.54, rd: 2.9 },
  { eave: 10.25, top: 12.08, w: 5.76, d: 4.84, rw: 2.49, rd: 1.97 },
  { eave: 14.56, top: 16.02, w: 4.49, d: 3.61, rw: 1.19, rd: 0.45 },
]

function valance(
  b: Builder,
  p: Frame,
  width: number,
  y: number,
  z: number,
  drop: number,
) {
  const count = Math.ceil(width * 11)
  const point = (i: number, low: boolean) =>
    p(
      (width * i) / count,
      y - (low ? drop + 0.025 * Math.cos(i * 0.55) : 0),
      z + (i % 2 ? 0.032 : 0),
    )
  for (let i = -count; i < count; i++) {
    b.quad(
      'plain',
      i % 2 ? 0xb32824 : 0x861924,
      point(i, true),
      point(i + 1, true),
      point(i + 1, false),
      point(i, false),
    )
    b.beam(point(i, true), point(i + 1, true), 0.016, 0xeabf83)
  }
}

function side(b: Builder, j: number) {
  const a = angle + (j * Math.PI) / 2,
    p = local(east, 0, -north, a)
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c = wood,
  ) => b.prop(p(x, y, z), w, h, d, c, a)
  const front = j === 0
  const wide = j % 2 === 0
  const half = wide ? 4.44 : 3.7,
    depth = wide ? 3.7 : 4.44
  // Recess under the projecting carved gallery.
  const panel = (
    u: number,
    v: number,
    z: number,
    lo: number,
    hi: number,
    m: 'screen' | 'brick',
    tint: number,
  ) =>
    b.quad(
      m,
      tint,
      p(u, lo, z),
      p(v, lo, z),
      p(v, hi, z),
      p(u, hi, z),
      (v - u) / 1.75,
      (hi - lo) / 1.6,
    )
  if (front) {
    panel(-half, half, depth - 0.8, 0.62, 3.17, 'brick', 0xc17b5d)
    panel(-half, -1.02, depth - 0.04, 0.62, 3.17, 'screen', 0xcc8665)
    entrance(b, p, a)
  } else panel(-half, half, depth - 0.05, 0.62, 3.17, 'screen', 0xaf7759)
  for (const s of signs)
    for (let i = 0; i <= 3; i++) {
      const x = s * (0.89 + ((half - 0.89) * i) / 3)
      box(x, 1.9, depth, 0.16, 2.58, 0.21, mahogany)
      for (const y of [0.75, 2.86, 3.09])
        box(x, y, depth, 0.25, 0.105, 0.29, timber)
    }
  box(0, 3.15, depth, half * 2 + 0.24, 0.28, 0.32)
  for (const s of signs) {
    const cut = front ? 1.03 : 0
    const mid = (half + cut) / 2
    valance(
      b,
      (x, y, z) => p(s * mid + x, y, z),
      (half - cut) / 2,
      3.26,
      depth + 0.21,
      0.36,
    )
  }
  // Splayed latticework with a triplet of arched openings above the entrance.
  const screen = (t: number, h: number, offset = 0) =>
    p(t * (half + h * 0.95), 3.23 + h * 2.09, depth + h * 0.95 + offset)
  for (let i = -6; i < 6; i++) {
    const u = i / 6,
      v = (i + 1) / 6
    b.quad(
      'screen',
      0xe2a57b,
      screen(u, 0),
      screen(v, 0),
      screen(v, 1),
      screen(u, 1),
      0.65,
      1.4,
    )
    b.beam(screen(u, 0, 0.045), screen(u, 1, 0.045), 0.098, timber)
  }
  box(0, 3.51, depth + 0.16, 2 * half + 0.4, 0.48, 0.21, timber)
  box(0, 3.79, depth + 0.31, 2 * half + 0.68, 0.08, 0.12, 0x955439)
  if (front) {
    for (const i of [-1, 0, 1]) {
      const at = (x: number, y: number) =>
        p(i * 1.52 + x, 3.89 + y, depth + 0.42 + y * 0.46)
      for (let k = -6; k < 6; k++) {
        const q = (n: number, top: boolean) =>
          at(
            n * 0.07,
            top ? 0.64 + Math.sqrt(Math.max(0, 36 - n * n)) * 0.07 : 0,
          )
        b.quad(
          'plain',
          charcoal,
          q(k, false),
          q(k + 1, false),
          q(k + 1, true),
          q(k, true),
        )
        b.beam(q(k, true), q(k + 1, true), 0.063, 0x93472d)
        if (k % 2 === 0) b.beam(q(k, false), q(k, true), 0.024, 0xa46042)
      }
      for (const s of signs)
        b.beam(at(s * 0.44, 0), at(s * 0.44, 0.68), 0.085, timber)
      for (let k = 1; k <= 4; k++)
        b.beam(at(-0.41, k * 0.15), at(0.41, k * 0.15), 0.024, wood)
      box(i * 1.52, 3.98, depth + 0.49, 0.93, 0.18, 0.1, timber)
    }
  }
  for (const [index, tier] of tiers.entries()) {
    const { eave, top } = tier
    const w = wide ? tier.w : tier.d,
      d = wide ? tier.d : tier.w,
      rw = wide ? tier.rw : tier.rd,
      rd = wide ? tier.rd : tier.rw
    if (index) {
      const prev = tiers[index - 1],
        base = prev.top
      const x = wide ? prev.rw : prev.rd,
        z = wide ? prev.rd : prev.rw
      box(0, (base + eave) / 2, z - 0.09, 2 * x, eave - base, 0.18, vermilion)
      for (const dy of [0.07, 0.49, 0.79])
        box(0, base + dy, z, 2 * x + 0.17, 0.089, 0.21, lime)
      for (let k = -Math.floor(x / 0.19); k <= Math.floor(x / 0.19); k++)
        box(k * 0.19, base + 0.64, z + 0.04, 0.117, 0.23, 0.124, lime)
      const center = base + (index === 1 ? 1.27 : 1.1)
      box(0, center, z + 0.04, 0.61, 0.69, 0.11, timber)
      box(0, center, z + 0.102, 0.37, 0.55, 0.03, charcoal)
      if (index === 1)
        for (const s of signs) {
          const u = s * x * 0.59
          b.orb(p(u, center, z + 0.09), 0.124, 0.166, 0.124, lime)
          b.drum(p(u, center + 0.16, z + 0.09), 0.098, 0.18, lime, true)
          b.drum(p(u, center - 0.18, z + 0.09), 0.109, 0.105, lime)
        }
      // Flared wooden soffit, continuous mouldings and a ventilated rafter band.
      const shoulder = eave - 0.92
      for (let k = -5; k < 5; k++) {
        const t = k / 5,
          v = (k + 1) / 5
        b.quad(
          'plain',
          k % 2 ? timber : wood,
          p(t * x, shoulder - 0.18, z),
          p(v * x, shoulder - 0.18, z),
          p(v * (x + 0.51), shoulder + 0.33, z + 0.51),
          p(t * (x + 0.51), shoulder + 0.33, z + 0.51),
        )
      }
      box(0, shoulder - 0.16, z + 0.05, 2 * x + 0.32, 0.15, 0.23, mahogany)
      box(0, shoulder + 0.34, z + 0.51, 2 * x + 1.13, 0.085, 0.13, wood)
      for (let k = -6; k <= 6; k++) {
        const t = k / 6
        if (k !== 0)
          b.beam(
            p(t * x, base + 0.93, z + 0.03),
            p(t * (x + 0.23), shoulder, z + 0.23),
            0.127,
            mahogany,
          )
        b.beam(
          p(t * (x + 0.45), shoulder + 0.24, z + 0.45),
          p(t * (w - 0.31), eave - 0.11, d - 0.31),
          0.096,
          mahogany,
        )
      }
    }
    // Shared hip endpoints keep the seams closed on the rectangular tiers.
    const edge = (t: number, f: number) =>
      p(
        t * (w + (rw - w) * f),
        eave + (top - eave) * f * (0.86 + 0.14 * f) + 0.108 * t ** 10 * (1 - f),
        d + (rd - d) * f,
      )
    for (let k = -12; k < 12; k++) {
      const u = k / 12,
        v = (k + 1) / 12
      for (let l = 0; l < 4; l++)
        b.quad(
          'tile',
          index === 2 ? 0xd8d2c0 : 0xe6d2bf,
          edge(u, l / 4),
          edge(v, l / 4),
          edge(v, (l + 1) / 4),
          edge(u, (l + 1) / 4),
          w / 25,
          0.37,
        )
      b.beam(edge(u, 0), edge(v, 0), 0.137, mahogany)
      const corner = k === -12
      b.drum(p(u * w, eave - 0.16, d - 0.05), 0.012, 0.28, iron)
      b.drum(
        p(u * w, eave - 0.34, d - 0.05),
        corner ? 0.083 : 0.034,
        corner ? 0.19 : 0.077,
        corner ? gilt : brass,
        true,
      )
    }
    for (let l = 0; l < 4; l++)
      b.beam(
        edge(1, l / 4),
        edge(1, (l + 1) / 4),
        0.136,
        index === 0 ? 0xeee2c9 : 0xb09880,
      )
    if (j === 0)
      box(0, eave - 0.098, 0, 2 * w - 0.09, 0.145, 2 * d - 0.09, mahogany)
    if (!index) valance(b, p, w - 0.08, eave - 0.12, d - 0.13, 0.21)
  }
}

// The two photographed bell supports differ in stone and profile.
function entrance(b: Builder, p: Frame, a: number) {
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
  ) => b.prop(p(x, y, z), w, h, d, c, a)
  box(0, 1.84, 2.95, 1.85, 2.54, 0.12, charcoal)
  for (const s of signs) {
    box(s * 0.39, 1.83, 3.04, 0.75, 2.32, 0.11, mahogany)
    for (let k = 0; k < 4; k++)
      box(s * 0.34, 1.02 + k * 0.48, 3.108, 0.26, 0.27, 0.031, 0x985525)
    box(s * 0.89, 1.88, 3.76, 0.19, 2.51, 0.26, timber)
    for (const y of [0.81, 0.94, 2.6, 2.78, 2.92])
      box(s * 0.89, y, 3.76, 0.25, 0.083, 0.32, 0x956043)
    const x = s * 2.51,
      c = s < 0 ? 0xb3a694 : 0x995338
    for (const dx of [-0.73, 0.73]) box(x + dx, 1.09, 4.75, 0.19, 2.18, 0.29, c)
    if (s < 0) {
      box(x, 2.18, 4.75, 1.99, 0.32, 0.33, c)
      for (const d of signs)
        b.beam(p(x + d * 0.73, 1.78, 4.75), p(x + d * 0.34, 2.1, 4.75), 0.16, c)
    } else {
      for (const d of signs)
        b.beam(p(x + d * 0.73, 2.1, 4.75), p(x, 2.84, 4.75), 0.205, c, 0.27)
    }
    const bronze = 0xd68853
    for (const d of signs) {
      for (let i = 0; i < 13; i++) {
        const loop = (k: number) =>
          p(
            x + d * (0.111 + 0.094 * Math.cos(k * 0.475)),
            1.635 + 0.127 * Math.sin(k * 0.475),
            4.768,
          )
        b.beam(loop(i), loop(i + 1), 0.027, brass)
      }
    }
    for (const y of [1.356, 1.296, 1.12, 1.02])
      b.drum(p(x, y, 4.75), y > 1.2 ? 0.202 : 0.251, 0.026, gilt)
    b.drum(p(x, 0.956, 4.75), 0.233, 0.025, mahogany)
    for (const d of signs)
      for (let i = 0; i < 6; i++) {
        const link = (k: number) =>
          p(x + d * k * 0.12, 1.37 + 0.36 * (k / 6) ** 2, 4.75)
        b.beam(link(i), link(i + 1), 0.024, iron)
      }
    b.drum(p(x, s < 0 ? 1.74 : 2.07, 4.75), 0.023, s < 0 ? 0.63 : 1.34, iron)
    for (const [y, r, h] of [
      [1.51, 0.066, 0.16],
      [1.38, 0.17, 0.11],
      [1.2, 0.188, 0.28],
      [1.079, 0.234, 0.076],
      [1.009, 0.277, 0.076],
      [0.912, 0.034, 0.14],
    ])
      b.drum(p(x, y, 4.75), r, h, bronze)
    guardian(b, local(...p(s * 1.22, 0, 4.51), a), a)
  }
  // Outline and scroll relief only, without conjectural figures on the torana.
  for (let k = -12; k < 12; k++) {
    const arc = (i: number, top: boolean) =>
      p(
        i * 0.085,
        3.02 + (top ? 0.97 * (1 - Math.abs(i / 12) ** 1.48) : 0),
        3.99 + (top ? 0.35 : 0),
      )
    b.quad(
      'plain',
      wood,
      arc(k, false),
      arc(k + 1, false),
      arc(k + 1, true),
      arc(k, true),
    )
    b.beam(arc(k, true), arc(k + 1, true), 0.063, 0xaa6943)
  }
  for (const s of signs)
    for (let k = 0; k < 18; k++) {
      const scroll = (i: number) => {
        const t = i * 0.53,
          r = 0.205 - i * 0.009,
          h = 0.31 + Math.sin(t) * r
        return p(s * (0.46 + Math.cos(t) * r), 3.02 + h, 4.04 + 0.36 * h)
      }
      b.beam(scroll(k), scroll(k + 1), 0.041, 0x99603b)
    }
  for (const s of signs) {
    for (let k = 0; k < 4; k++) {
      const x = s * (0.12 + k * 0.19)
      b.orb(p(x, 3.156, 4.066), 0.071, 0.083, 0.035, 0x975734)
    }
    for (let k = 0; k < 8; k++)
      box(s * 0.89, 1.11 + 0.17 * k, 3.909, 0.11, 0.095, 0.04, 0x794031)
    box(s * 2.15, 3.49, 3.977, 1.68, 0.39, 0.072, 0xae8867)
    box(s * 2.15, 3.49, 4.015, 1.48, 0.27, 0.054, 0x876554)
  }
  box(0, 3.02, 4.03, 2.13, 0.105, 0.19, timber)
  b.orb(p(0, 4.02, 4.36), 0.076, 0.127, 0.076, brass)
}
function guardian(b: Builder, p: Frame, a: number) {
  const dark = 0x594139,
    stone = 0x96725d
  for (const [y, w, h] of [
    [0.24, 0.51, 0.48],
    [0.52, 0.61, 0.09],
    [0.62, 0.48, 0.14],
  ])
    b.prop(p(0, y, 0), w, h, 0.65, stone, a)
  b.orb(p(0, 0.94, -0.04), 0.24, 0.29, 0.26, dark)
  b.orb(p(0, 1.19, 0.02), 0.22, 0.29, 0.2, dark)
  for (const s of signs) {
    b.drum(p(s * 0.122, 0.937, 0.186), 0.073, 0.47, dark)
    b.orb(p(s * 0.122, 0.742, 0.214), 0.088, 0.071, 0.106, stone)
    b.orb(p(s * 0.09, 1.507, 0.269), 0.033, 0.027, 0.025, charcoal)
    b.orb(p(s * 0.101, 1.547, 0.255), 0.08, 0.037, 0.039, stone)
    b.orb(p(s * 0.16, 1.54, 0.02), 0.07, 0.092, 0.052, dark)
  }
  b.orb(p(0, 1.427, 0.086), 0.239, 0.203, 0.218, dark)
  b.orb(p(0, 1.39, 0.248), 0.168, 0.106, 0.087, stone)
  b.orb(p(0, 1.386, 0.321), 0.135, 0.031, 0.017, charcoal)
  b.orb(p(0, 1.47, 0.307), 0.052, 0.037, 0.034, dark)
}

function crown(b: Builder) {
  const p = templePoint
  for (const [y, w, h, d, c] of [
    [16.07, 2.48, 0.12, 1.01, lime],
    [16.18, 2.45, 0.15, 0.97, brass],
    [16.29, 2.56, 0.078, 1.09, gilt],
    [16.38, 2.37, 0.13, 0.93, brass],
    [16.49, 2.64, 0.082, 1.18, gilt],
  ]) {
    b.prop(p(0, y, 0), w, h, d, c, angle)
  }
  for (const s of signs)
    for (const d of signs)
      b.beam(
        p(s * 1.21, 16.49, d * 0.54),
        p(s * 1.4, 16.586, d * 0.57),
        0.057,
        gilt,
      )
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.421,
      k = 1 - 0.119 * Math.abs(i)
    const ring = (y: number, r: number, h: number, c: number, tip = false) =>
      b.drum(p(x, 16.53 + y * k, 0), r * k, h * k, c, tip)
    ring(0.05, 0.131, 0.1, brass)
    ring(0.134, 0.098, 0.075, gilt)
    b.orb(p(x, 16.53 + 0.232 * k, 0), 0.143 * k, 0.098 * k, 0.143 * k, gilt)
    ring(0.322, 0.152, 0.047, brass)
    ring(0.41, 0.135, 0.162, gilt, true)
    for (let j = 0; j < 4; j++)
      ring(0.495 + j * 0.058, 0.083 - j * 0.013, 0.054, j % 2 ? gilt : brass)
    ring(0.742, 0.046, 0.143, gilt, true)
  }
  // Raised canopy and the two curved arms returning upwards at the ends.
  for (const s of signs) {
    const arm = (i: number) => {
      const t = i / 16
      return p(s * (0.08 + 1.03 * t), 17.78 - 1.4 * t + 0.92 * t * t, 0)
    }
    for (let i = 0; i < 16; i++) b.beam(arm(i), arm(i + 1), 0.047, gilt)
    b.beam(arm(16), p(s * 1.11, 17.75, 0), 0.032, brass)
    for (const y of [17.39, 17.54])
      b.quad(
        'plain',
        gilt,
        p(s * 1.11, y, 0),
        p(s * 1.27, y + 0.087, 0),
        p(s * 1.26, y + 0.166, 0),
        p(s * 1.11, y + 0.123, 0),
      )
    b.drum(p(s * 0.09, 17.18, 0), 0.013, 1.34, brass)
  }
  b.drum(p(0, 17.828, 0), 0.174, 0.102, brass)
  b.drum(p(0, 18.011, 0), 0.184, 0.31, gilt, true)
  b.drum(p(0, 18.177, 0), 0.041, 0.116, gilt)
  b.drum(p(0, 18.33, 0), 0.023, 0.22, iron, true)
  // Segmented gold ribbon from the ridge over all three projecting eaves.
  const path = [
    [16.53, 0.6],
    [16.14, 0.62],
    [15.66, 1.47],
    [14.69, 3.71],
    [12.72, 4.22],
    [10.38, 4.96],
    [7.87, 5.39],
    [5.56, 6],
    [5.09, 6.06],
  ]
  for (let i = 1; i < path.length; i++) {
    const [h, z] = path[i - 1],
      [y, d] = path[i]
    b.quad(
      'plain',
      gilt,
      p(-0.106, h, z),
      p(0.106, h, z),
      p(0.106, y, d),
      p(-0.106, y, d),
    )
    b.beam(p(-0.108, y, d), p(0.108, y, d), 0.016, brass)
  }
  b.orb(p(0, 5.073, 6.07), 0.161, 0.167, 0.044, gilt)
  b.drum(p(0, 4.98, 6.1), 0.052, 0.133, brass, true)
}

export function rudrayani(b: Builder) {
  b.beginBuilding()
  for (let i = 0; i < 3; i++)
    b.prop(
      templePoint(0, 0.106 + i * 0.21, 0),
      10.26 - i * 0.47,
      0.213,
      9.04 - i * 0.41,
      i === 1 ? 0x987965 : 0xb0967c,
      angle,
    )
  for (let j = 0; j < 4; j++) side(b, j)
  crown(b)
  b.endBuilding()
}
