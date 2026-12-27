import * as T from 'three'
import { Builder, local, wood, mahogany, gold, type XYZ } from './mesh'
import { random } from './data'
import { shikali, grounds, falchaAngle, westTrack } from './layout'

const crimson = 0xa0182a,
  stone = 0x62534e,
  ivory = 0xf3e4ce,
  iron = 0x271e1b
type Frame = ReturnType<typeof local>

// Each course follows the curved hip, with a pleated fringe below the eave.
function roof(
  b: Builder,
  at: Frame,
  h: number,
  w: number,
  d: number,
  rise: number,
  rw: number,
  rd: number,
  festive = false,
  angle = 0,
) {
  for (let j = 0; j < 4; j++) {
    const W = j % 2 ? d : w,
      D = j % 2 ? w : d,
      R = j % 2 ? rd : rw,
      S = j % 2 ? rw : rd
    const face = (x: number, y: number, z: number) =>
      [at(x, y, z), at(z, y, -x), at(-x, y, -z), at(-z, y, x)][j]
    const edge = (t: number, f: number): XYZ =>
      face(
        t * (W + (R - W) * f),
        h + rise * f * (0.78 + 0.22 * f) + 0.115 * t ** 8 * (1 - f),
        D + (S - D) * f,
      )
    const count = Math.ceil(W * 5)
    for (let i = -count; i < count; i++) {
      const u = i / count,
        v = (i + 1) / count
      for (let k = 0; k < 5; k++)
        b.quad(
          'tile',
          festive ? 0xb8d7ca : 0xffd0b1,
          edge(u, k / 5),
          edge(v, k / 5),
          edge(v, (k + 1) / 5),
          edge(u, (k + 1) / 5),
          0.125,
          0.4,
        )
      b.beam(edge(u, 0), edge(v, 0), 0.105, mahogany)
      const fringe = (t: number, low: boolean) =>
        face(
          t * W,
          h +
            0.115 * t ** 8 -
            (low ? 0.32 + 0.045 * Math.cos(t * Math.PI * 6) : 0.035),
          D - 0.04 + 0.027 * Math.cos(t * count * Math.PI),
        )
      b.quad(
        'plain',
        i % 2 ? crimson : 0xc72b39,
        fringe(u, true),
        fringe(v, true),
        fringe(v, false),
        fringe(u, false),
      )
      b.beam(fringe(u, true), fringe(v, true), 0.019, 0xe7ae57)
      if (i % 2 === 0)
        b.beam(
          face(u * W, h - 0.075, D - 0.1),
          face(u * W * 0.65, h - 0.28, D * 0.52),
          0.075,
          mahogany,
        )
    }
    b.beam(edge(1, 0), edge(1, 1), 0.105, wood)
    if (festive && h < 4) {
      const loops = Math.round(W * 3)
      for (let i = 0; i < loops; i++) {
        const garland = (k: number) =>
          face(
            W * ((2 * (i + k / 8)) / loops - 1),
            h - 0.22 - 0.31 * Math.sin((Math.PI * k) / 8),
            D + 0.015,
          )
        for (let k = 0; k < 8; k++)
          b.beam(garland(k), garland(k + 1), 0.048, k % 3 ? 0xf0881c : 0xe45014)
      }
    }
  }
  b.prop(at(0, h - 0.045, 0), 2 * w - 0.14, 0.09, 2 * d - 0.14, mahogany, angle)
}

