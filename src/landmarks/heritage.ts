import { rudrayani } from './rudrayani'
import { dhungedhara } from './dhungedhara'
import { streetFurniture } from '../world/streets'
import { roadsideShelters } from './square'
import { millSite, shrineSite } from '../world/layout'
import { Builder, local, wood, mahogany, gold, type XYZ } from '../engine/mesh'
import { places, placeIndex, type Point } from '../world/data'
const bronze = 0xc5812c
export function heritage(b: Builder) {
  rudrayani(b)
  b.beginBuilding()
  chaitya(b)
  roadsideShelters(b)
  b.beginBuilding()
  dhungedhara(b)
  b.endBuilding()
  streetFurniture(b)
  const flags = (p: XYZ, q: XYZ, square = false) => {
    const at = (t: number): XYZ => [
      p[0] * (1 - t) + q[0] * t,
      p[1] * (1 - t) + q[1] * t - (square ? 0.52 : 1.3) * Math.sin(t * Math.PI),
      p[2] * (1 - t) + q[2] * t,
    ]
    for (let i = 0; i < 32; i++) {
      const v = at(i / 32),
        w = at((i + 1) / 32),
        mid = at((i + 0.5) / 32)
      mid[1] -= square ? 0.29 : 0.53
      b.beam(v, w, 0.024, wood)
      b.quad(
        'plain',
        (square
          ? [0x28aab0, 0xf8f5de, 0x3a8486, 0xe9eee2, 0xb83525]
          : [0xc0341b, 0xfbae25, 0xffe7ac, 0xce3d22, 0x427983])[i % 5],
        v,
        w,
        mid,
        mid,
      )
    }
  }
  flags([1.9, 5.52, -14.4], [9.5, 3.3, -16.8], true)
  flags([16.95, 3.3, -12.3], [23, 7.4, -10], true)
  flags([-10, 6, 2], [-4, 7, 14])
  b.beginBuilding()
  mill(b, places[placeIndex('oil')].at, millSite.angle)
  b.endBuilding()
  // Clay containers and marigolds along the edge of the plinth.
  for (const [x, z] of [
    [5.6, -1.2],
    [5.3, -1.96],
    [-2.2, 5.6],
    [-3.2, 5.3],
    [12.9, 10.5],
    [13.3, 10.1],
  ]) {
    b.drum([x, 0.3, z], 0.29, 0.51, 0xaa4623)
    b.drum([x, 0.55, z], 0.34, 0.108, 0xcd6333)
    b.drum([x, 0.61, z], 0.29, 0.04, mahogany)
    for (let j = 0; j < 7; j++) {
      const dx = 0.26 * Math.cos(j * 2.4),
        dz = 0.26 * Math.sin(j * 2.4)
      b.orb([x + dx, 0.76, z + dz], 0.19, 0.24, 0.17, 0x557132)
      b.orb(
        [x + dx, 0.94 + 0.12 * Math.sin(j), z + dz],
        0.09,
        0.088,
        0.09,
        j % 2 ? 0xf29114 : 0xffc319,
      )
    }
  }
  const [hx, hn] = places[placeIndex('hiti')].at
  const hiti = local(hx, b.ground(hx, hn), -hn, 0)
  for (let i = 0; i < 4; i++) {
    b.prop(hiti(0, 0.13 + i * 0.22, -i * 0.54), 4, 0.28, 0.58, 0xaa9274)
  }
  b.prop(hiti(0, 1.15, -2.24), 4, 2.6, 0.7, 0x806350)
  for (const sign of [-1, 1]) {
    b.prop(hiti(2.06 * sign, 0.39, -0.59), 0.32, 1.4, 3.5, 0x957661)
    for (let k = 0; k < 6; k++)
      b.prop(
        hiti(2.06 * sign, 1.1, -2.18 + 0.57 * k),
        0.42,
        0.16,
        0.54,
        0xcab092,
      )
  }
  for (let j = 0; j < 3; j++)
    b.prop(
      hiti(0, 2.39 + j * 0.15, -2.24),
      4.25 + 0.14 * j,
      0.14,
      0.82 + 0.12 * j,
      j === 1 ? 0x97755d : 0xb19982,
    )
  b.prop(hiti(0, 0.94, -1.45), 3.9, 0.09, 0.79, 0x68a8a6)
  for (const j of [-1, 0, 1]) {
    b.orb(hiti(j, 1.76, -1.82), 0.39, 0.46, 0.26, 0xbf9372)
    b.orb(hiti(j, 1.71, -1.66), 0.31, 0.36, 0.26, 0x736152)
    b.prop(hiti(j, 1.58, -1.47), 0.19, 0.11, 0.39, 0x966e43)
    for (const sign of [-1, 1])
      b.orb(hiti(j + sign * 0.13, 1.8, -1.43), 0.052, 0.052, 0.052, 0x432f22)
    b.drum(hiti(j, 1.26, -1.31), 0.031, 0.56, 0x9ccbca)
  }
  b.flush()
}
function mill(b: Builder, [x, n]: Point, a: number) {
  const at = local(x, b.ground(x, n), -n, a)
  const rear = (u: number, h: number, v: number) => at(u, h, v - 0.61)
  b.prop(at(0, 0.14, 0), 6.6, 0.28, 3.2, 0xa08971, a)
  for (const k of [-1, 1]) {
    b.prop(at(0, 3.12, k * 1.27), 6.7, 0.24, 0.24, wood, a)
    for (const i of [-1, 1])
      b.prop(at(i * 2.88, 1.65, k * 1.27), 0.25, 3, 0.25, wood, a)
    b.quad(
      'tile',
      0xedc79e,
      at(-3.54, 3.16, k * 1.96),
      at(3.54, 3.16, k * 1.96),
      at(3.54, 4.16, 0),
      at(-3.54, 4.16, 0),
      3,
      0.8,
    )
    b.prop(rear(-1.9, 1.47, k * 0.39), 0.28, 2.42, 0.28, mahogany, a)
  }
  b.prop(rear(-1.9, 2.5, 0), 0.5, 0.33, 1.23, wood, a)
  b.beam(rear(-2.43, 1.35, 0), rear(2.67, 1.98, 0), 0.48, 0x85502a)
  b.drum(rear(-0.86, 0.65, 0), 0.57, 0.8, 0x724223)
  b.drum(rear(-0.86, 1.19, 0), 0.43, 0.45, wood)
  for (let j = 0; j < 4; j++)
    b.drum(rear(2.24, 0.68 + 0.11 * j, 0), 0.41, 0.1, 0x655043)
  for (const j of [-1, 1]) {
    b.prop(rear(2.24, 0.56, j * 0.4), 0.09, 0.56, 0.09, wood, a)
    b.beam(rear(2.24, 0.8, j * 0.4), rear(2.24, 1.91, 0), 0.065, 0xe5c082)
  }
  for (let j = 0; j < 5; j++) {
    b.prop(rear(-0.86, 0.45 + 0.148 * j, 0), 1.07, 0.06, 1.07, 0x3b2419, a)
    b.drum(rear(-0.86, 1.19 + 0.03 * j, 0), 0.434, 0.019, 0xc79047)
  }
  // Timber handwheel and lower compression beam.
  b.beam(rear(-2.43, 0.68, 0), rear(1.87, 0.68, 0), 0.25, wood)
  const rim = (t: number) =>
    rear(2.23 + 0.46 * Math.cos(t), 1.65 + 0.46 * Math.sin(t), 0.46)
  for (let i = 0; i < 24; i++) {
    b.beam(rim((i * Math.PI) / 12), rim(((i + 1) * Math.PI) / 12), 0.078, wood)
    if (i % 4 === 0)
      b.beam(rear(2.23, 1.65, 0.46), rim((i * Math.PI) / 12), 0.046, wood)
  }
  b.beam(rear(2.23, 1.65, 0.56), rear(2.23, 1.65, -0.17), 0.16, mahogany)
  // The front bench shows the sequence from left to right. Keep the
  // older beam behind it so the two technologies are distinguishable.
  const iron = 0x38302c,
    vermilion = 0x9c3221
  for (const j of [-1, 0, 1]) {
    const u = -2.23 + 0.26 * j
    b.orb(at(u, 0.65, 0.51 + j * 0.39), 0.36, 0.44, 0.31, 0xdac69d)
    b.drum(at(u, 1.02, 0.51 + j * 0.39), 0.24, 0.12, 0xbca481)
    b.drum(at(u, 1.085, 0.51 + j * 0.39), 0.21, 0.048, 0x604321)
    for (let k = 1; k <= 24; k++) {
      const r = Math.sqrt(k) * 0.037
      b.orb(
        at(
          u + r * Math.cos(k * 2.4),
          1.12,
          0.51 + j * 0.39 + r * Math.sin(k * 2.4),
        ),
        0.024,
        0.021,
        0.024,
        k % 3 ? 0x412b19 : 0xa2712f,
      )
    }
  }
  // Fired brick hearth with an iron roasting pan and long stirring paddle.
  for (let i = 0; i < 5; i++)
    for (let k = -1; k <= 1; k++) {
      if (!k && i < 3) continue
      b.prop(
        at(-1.02 + k * 0.33, 0.35 + i * 0.13, 0.87),
        0.32,
        0.121,
        0.81,
        (i + k) % 2 ? 0x9a4d32 : 0xad6547,
        a,
      )
    }
  b.prop(at(-1.02, 0.49, 0.96), 0.35, 0.38, 0.32, iron, a)
  for (let i = -1; i <= 1; i++)
    b.orb(at(-1.02 + i * 0.086, 0.38, 1.15), 0.05, 0.04, 0.11, 0xdf6c26)
  b.drum(at(-1.02, 0.98, 0.87), 0.52, 0.16, iron)
  b.drum(at(-1.02, 1.066, 0.87), 0.47, 0.02, 0x6c421a)
  b.beam(at(-1.25, 1.09, 0.88), at(-0.59, 1.63, 1.16), 0.053, wood)
  // Red mechanical expeller and feed hopper, after the 2014 mill photos.
  for (const u of [0.03, 1.11]) {
    b.prop(at(u, 0.89, 0.88), 0.16, 1.21, 0.58, vermilion, a)
    b.prop(at(u, 0.36, 0.88), 0.32, 0.13, 0.74, iron, a)
  }
  for (const h of [0.64, 1.28])
    b.prop(at(0.57, h, 0.88), 1.4, 0.13, 0.62, vermilion, a)
  for (let i = 0; i < 11; i++) {
    b.prop(at(0.14 + i * 0.087, 0.96, 0.94), 0.069, 0.52, 0.43, iron, a)
    b.orb(at(0.14 + i * 0.087, 1.22, 1.18), 0.025, 0.026, 0.025, 0xc4ab86)
  }
  for (let j = 0; j < 7; j++)
    b.drum(at(0.28, 1.36 + j * 0.085, 0.86), 0.13 + 0.033 * j, 0.092, vermilion)
  b.drum(at(0.28, 1.915, 0.86), 0.31, 0.021, iron)
  b.beam(at(0.72, 0.66, 1.18), at(1.39, 0.59, 1.38), 0.066, 0xaf8e51)
  b.drum(at(1.4, 0.41, 1.36), 0.21, 0.26, bronze)
  b.drum(at(1.4, 0.545, 1.36), 0.185, 0.017, 0xe3a126)
  b.drum(at(1.39, 0.568, 1.38), 0.012, 0.061, 0xe8a52a)
  for (const k of [-2, -1, 0]) {
    b.orb(at(k * 0.73, 0.55, -0.96), 0.29, 0.37, 0.29, bronze)
    b.drum(at(k * 0.73, 0.91, -0.96), 0.19, 0.08, gold)
    b.drum(at(k * 0.73, 0.96, -0.96), 0.139, 0.026, 0x824215)
    b.drum(at(k * 0.73, 0.62, -0.96), 0.295, 0.056, 0xc08227)
  }
}

