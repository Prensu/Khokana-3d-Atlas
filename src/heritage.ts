import { Builder, local, wood, mahogany, gold, type XYZ } from './mesh'
import { places, type Point } from './data'
const red = 0xb42918,
  bone = 0xf9dab0,
  bronze = 0xc5812c

export function heritage(b: Builder) {
  const [x, n] = places[0].at,
    a = 0.49
  const at = local(x, 0, -n, a)
  for (let j = 0; j < 4; j++) {
    b.prop(
      at(0, 0.11 + j * 0.21, 0),
      9.9 - j * 0.46,
      0.22,
      9.9 - j * 0.46,
      j % 2 ? 0x957769 : 0xb6987d,
      a,
    )
  }
  // Chwe Lachi shrine. Flared timber lattice on all four sides of the lower tier.
  for (const [tier, y, w, h, e, rise, cap] of [
    [0, 0.84, 7.65, 4.7, 6.05, 1.92, 2.9],
    [1, 7.46, 5.45, 2.45, 5.0, 1.81, 1.9],
    [2, 11.72, 3.55, 1.83, 3.48, 1.42, 0.58],
  ]) {
    const half = w / 2,
      roof = y + h
    b.prop(at(0, roof - 0.14, 0), e * 2 - 0.2, 0.26, e * 2 - 0.2, mahogany, a)
    for (let j = 0; j < 4; j++) {
      const angle = a + (j * Math.PI) / 2,
        side = local(x, y, -n, angle)
      const bar = (
        height: number,
        d: number,
        len: number,
        size: number,
        depth: number,
        color: number,
      ) => b.prop(side(0, height, d), len, size, depth, color, angle)
      const face = (
        x1: number,
        x2: number,
        y1: number,
        y2: number,
        d: number,
        d2: number,
        m: 'screen' | 'brick',
        color: number,
        repeat: number,
      ) =>
        b.quad(
          m,
          color,
          side(x1, y1, d),
          side(x2, y1, d),
          side(x2, y2, d2),
          side(x1, y2, d2),
          repeat,
          (y2 - y1) / 1.7,
        )
      face(-half, half, 0, h, half, half, 'brick', 0xe47f57, w / 3)
      if (!tier) {
        face(
          -half,
          half,
          0,
          2.36,
          half + 0.03,
          half + 0.03,
          'screen',
          0x85523a,
          5,
        )
        face(
          -half,
          half,
          2.38,
          3,
          half + 0.04,
          half + 0.04,
          'brick',
          0x743a2b,
          3,
        )
        const step = w / 6
        for (let k = -3; k <= 3; k++) {
          const p = k * step
          b.prop(side(p, 1.18, half + 0.085), 0.17, 2.36, 0.22, wood, angle)
          for (const y of [0.2, 2.12, 2.31])
            b.prop(side(p, y, half + 0.1), 0.23, 0.09, 0.27, bronze, angle)
        }
        for (const k of [-1, 1]) {
          b.prop(
            side(k * 0.52, 1.04, half + 0.18),
            1.02,
            2.08,
            0.17,
            mahogany,
            angle,
          )
          for (let i = 1; i <= 6; i++)
            b.prop(
              side(k * i * 0.15, 1, half + 0.27),
              0.025,
              1.93,
              0.023,
              wood,
              angle,
            )
          b.orb(side(k * 0.14, 1.04, half + 0.32), 0.065, 0.065, 0.065, gold)
        }
        for (let k = -4; k <= 4; k++)
          b.drum(
            side(k * 0.18, 2.28 + 0.32 * Math.cos(k * 0.39), half + 0.23),
            0.11,
            0.24,
            bronze,
            true,
          )
        bar(2.8, half + 0.17, w + 0.38, 0.42, 0.28, wood)
        const incline = 1.02
        for (let k = -4; k < 4; k++) {
          const l = k / 4,
            r = l + 0.25
          b.quad(
            'screen',
            0xffd5a1,
            side(l * half, 2.92, half),
            side(r * half, 2.92, half),
            side(r * (half + incline), h - 0.21, half + incline),
            side(l * (half + incline), h - 0.21, half + incline),
            0.8,
            1,
          )
          b.beam(
            side(l * half, 2.86, half + 0.04),
            side(l * (half + incline), h - 0.14, half + incline + 0.04),
            0.115,
            wood,
          )
        }
        bar(2.97, half + 0.08, w + 0.2, 0.12, 0.16, 0xb86837)
      } else {
        for (const y of [0.12, 0.28])
          bar(y, half + 0.04, w + 0.25, 0.13, 0.23, y < 0.2 ? bone : wood)
        for (let k = -1; k <= 1; k++) {
          b.prop(
            side(k * 0.55, h * 0.46, half + 0.06),
            0.53,
            h * 0.49,
            0.14,
            mahogany,
            angle,
          )
          b.prop(
            side(k * 0.55, h * 0.46, half + 0.14),
            0.41,
            h * 0.41,
            0.04,
            0x211612,
            angle,
          )
        }
        bar(h * 0.72, half + 0.12, 2.02, 0.12, 0.22, wood)
        for (const k of [-1, 1])
          b.orb(
            side(k * half * 0.77, h * 0.5, half + 0.03),
            0.095,
            0.18,
            0.095,
            bone,
          )
      }
      // Projecting struts, rafters, cloth fringe and small brass pendants.
      for (let k = -4; k <= 4; k++) {
        const t = k / 4
        if (tier)
          b.beam(
            side(t * half, h * 0.28, half + 0.04),
            side(t * (e - 0.44), h - 0.23, e - 0.44),
            0.135,
            mahogany,
          )
        b.beam(
          side(t * half, h - 0.26, half),
          side(t * e, h - 0.23, e),
          0.13,
          wood,
        )
        if (k < 4) {
          b.drum(side(t * e, h - 0.52, e - 0.09), 0.08, 0.17, gold, true)
          b.orb(side(t * e, h - 0.6, e - 0.09), 0.042, 0.05, 0.042, bronze)
        }
      }
      const layers = [
        [e, 0],
        [e - 0.26, 0.07],
        [cap + (e - cap) * 0.55, rise * 0.31],
        [cap, rise],
      ]
      const edge = (layer: number, t: number) => {
        const [radius, up] = layers[layer]
        return side(
          t * radius,
          h + up + Math.pow(Math.abs(t), 7) * 0.3 * (1 - layer / 3),
          radius,
        )
      }
      for (let k = -8; k < 8; k++) {
        const f = k / 8,
          g = f + 0.125
        for (let l = 0; l < 3; l++) {
          b.quad(
            'tile',
            tier === 2 ? 0xb2a097 : 0xe3c09c,
            edge(l, f),
            edge(l, g),
            edge(l + 1, g),
            edge(l + 1, f),
            e / 15,
            (layers[l][0] - layers[l + 1][0]) / 2.1,
          )
          b.beam(edge(l, -1), edge(l + 1, -1), 0.15, 0x77503b)
        }
        const m = edge(0, f),
          o = edge(0, g)
        b.beam(m, o, 0.13, bronze)
        const low = (p: XYZ, h: number): XYZ => [p[0], p[1] - h, p[2]]
        b.quad(
          'plain',
          k % 2 ? 0xb32318 : 0xce3820,
          m,
          o,
          low(o, 0.38),
          low(m, 0.38),
        )
        b.beam(low(m, 0.38), low(o, 0.38), 0.032, gold)
      }
      const corner = edge(0, 1)
      b.drum([corner[0], corner[1] + 0.17, corner[2]], 0.115, 0.41, gold, true)
    }
  }
  b.prop(at(0, 15, 0), 1.33, 0.19, 1.33, mahogany, a)
  b.drum(at(0, 15.26, 0), 0.55, 0.4, bronze)
  for (let k = 0; k < 6; k++)
    b.drum(at(0, 15.49 + 0.15 * k, 0), 0.48 - 0.059 * k, 0.165, gold)
  b.orb(at(0, 16.47, 0), 0.25, 0.29, 0.25, gold)
  b.drum(at(0, 16.92, 0), 0.13, 0.7, gold, true)
  for (let i = 0; i < 3; i++)
    b.prop(at(0, 15.28 + i * 0.11, 0), 1.2 - i * 0.2, 0.1, 0.98, red, a)
  // Small votive chaitya, lamps and a suspended festive pennant line.
  const chaitya = local(7.1, 0, -0.65, a)
  for (let i = 0; i < 4; i++)
    b.prop(
      chaitya(0, 0.15 + 0.26 * i, 0),
      2.7 - i * 0.33,
      0.28,
      2.7 - i * 0.33,
      i % 2 ? 0xb5805b : 0x897064,
      a,
    )
  b.orb(chaitya(0, 1.36, 0), 0.83, 0.77, 0.83, 0xeee2ca)
  b.prop(chaitya(0, 2.06, 0), 0.62, 0.33, 0.62, bone, a)
  for (let j = 0; j < 6; j++)
    b.drum(chaitya(0, 2.27 + j * 0.13, 0), 0.36 - j * 0.048, 0.12, gold)
  for (const v of [-1, 1]) {
    const p = local(-5.4 * v, 0, -4.4, a)
    b.drum(p(0, 1.31, 0), 0.085, 2.55, bronze)
    for (const h of [0.16, 2.2, 2.5]) b.drum(p(0, h, 0), 0.35, 0.17, gold)
    b.orb(p(0, 2.71, 0), 0.15, 0.24, 0.15, gold)
  }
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
  flags([-7, 5.52, -15.3], [1.7, 3.3, -15.8], true)
  flags([1.7, 3.3, -15.8], [23, 7.4, -10], true)
  flags([-10, 6, 2], [-4, 7, 14])
  mill(b, [16.2, -10.7], 0.44)
  mill(b, [-25, -8], 0.48)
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
  const [hx, hn] = places[5].at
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
    b.prop(at(-1.9, 1.47, k * 0.39), 0.28, 2.42, 0.28, mahogany, a)
  }
  b.prop(at(-1.9, 2.5, 0), 0.5, 0.33, 1.23, wood, a)
  b.beam(at(-2.43, 1.35, 0), at(2.67, 1.98, 0), 0.48, 0x85502a)
  b.drum(at(-0.86, 0.65, 0), 0.57, 0.8, 0x724223)
  b.drum(at(-0.86, 1.19, 0), 0.43, 0.45, wood)
  for (let j = 0; j < 4; j++)
    b.drum(at(2.24, 0.68 + 0.11 * j, 0), 0.41, 0.1, 0x655043)
  for (const j of [-1, 1]) {
    b.prop(at(2.24, 0.56, j * 0.4), 0.09, 0.56, 0.09, wood, a)
    b.beam(at(2.24, 0.8, j * 0.4), at(2.24, 1.91, 0), 0.065, 0xe5c082)
  }
  for (let j = 0; j < 5; j++) {
    b.prop(at(-0.86, 0.45 + 0.148 * j, 0), 1.07, 0.06, 1.07, 0x3b2419, a)
    b.drum(at(-0.86, 1.19 + 0.03 * j, 0), 0.434, 0.019, 0xc79047)
  }
  for (const k of [-2, -1, 0]) {
    b.orb(at(k * 0.73, 0.55, -0.96), 0.29, 0.37, 0.29, bronze)
    b.drum(at(k * 0.73, 0.91, -0.96), 0.19, 0.08, gold)
    b.drum(at(k * 0.73, 0.96, -0.96), 0.139, 0.026, 0x824215)
    b.drum(at(k * 0.73, 0.62, -0.96), 0.295, 0.056, 0xc08227)
  }
}