// Painted sitting lions, including striped forelegs, paws, mane and collar.
function guardian(b: Builder, p: Frame) {
  const red = 0x9e3e2b,
    blue = 0x426788
  const oval = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
  ) => b.orb(p(x, y, z), w, h, d, c)
  for (const [y, w, h] of [
    [0.09, 0.73, 0.18],
    [0.28, 0.59, 0.26],
    [0.44, 0.69, 0.09],
  ])
    b.prop(p(0, y, 0), w, h, 0.92, stone)
  oval(0, 0.81, -0.13, 0.31, 0.36, 0.39, wood)
  oval(0, 1.19, 0.03, 0.32, 0.43, 0.29, red)
  oval(0, 1.5, -0.11, 0.32, 0.49, 0.24, iron)
  oval(0, 1.69, 0.09, 0.295, 0.28, 0.3, wood)
  oval(0, 1.62, 0.31, 0.23, 0.115, 0.15, red)
  oval(0, 1.69, 0.39, 0.097, 0.056, 0.062, iron)
  b.drum(p(0, 1.42, 0.04), 0.328, 0.065, gold)
  b.drum(p(0, 1.98, 0.08), 0.09, 0.14, gold, true)
  for (const s of [-1, 1]) {
    oval(s * 0.23, 1.86, 0.05, 0.091, 0.141, 0.075, gold)
    oval(s * 0.128, 1.77, 0.305, 0.063, 0.061, 0.033, ivory)
    oval(s * 0.128, 1.77, 0.334, 0.03, 0.034, 0.016, iron)
    oval(s * 0.195, 0.55, 0.26, 0.125, 0.106, 0.154, red)
    oval(s * 0.238, 0.7, -0.21, 0.13, 0.2, 0.246, red)
    for (let j = 0; j < 12; j++)
      b.drum(
        p(s * 0.196, 0.64 + j * 0.052, 0.21),
        0.089 + j * 0.002,
        0.054,
        [wood, red, ivory, red, blue, red][j % 6],
      )
    for (let j = -1; j <= 1; j++) {
      oval(s * 0.195 + j * 0.052, 0.53, 0.384, 0.02, 0.036, 0.035, ivory)
      oval(s * 0.095 + j * 0.036, 1.594, 0.436, 0.016, 0.024, 0.015, ivory)
    }
    oval(s * 0.125, 1.25, 0.289, 0.095, 0.095, 0.031, gold)
    oval(s * 0.125, 1.25, 0.32, 0.06, 0.06, 0.018, mahogany)
  }
}
function bell(b: Builder, p: Frame, c: number) {
  for (const s of [-1, 1]) {
    b.prop(p(s * 0.43, 0.98, 0), 0.154, 1.96, 0.19, c)
    for (const y of [0.15, 1.72, 1.86])
      b.prop(p(s * 0.43, y, 0), 0.23, 0.12, 0.25, c)
  }
  b.prop(p(0, 1.99, 0), 1.32, 0.21, 0.26, c)
  b.drum(p(0, 1.62, 0), 0.025, 0.58, iron)
  for (const [y, r, h] of [
    [1.44, 0.09, 0.14],
    [1.27, 0.165, 0.27],
    [1.13, 0.21, 0.09],
    [1.06, 0.245, 0.055],
    [0.975, 0.035, 0.14],
  ])
    b.drum(p(0, y, 0), r, h, gold)
}