// The chaitya faces down Thalachhi Marg. Heights are interpreted from
// the relative sizes of the white drum, entrance and masonry courses.
function chaitya(b: Builder) {
  const { x, n, angle: a } = shrineSite
  const at = local(x, b.ground(x, n), -n, a)
  const lime = 0xfff7e7,
    vermilion = 0xac4232,
    sandstone = 0xb89b83,
    basalt = 0x57423a
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
  ) => b.prop(at(x, y, z), w, h, d, color, a)
  const course = (
    y: number,
    w: number,
    d: number,
    h: number,
    color: number,
    z = 0,
  ) => box(0, y, z, w, h, d, color)
  for (const [y, w, d, h, color] of [
    [0.12, 3.68, 4.14, 0.28, sandstone],
    [0.32, 3.58, 4, 0.18, lime],
    [0.62, 3.48, 3.92, 0.46, vermilion],
    [0.87, 3.58, 4, 0.09, 0xc7664f],
    [1, 3.79, 4.18, 0.18, 0xa58e80],
  ])
    course(y, w, d, h, color)
  const z = -0.29
  for (let j = 0; j < 4; j++) {
    const w = 2.72 - j * 0.36,
      y = 1.09 + j * 0.32
    course(y + 0.12, w, w, 0.25, j % 2 ? 0xb74636 : 0x963727, z)
    course(y + 0.24, w + 0.04, w + 0.04, 0.08, 0xd2755b, z)
    course(y + 0.3, w - 0.12, w - 0.12, 0.07, 0x8a3125, z)
  }
  // Rounded plaster shoulder, modelled as a surface of revolution.
  const profile = [
    [2.36, 0.75],
    [2.41, 0.79],
    [2.72, 0.81],
    [2.89, 0.78],
    [3.03, 0.68],
    [3.13, 0.48],
    [3.19, 0.28],
    [3.2, 0],
  ]
  function ring(i: number, j: number) {
    const [y, r] = profile[j],
      t = (i * Math.PI) / 16
    return at(r * Math.sin(t), y, z + r * Math.cos(t))
  }
  for (let j = 0; j < profile.length - 1; j++)
    for (let i = 0; i < 32; i++)
      b.quad(
        'plain',
        lime,
        ring(i, j),
        ring(i + 1, j),
        ring(i + 1, j + 1),
        ring(i, j + 1),
      )
  course(3.26, 0.57, 0.57, 0.26, lime, z)
  course(3.43, 0.86, 0.86, 0.11, gold, z)
  course(3.61, 0.61, 0.61, 0.28, 0x315471, z)
  for (let i = 0; i < 4; i++) {
    const side = local(...at(0, 0, z), a + (i * Math.PI) / 2)
    for (const sign of [-1, 1]) {
      b.beam(side(0, 3.87, 0.32), side(sign * 0.31, 3.5, 0.32), 0.055, gold)
      b.orb(side(sign * 0.108, 3.6, 0.315), 0.075, 0.037, 0.028, lime)
      b.orb(side(sign * 0.106, 3.6, 0.339), 0.023, 0.026, 0.017, mahogany)
    }
  }
  for (let j = 0; j < 7; j++) {
    b.drum(at(0, 3.79 + j * 0.092, z), 0.3 - j * 0.029, 0.1, bronze)
    b.drum(at(0, 3.825 + j * 0.092, z), 0.316 - j * 0.029, 0.048, gold)
  }
  b.drum(at(0, 4.5, z), 0.14, 0.29, gold, true)
  // Projecting, pointed niche with a stepped dark archivolt.
  course(1.64, 1.56, 1.35, 1.12, lime, 1.1)
  course(1.59, 1.03, 0.18, 1.05, 0x301f1a, 1.78)
  course(1.18, 1.15, 0.44, 0.16, basalt, 1.83)
  b.orb(at(0, 1.48, 1.92), 0.2, 0.23, 0.12, 0x873526)
  b.orb(at(0, 1.77, 1.91), 0.13, 0.14, 0.11, bronze)
  for (const s of [-1, 1]) {
    box(s * 0.67, 1.62, 1.73, 0.27, 1.1, 0.23, lime)
    box(s * 0.52, 1.66, 1.88, 0.115, 1, 0.14, basalt)
    box(s * 0.62, 2.13, 1.8, 0.46, 0.12, 0.38, sandstone)
    const arch = [
      [0.86, 2.18],
      [0.73, 2.4],
      [0.39, 2.77],
      [0, 3.17],
    ]
    for (let i = 1; i < arch.length; i++) {
      const [u, h] = arch[i - 1],
        [v, k] = arch[i]
      b.quad(
        'plain',
        lime,
        at(s * u, h, 1.9),
        at(s * v, k, 1.9),
        at(s * v, k, 0.4),
        at(s * u, h, 0.4),
      )
      b.quad(
        'plain',
        basalt,
        at(s * u, h, 1.9),
        at(s * v, k, 1.9),
        at(0, k, 1.9),
        at(0, h, 1.9),
      )
      b.beam(at(s * u, h, 1.92), at(s * v, k, 1.92), 0.14, lime)
      b.beam(
        at(s * u * 0.66, h * 0.78 + 0.46, 1.97),
        at(s * v * 0.66, k * 0.78 + 0.46, 1.97),
        0.08,
        sandstone,
      )
    }
    // Side votive niches and paired stone guardians.
    box(s * 1.2, 1.62, z, 0.43, 1.04, 0.56, lime)
    box(s * 1.43, 1.52, z, 0.08, 0.55, 0.33, basalt)
    b.drum(at(s * 1.22, 2.23, z), 0.41, 0.33, lime, true)
    const u = s * 1.38
    box(u, 0.17, 2.51, 0.65, 0.34, 0.74, sandstone)
    b.orb(at(u, 0.58, 2.51), 0.22, 0.34, 0.29, basalt)
    b.orb(at(u, 0.93, 2.6), 0.24, 0.24, 0.23, basalt)
    b.orb(at(u, 0.9, 2.78), 0.16, 0.1, 0.11, 0x927569)
    for (const side of [-1, 1]) {
      b.orb(at(u + side * 0.13, 0.46, 2.72), 0.08, 0.16, 0.13, basalt)
      b.orb(at(u + side * 0.16, 1.1, 2.6), 0.07, 0.1, 0.065, basalt)
    }
  }
  for (const [i, r] of [0.64, 0.56, 0.49, 0.42].entries())
    b.drum(
      at(0, 0.11 + i * 0.14, 3.32),
      r,
      0.16,
      i === 3 ? vermilion : sandstone,
    )
}