// Visible details from the supplied front view. Keep the stone uninscribed:
// the markings and the small reliefs cannot be identified from this angle.
function sanctuary(b: Builder, p: Frame) {
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
  ) => b.prop(p(x, y, z), w, h, d, c)
  const dark = 0x302825,
    edge = 0x544741,
    brass = 0xc78f42
  box(0, 1.53, -1.64, 6.4, 3.06, 1.52, 0x933d31)
  box(0, 0.059, 0.78, 3.8, 0.04, 3.36, 0x9f9185)
  b.quad(
    'brick',
    0xffb79e,
    p(-1.91, 0.08, -0.87),
    p(1.91, 0.08, -0.87),
    p(1.91, 2.92, -0.87),
    p(-1.91, 2.92, -0.87),
    1.6,
    1.2,
  )
  box(0, 2.805, 0.76, 3.8, 0.045, 3.28, iron)
  for (let i = -4; i <= 4; i++)
    box(i * 0.42, 2.748, 0.76, 0.11, 0.1, 3.28, mahogany)
  for (let i = -3; i <= 3; i++)
    box(i * 0.49, 0.08, 0.78, 0.007, 0.003, 3.34, stone)
  for (let i = 0; i < 7; i++)
    box(0, 0.08, -0.68 + i * 0.49, 3.76, 0.003, 0.007, stone)
  for (const s of [-1, 1]) {
    box(s * 2.54, 1.54, 0.81, 1.32, 3.08, 3.2, 0x903e32)
    box(s * 1.85, 1.45, 2.36, 0.14, 2.9, 0.17, iron)
    const side = (h: number, z: number) => p(s * 1.875, h, z)
    b.quad(
      'brick',
      0xe48562,
      side(0.08, -0.88),
      side(0.08, 2.34),
      side(2.8, 2.34),
      side(2.8, -0.88),
      1.36,
      1.2,
    )
    // Fluted jambs, stepped capitals and two small hanging bells.
    box(s * 0.85, 0.64, -0.73, 0.24, 1.13, 0.23, dark)
    for (let j = -2; j <= 2; j++)
      box(s * 0.85 + j * 0.042, 0.65, -0.597, 0.022, 1.08, 0.035, edge)
    for (const y of [0.12, 0.17, 0.22, 1.06, 1.14, 1.19])
      box(s * 0.85, y, -0.72, 0.31, 0.045, 0.31, edge)
    box(s * 0.97, 1.27, -0.59, 0.48, 0.045, 0.47, dark)
    b.beam(p(s * 1.08, 1.25, -0.41), p(s * 1.08, 1.07, -0.41), 0.014, brass)
    b.drum(p(s * 1.08, 1.01, -0.41), 0.086, 0.148, brass, true)
    b.drum(p(s * 1.08, 0.95, -0.41), 0.089, 0.024, brass)
    b.orb(p(s * 1.08, 0.916, -0.41), 0.022, 0.033, 0.022, brass)
    b.orb(p(s * 1.22, 1.94, -0.83), 0.12, 0.12, 0.023, brass)
    b.orb(p(s * 1.22, 1.94, -0.8), 0.099, 0.099, 0.014, ivory)
    for (let i = 0; i < 15; i++) {
      const t = i / 14
      const arch = (r: number, z: number) =>
        p(
          s * r * Math.cos((t * Math.PI) / 2),
          1.18 + r * 0.77 * Math.sin((t * Math.PI) / 2) + 0.14 * t ** 8,
          z,
        )
      if (i > 0) {
        const u = (i - 1) / 14
        for (const r of [0.75, 0.86, 0.97])
          b.beam(
            p(
              s * r * Math.cos((u * Math.PI) / 2),
              1.18 + r * 0.77 * Math.sin((u * Math.PI) / 2) + 0.14 * u ** 8,
              -0.71,
            ),
            arch(r, -0.71),
            0.15,
            dark,
          )
      }
      if (i % 2 === 0 && (i !== 14 || s === 1)) {
        b.orb(arch(0.86, -0.615), 0.09, 0.081, 0.043, edge)
        const [cx, cy, cz] = arch(0.86, -0.574)
        for (let j = 0; j < 8; j++) {
          const a = (j * Math.PI) / 4
          b.orb(
            [cx + 0.054 * Math.cos(a), cy + 0.054 * Math.sin(a), cz],
            0.026,
            0.024,
            0.017,
            0x675744,
          )
        }
        b.orb([cx, cy, cz], 0.032, 0.032, 0.023, dark)
      }
    }
  }
  for (let i = -1; i <= 1; i++) {
    box(i * 0.205, 1.37, -0.823, 0.023, 0.175, 0.025, iron)
    b.orb(p(i * 0.205, 1.284, -0.8), 0.021, 0.026, 0.018, brass)
  }
  // Low irregular stone, sloping down to the right beneath the red cloth.
  const rand = random(911)
  const rock = (i: number, row: number, back = false) => {
    const u = i / 12
    return p(
      (u - 0.5) * (1.54 - 0.09 * row),
      0.08 + row * (0.164 - 0.046 * u) + 0.018 * Math.sin(i * 3 + row),
      back ? -0.84 : -0.17 - 0.055 * row + 0.025 * Math.sin(i * 3 + row),
    )
  }
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 12; i++) {
      b.quad(
        'plain',
        [0x964936, 0xb75c44, 0xa44c3d][Math.floor(rand() * 3)],
        rock(i, row),
        rock(i + 1, row),
        rock(i + 1, row + 1),
        rock(i, row + 1),
      )
      if (row === 3)
        b.quad(
          'plain',
          0xce1225,
          rock(i, 4),
          rock(i + 1, 4),
          rock(i + 1, 4, true),
          rock(i, 4, true),
        )
    }
    for (const i of [0, 12])
      b.quad(
        'plain',
        0x984535,
        rock(i, row),
        rock(i, row, true),
        rock(i, row + 1, true),
        rock(i, row + 1),
      )
  }
  // Broken ridges along the worn face, following its slant.
  for (let i = 1; i < 12; i++) {
    for (const row of [0.48, 1.54, 2.94]) {
      const [x, y, z] = rock(i, row)
      b.orb(
        [x, y, z],
        0.074,
        0.035 + rand() * 0.024,
        0.035,
        rand() < 0.4 ? 0xcd7153 : 0x9c493c,
      )
    }
  }
  for (let i = 0; i < 25; i++) {
    const x = rand() - 0.5
    b.orb(
      p(x, 0.674 - 0.147 * x, -0.41 - rand() * 0.24),
      0.032,
      0.024,
      0.032,
      i % 3 ? 0xffac17 : crimson,
    )
  }
  // Layered scalloped canopy, repeated above the open gates.
  for (const [z, y, w] of [
    [-0.54, 2.53, 1.04],
    [-0.08, 2.68, 1.07],
    [2.4, 2.86, 1.86],
  ]) {
    box(0, y + 0.065, z, 2 * w, 0.13, 0.11, mahogany)
    const hem = (i: number) =>
      p(
        (i / 56 - 0.5) * 2 * w,
        y -
          0.15 -
          0.055 * Math.sin((i * Math.PI) / 4) ** 2 -
          0.07 * Math.sin((i * Math.PI) / 56),
        z + 0.028 * (i % 2),
      )
    for (let i = 0; i < 56; i++) {
      b.quad(
        'plain',
        i % 2 ? 0xd90f16 : 0xff2922,
        hem(i),
        hem(i + 1),
        p(((i + 1) / 56 - 0.5) * 2 * w, y, z),
        p((i / 56 - 0.5) * 2 * w, y, z),
      )
      b.beam(hem(i), hem(i + 1), 0.012, gold)
    }
  }
}

export function buildShikali(b: Builder) {
  const { x, n } = shikali,
    y = b.ground(x, n),
    at = local(x, y, -n, 0)
  const frame = (u: number, v: number, h = 0) => local(x + u, y + h, -n + v, 0)
  const box = (
    u: number,
    h: number,
    v: number,
    w: number,
    t: number,
    d: number,
    color = wood,
  ) => b.prop(at(u, h, v), w, t, d, color)
  // Paved apron and low perimeter kerbs.
  b.quad(
    'brick',
    0xffd3bf,
    at(-6, 0.045, 8),
    at(6, 0.045, 8),
    at(6, 0.045, -5),
    at(-6, 0.045, -5),
    6,
    4,
  )
  for (const s of [-1, 1]) box(s * 6, 0.095, 1.5, 0.16, 0.19, 13, 0x9c5843)
  box(0, 0.052, 5.8, 0.55, 0.018, 0.48, iron)
  b.beginBuilding()
  sanctuary(b, at)
  for (const s of [-1, 1]) {
    b.quad(
      'brick',
      0xcd8976,
      at(s * 3.21, 0, 2.42),
      at(s * 3.21, 0, -2.4),
      at(s * 3.21, 3, -2.4),
      at(s * 3.21, 3, 2.42),
      2,
      1.5,
    )
    for (const v of [-1.28, 0, 1.28])
      box(s * 3.23, 1.83, v, 0.04, 0.16, 0.13, iron)
    for (let i = 0; i < 9; i++)
      box(s * 1.85, 1.15, 2.4 + i * 0.15, 0.04, 2.25, 0.033, iron)
    for (const h of [0.13, 1.39, 2.21])
      box(s * 1.85, h, 3, 0.05, 0.056, 1.26, iron)
    guardian(b, frame(s * 2.42, 2.92, 0.05))
    bell(b, frame(s * 3.56, 2.84, 0.05), s < 0 ? stone : ivory)
  }
  box(0, 2.88, 0, 6.58, 0.108, 4.94, ivory)
  box(0, 3, 0, 6.7, 0.17, 5, wood)
  roof(b, at, 3.36, 4.65, 3.85, 1.89, 2.07, 1.19, true)
  box(0, 5.68, 0, 4.16, 0.92, 2.4, 0x86392e)
  box(0, 5.33, 0, 4.26, 0.11, 2.52, mahogany)
  box(0, 6.02, 0, 4.43, 0.105, 2.67, ivory)
  for (const s of [-1, 1]) {
    for (let i = -9; i <= 9; i++)
      box(i * 0.23, 5.89, s * 1.24, 0.098, 0.18, 0.15, ivory)
    for (let i = -5; i <= 5; i++)
      box(s * 2.1, 5.89, i * 0.23, 0.15, 0.18, 0.098, ivory)
  }
  roof(b, at, 6.36, 3.27, 2.53, 1.24, 1.28, 0.42, true)
  box(0, 7.81, 0, 2.75, 0.47, 1, 0xd5d0c4)
  for (const h of [7.61, 7.94, 8.06]) box(0, h, 0, 2.94, 0.073, 1.12, ivory)
  // Stepped gilt bases, collar, spire and bead of the earlier gajurs.
  for (const i of [-1, 0, 1]) {
    const x = i * 0.91
    b.drum(at(x, 8.18, 0), 0.33, 0.16, gold)
    b.drum(at(x, 8.35, 0), 0.276, 0.19, 0xd49a32)
    b.drum(at(x, 8.47, 0), 0.303, 0.063, gold)
    b.drum(at(x, 8.79, 0), 0.273, 0.58, gold, true)
    b.orb(at(x, 9.09, 0), 0.051, 0.074, 0.051, gold)
  }
  const ribbon = [
    [8.16, 0.56],
    [6.45, 2.62],
    [5.82, 2.69],
    [3.52, 3.98],
    [3.02, 4],
  ]
  for (let i = 1; i < ribbon.length; i++) {
    const [h, z] = ribbon[i - 1],
      [k, v] = ribbon[i]
    b.quad(
      'plain',
      gold,
      at(-0.085, h, z),
      at(0.085, h, z),
      at(0.085, k, v),
      at(-0.085, k, v),
    )
  }
  b.endBuilding()
  surroundings(b, x, n)
  b.flush()
  meadow(b, x, n, y)
}

function surroundings(b: Builder, x: number, n: number) {
  const frame = (u: number, v: number) =>
    local(x + u, b.ground(x + u, n - v), -n + v, 0)
  const site = (a: readonly number[]) => frame(a[0], a[1])
  const shrine = site(grounds.shrine),
    hall = site(grounds.hall),
    falcha = local(...site(grounds.falcha)(0, 0, 0), falchaAngle)
  b.beginBuilding()
  // The shrine and hall both open towards local -Z.
  const red = 0xb95346
  b.prop(shrine(0, 0.04, 0), 2.46, 0.15, 2.46, stone)
  b.prop(shrine(0, 1.1, 0.98), 2.35, 2.2, 0.39, red)
  for (const s of [-1, 1]) {
    b.prop(shrine(s * 0.92, 1.1, 0), 0.51, 2.2, 2.35, red)
    // Infill above the rounded doorway, with a recessed brick reveal.
    const arc = (i: number, z: number) =>
      shrine(
        s * 0.665 * Math.sin((i * Math.PI) / 40),
        1.35 + 0.665 * Math.cos((i * Math.PI) / 40),
        z,
      )
    for (let i = 0; i < 20; i++) {
      const top = (j: number) =>
        shrine(s * 0.665 * Math.sin((j * Math.PI) / 40), 2.2, -1.175)
      b.quad(
        'plain',
        red,
        arc(i, -1.175),
        arc(i + 1, -1.175),
        top(i + 1),
        top(i),
      )
      b.quad(
        'plain',
        0x743427,
        arc(i, -1.175),
        arc(i + 1, -1.175),
        arc(i + 1, 0.82),
        arc(i, 0.82),
      )
      b.beam(arc(i, -1.18), arc(i + 1, -1.18), 0.06, 0x963c34)
    }
    b.prop(shrine(s * 0.66, 0.73, -1.18), 0.064, 1.35, 0.065, 0x963c34)
  }
  b.prop(shrine(0, 2.21, 0), 3.02, 0.12, 3.02, 0xc1b6a7)
  for (let side = 0; side < 4; side++) {
    const roofPoint = (sign: number, i: number) => {
      const r = 1.49 - i * 0.09,
        h = 2.27 + i * 0.08
      return [
        shrine(sign * r, h, r),
        shrine(r, h, -sign * r),
        shrine(-sign * r, h, -r),
        shrine(-r, h, sign * r),
      ][side]
    }
    for (let i = 0; i < 12; i++) {
      b.quad(
        'plain',
        0xc45847,
        roofPoint(-1, i),
        roofPoint(1, i),
        roofPoint(1, i + 1),
        roofPoint(-1, i + 1),
      )
      b.beam(roofPoint(-1, i), roofPoint(1, i), 0.015, 0x883e36)
    }
    b.beam(roofPoint(1, 0), roofPoint(1, 12), 0.055, ivory)
  }
  b.prop(shrine(0, 3.33, 0), 0.85, 0.31, 0.85, red)
  b.prop(shrine(0, 3.51, 0), 0.98, 0.09, 0.98, ivory)
  for (let i = 0; i < 8; i++)
    b.drum(shrine(0, 3.6 + i * 0.072, 0), 0.31 - i * 0.035, 0.076, gold)
  b.beginBuilding()
  const post = 0xb76050
  b.prop(hall(0, 0.06, 0), 11.23, 0.23, 5.23, 0x88796e)
  b.prop(hall(0, 1.32, 2.39), 11, 2.4, 0.22, 0x894133)
  // Two lower bays on the west end as seen from the field.
  for (const [x, w, y] of [
    [-2.13, 6.96, 2.73],
    [3.3, 4.65, 2.46],
  ]) {
    b.prop(hall(x, y, 0), w, 0.133, 5.65, 0xbeb5a8)
    b.prop(hall(x, y - 0.136, 0), w - 0.25, 0.14, 5.24, 0x753b31)
  }
  b.prop(hall(1.06, 2.51, 0), 0.22, 0.32, 5.16, post)
  for (let i = 0; i <= 5; i++) {
    const x = -5.32 + i * 2.128,
      h = i <= 3 ? 2.69 : 2.42
    b.prop(hall(x, h / 2, -2.34), 0.34, h, 0.32, post)
    if (i === 0 || i === 5) {
      b.prop(hall(x, h / 2, 0), 0.32, h, 0.3, post)
      b.prop(hall(x, 0.465, 0), 0.23, 0.6, 4.72, red)
    }
    if (i === 5) break
    const pier = (center: number, width: number) => {
      b.prop(hall(center, 0.465, -2.34), width, 0.6, 0.22, red)
      b.quad(
        'brick',
        0xffaba1,
        hall(center + width / 2, 0.17, -2.46),
        hall(center - width / 2, 0.17, -2.46),
        hall(center - width / 2, 0.76, -2.46),
        hall(center + width / 2, 0.76, -2.46),
        width / 2,
        0.26,
      )
    }
    if (i === 1 || i === 4) {
      for (const s of [-1, 1]) pier(x + 1.064 + s * 0.697, 0.4)
    } else pier(x + 1.064, 1.8)
  }
  b.beginBuilding()
  const timber = (pos: XYZ, w: number, h: number, d: number, color: number) =>
    b.prop(pos, w, h, d, color, falchaAngle)
  timber(falcha(0, 0.19, 0), 12.4, 0.59, 4.92, stone)
  timber(falcha(0, 1.88, -2.16), 12, 2.95, 0.3, 0x93543f)
  for (const s of [-1, 1]) {
    timber(falcha(s * 5.88, 1.87, -0.42), 0.24, 2.94, 3.63, 0x965640)
    timber(falcha(s * 2.4, 2, -1.97), 1.31, 1.09, 0.11, mahogany)
    for (let j = -4; j <= 4; j++)
      timber(falcha(s * 2.4 + j * 0.132, 2, -1.89), 0.042, 1, 0.04, wood)
  }
  for (let i = -3; i <= 3; i++) {
    timber(falcha(i * 1.91, 1.92, 1.98), 0.21, 2.92, 0.21, mahogany)
    timber(falcha(i * 1.91, 3, 1.98), 0.61, 0.24, 0.32, wood)
  }
  timber(falcha(0, 3.26, 2), 12, 0.25, 0.34, wood)
  roof(b, falcha, 3.55, 6.86, 3.07, 1.79, 5.34, 0.03, false, falchaAngle)
  b.beam(falcha(-5.5, 5.38, 0), falcha(5.5, 5.38, 0), 0.22, wood)
  for (let i = -1; i <= 1; i++)
    b.drum(falcha(i * 0.24, 5.64, 0), 0.12, 0.49, iron, true)
  b.endBuilding()
  const plinth = site(grounds.chautara)
  b.drum(plinth(0, 0.29, 0), 3, 0.64, 0xb4ab96)
  for (let j = 0; j < 40; j++) {
    const t = (j * Math.PI) / 20
    b.prop(
      plinth(3 * Math.sin(t), 0.376, 3 * Math.cos(t)),
      0.465,
      0.65,
      0.21,
      j % 3 ? 0xb8b6aa : 0x9c9c90,
      t,
    )
    b.prop(
      plinth(3 * Math.sin(t), 0.74, 3 * Math.cos(t)),
      0.489,
      0.095,
      0.41,
      ivory,
      t,
    )
  }

  const ring = site(grounds.grove)
  // Stone apron slopes down in three courses to a shallow pool.
  const radial = (i: number, r: number, y: number) =>
    ring(r * Math.sin((i * Math.PI) / 24), y, r * Math.cos((i * Math.PI) / 24))
  const profile = [
    [8.5, -0.25],
    [8.5, 0.46],
    [5.1, 0.46],
    [5.1, 0.35],
    [4.78, 0.35],
    [4.78, 0.23],
    [4.46, 0.23],
    [4.46, 0.065],
  ]
  for (let j = 0; j < 48; j++) {
    for (let k = 1; k < profile.length; k++) {
      const [r, y] = profile[k - 1],
        [s, h] = profile[k]
      b.quad(
        'plain',
        k % 2 ? 0x786759 : j % 3 ? 0xb0a291 : 0xa4998a,
        radial(j, r, y),
        radial(j + 1, r, y),
        radial(j + 1, s, h),
        radial(j, s, h),
      )
    }
    if (j % 2 === 0)
      b.beam(radial(j, 4.96, 0.46), radial(j, 4.96, 1.24), 0.047, iron)
    for (const h of [0.77, 1, 1.24])
      b.beam(radial(j, 4.96, h), radial(j + 1, 4.96, h), 0.038, iron)
  }
  const water = new T.Mesh(
    new T.CircleGeometry(4.49, 48),
    new T.MeshPhongMaterial({
      color: 0x387e78,
      specular: 0x96c6c5,
      shininess: 38,
    }),
  )
  water.rotation.x = -Math.PI / 2
  water.position.set(...ring(0, 0.14, 0))
  water.receiveShadow = true
  b.scene.add(water)
  const ripple = random(66)
  for (let i = 0; i < 85; i++) {
    const t = ripple() * Math.PI * 2,
      r = 4.08 * Math.sqrt(ripple())
    b.prop(
      ring(r * Math.sin(t), 0.145, r * Math.cos(t)),
      0.09 + ripple() * 0.38,
      0.006,
      0.022,
      i % 3 ? 0x579287 : 0x88b2aa,
      0.13,
    )
  }
  for (let j = 0; j < 48; j++) {
    const point = (i: number, h: number) =>
      ring(
        8.32 * Math.sin((i * Math.PI) / 24),
        h,
        8.32 * Math.cos((i * Math.PI) / 24),
      )
    b.prop(point(j, 0.95), 0.068, 1.24, 0.068, iron)
    for (const h of [0.64, 0.93, 1.21, 1.51])
      b.beam(point(j, h), point(j + 1, h), 0.039, iron)
  }
  const pole = frame(8, 7)
  b.drum(pole(0, 3, 0), 0.069, 6, stone)
  for (const [u, v] of [
    [-9, 1],
    [19, -9],
    [-46, 7],
  ]) {
    const bin = frame(u, v)
    b.drum(bin(0, 0.38, 0), 0.24, 0.77, 0x18774a)
    b.drum(bin(0, 0.77, 0), 0.27, 0.07, 0x236641)
  }
}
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
  // Worn tracks from the grove and west field to the apron.
  for (const [u, v, cu, cv] of [
    [32, -12, 10, -12],
    westTrack,
    [14, 6, 10, 4],
  ]) {
    for (let j = 0; j < 4500; j++) {
      const t = r(),
        a = 1 - t
      const px = u * a * a + 2 * cu * a * t,
        py = v * a * a + 2 * cv * a * t + 6 * t * t
      c.fillStyle = '#d6bc8944'
      c.fillRect(
        512 + 8 * px + (r() + r() - 1) * 7,
        512 + 8 * py + (r() + r() - 1) * 7,
        2,
        2,
      )
    }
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
    new T.PlaneGeometry(128, 128, 64, 64),
    new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false }),
  )
  const pos = grass.geometry.attributes.position
  for (let i = 0; i < pos.count; i++)
    pos.setZ(i, b.ground(x + pos.getX(i), n + pos.getY(i)) - h)
  grass.geometry.computeVertexNormals()
  grass.rotation.x = -Math.PI / 2
  grass.position.set(x, h + 0.025, -n)
  grass.receiveShadow = true
  b.scene.add(grass)
}
