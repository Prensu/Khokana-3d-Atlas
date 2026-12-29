import { local, type Builder } from '../engine/mesh'
import type { Point } from './data'

// Edge numbers refer to the supplied village.json rings. Only estimated
// buildings receive interpretive elevations. Keep survey tags and outlines.
type Elevation = {
  levels: number
  storey: number
  wall: number
  street: number[]
  roof: 'flat' | 'hipped' | 'gabled'
  finish: 'brick' | 'render' | 'shop' | 'carved' | 'balcony'
  bays: number
}
export const elevations: Record<number, Elevation> = {
  // South side of Thalachhi Marg, looking back from the chaitya
  1248231446: {
    levels: 3,
    storey: 2.78,
    wall: 0xe8ab9d,
    street: [0],
    roof: 'hipped',
    finish: 'carved',
    bays: 3,
  },
  1248231448: {
    levels: 4,
    storey: 2.89,
    wall: 0xffd1be,
    street: [0, 1],
    roof: 'flat',
    finish: 'brick',
    bays: 3,
  },
  1246877565: {
    levels: 3,
    storey: 3,
    wall: 0xe2a389,
    street: [1],
    roof: 'flat',
    finish: 'balcony',
    bays: 3,
  },
  452526988: {
    levels: 3,
    storey: 2.7,
    wall: 0xffb793,
    street: [3, 2],
    roof: 'gabled',
    finish: 'carved',
    bays: 2,
  },
  // The pale corner shop, the pond lane and the façades above the gallery
  428846637: {
    levels: 3,
    storey: 3.09,
    wall: 0xe3e2d6,
    street: [2, 3],
    roof: 'flat',
    finish: 'shop',
    bays: 3,
  },
  359250127: {
    levels: 4,
    storey: 2.84,
    wall: 0xd78970,
    street: [0],
    roof: 'flat',
    finish: 'balcony',
    bays: 4,
  },
  359250128: {
    levels: 3,
    storey: 2.94,
    wall: 0xbdd0ba,
    street: [2, 3],
    roof: 'flat',
    finish: 'render',
    bays: 2,
  },
  359250124: {
    levels: 3,
    storey: 2.85,
    wall: 0xffd0ad,
    street: [1, 2],
    roof: 'flat',
    finish: 'brick',
    bays: 4,
  },
  359250125: {
    levels: 4,
    storey: 2.92,
    wall: 0xbe7461,
    street: [2],
    roof: 'flat',
    finish: 'render',
    bays: 2,
  },
  452527056: {
    levels: 3,
    storey: 2.82,
    wall: 0xf9aca0,
    street: [3, 0],
    roof: 'hipped',
    finish: 'brick',
    bays: 3,
  },
  // The narrowing streets to the west
  359250111: {
    levels: 3,
    storey: 2.7,
    wall: 0xe0b5a7,
    street: [3, 4],
    roof: 'hipped',
    finish: 'carved',
    bays: 3,
  },
  359250112: {
    levels: 3,
    storey: 2.76,
    wall: 0xf59979,
    street: [2],
    roof: 'gabled',
    finish: 'brick',
    bays: 3,
  },
  359250121: {
    levels: 3,
    storey: 2.95,
    wall: 0xe1c7a3,
    street: [4, 5],
    roof: 'flat',
    finish: 'render',
    bays: 3,
  },
  359250122: {
    levels: 4,
    storey: 2.74,
    wall: 0xbdd1b9,
    street: [2],
    roof: 'flat',
    finish: 'balcony',
    bays: 2,
  },
  385613617: {
    levels: 3,
    storey: 2.85,
    wall: 0xffd7c7,
    street: [0, 1],
    roof: 'flat',
    finish: 'brick',
    bays: 2,
  },
}
const teak = 0x583426,
  ebony = 0x37201b,
  trim = 0x75462f,
  sill = 0xad9280

// Work out the outside of a particular wall independently of ring winding.
export function frontage(
  b: Builder,
  style: Elevation,
  edge: number,
  id: number,
  origin: Point,
  end: Point,
  center: Point,
  base: number,
  h: number,
) {
  let [x, n] = origin,
    [u, v] = end
  if ((center[0] - x) * (v - n) - (center[1] - n) * (u - x) > 0) {
    ;[x, n] = end
    ;[u, v] = origin
  }
  const angle = Math.atan2(v - n, u - x),
    at = local(x, base, -n, angle),
    len = Math.hypot(x - u, n - v)
  const { levels, finish, wall } = style
  const front = style.street.indexOf(edge),
    plaster = ['render', 'shop', 'balcony'].includes(finish)
  const ground = (s: number) => {
    const [x, , z] = at(s, 0, 0)
    return b.ground(x, -z) - base
  }
  const box = (
    s: number,
    y: number,
    z: number,
    w: number,
    ht: number,
    d: number,
    color: number,
  ) => b.prop(at(s, y, z), w, ht, d, color, angle)
  function face(
    mat: 'brick' | 'render' | 'screen' | 'shutter' | 'sign' | 'stone' | 'plain',
    color: number,
    s: number,
    y: number,
    z: number,
    w: number,
    ht: number,
    rx = 1,
    ry = 1,
  ) {
    b.quad(
      mat,
      color,
      at(s - w / 2, y, z),
      at(s + w / 2, y, z),
      at(s + w / 2, y + ht, z),
      at(s - w / 2, y + ht, z),
      rx,
      ry,
    )
  }
  const half = len / 2,
    step = h / levels
  face('stone', 0x947b6a, half, -0.48, 0, len, 0.75, len / 4, 0.22)
  face(
    plaster ? 'render' : 'brick',
    wall,
    half,
    0.27,
    0,
    len,
    h - 0.27,
    len / 3.65,
    (h - 0.27) / 3.1,
  )
  if (front < 0 || len < 2.1) {
    // Plain party walls and occasional high vents.
    if (len > 5) {
      for (let i = 1; i < levels; i++)
        face(
          'screen',
          0x96776b,
          half,
          i * step + 1.47,
          0.014,
          1.21,
          0.54,
          0.83,
          0.36,
        )
    }
    return
  }
  const bays = front === 0 ? style.bays : Math.max(2, Math.round(len / 3.1))
  const spacing = len / bays,
    frame = plaster ? 0x854839 : teak
  const shop = finish === 'shop' || finish === 'balcony'
  // Sloping stone verge and dark drain, broken into individual covers.
  const count = Math.ceil(len / 0.76)
  for (let j = 0; j < count; j++) {
    const x = (len * (j + 0.5)) / count,
      y = ground(x)
    box(
      x,
      y + 0.055,
      0.33,
      len / count - 0.011,
      0.12,
      0.65,
      j % 4 === 0 ? 0xa89986 : 0xb9a795,
    )
    box(x, y + 0.055, 0.76, len / count, 0.045, 0.218, 0x594a42)
    box(x, y + 0.074, 0.9, len / count - 0.012, 0.075, 0.105, 0x9d8877)
    if (j % 4 === 1)
      for (let m = 0; m < 7; m++)
        box(
          x + ((m - 3) * len) / count / 7,
          y + 0.097,
          0.758,
          0.052,
          0.035,
          0.22,
          0x77685f,
        )
  }
  for (let floor = 0; floor < levels; floor++) {
    const y = step * floor,
      nearTop = floor === levels - 1
    const balcony =
      (finish === 'balcony' && floor === 1) ||
      (finish === 'shop' && floor === 2 && front === 0)
    const band = plaster ? 0xe5d4bd : finish === 'carved' ? ebony : 0x9b6c55
    box(
      half,
      y + step - 0.11,
      0.047,
      len + 0.06,
      plaster ? 0.18 : 0.106,
      0.19,
      band,
    )
    if (!plaster) box(half, y + step - 0.23, 0.042, len, 0.043, 0.16, trim)
    if (balcony) {
      box(half, y + 0.03, 0.45, len - 0.3, 0.19, 1.02, 0xd4bb9f)
      for (const height of [0.21, 0.89, 1.05])
        box(half, y + height, 0.895, len - 0.44, 0.048, 0.05, ebony)
      for (let j = 0.23; j < len - 0.2; j += 0.17)
        box(j, y + 0.57, 0.895, 0.028, 0.94, 0.032, 0x463b37)
      for (const end of [0.22, len - 0.22])
        box(end, y + 0.57, 0.49, 0.054, 0.99, 0.85, 0x8e5140)
    }
    for (let k = 0; k < bays; k++) {
      const mid = (k + 0.5) * spacing,
        g = ground(mid)
      if (!floor && shop) {
        const sw = spacing * 0.87
        face(
          'shutter',
          k % 2 ? 0xb4a28f : 0xa6b7b2,
          mid,
          0.23,
          0.052,
          sw,
          2.21,
          1,
          1,
        )
        for (const sign of [-1, 1])
          box(mid + (sign * sw) / 2, 1.36, 0.086, 0.115, 2.4, 0.19, 0x736257)
        box(mid, 0.205, 0.33, sw + 0.14, 0.15, 0.61, sill)
        box(mid, 0.315, 0.125, sw, 0.082, 0.084, ebony)
        continue
      }
      const door =
        !floor && (finish === 'carved' || k === (id % 2 ? 0 : bays - 1))
      if (door) {
        const w = Math.min(spacing * 0.84, finish === 'carved' ? 2.24 : 1.49)
        box(mid, 0.196, 0.43, w + 0.38, 0.294, 0.72, 0x9c8170)
        box(mid, g + 0.129, 0.87, w + 0.54, 0.11, 0.35, 0xc3afa0)
        box(mid, 1.32, 0.033, w, 2.15, 0.1, ebony)
        for (let i = 0; i < 8; i++)
          box(
            mid + w * ((i + 0.5) / 8 - 0.5),
            1.34,
            0.102,
            w / 8 - 0.013,
            2.03,
            0.062,
            i % 3 ? teak : 0x4b2c23,
          )
        for (const sign of [-1, 1]) {
          box(mid + (sign * w) / 2, 1.36, 0.15, 0.14, 2.22, 0.18, ebony)
          b.orb(
            at(mid + sign * 0.088, 1.28, 0.196),
            0.045,
            0.055,
            0.052,
            0xb68654,
          )
        }
        for (const y of [0.54, 1.57, 2.31])
          box(mid, y, 0.16, w + 0.13, 0.088, 0.094, trim)
        face('screen', 0xe4b198, mid, 1.8, 0.18, w - 0.12, 0.37, w / 1.6, 0.27)
        box(mid, 2.45, 0.134, w + 0.42, 0.14, 0.38, ebony)
        continue
      }
      const ornate = finish === 'carved' && nearTop
      const w = Math.min(
        spacing * (ornate ? 0.91 : plaster ? 0.6 : 0.5),
        ornate ? 2.78 : 1.89,
      )
      const bottom = y + (balcony ? 0.32 : ornate ? 0.56 : 0.87),
        ht = y + step - 0.48 - bottom
      const z = ornate ? 0.35 : 0.1
      box(mid, bottom + ht / 2, z * 0.5, w + 0.13, ht + 0.16, z + 0.04, ebony)
      if (plaster || (finish === 'brick' && floor === 1)) {
        for (let j = 0; j < 3; j++) {
          const mx = mid + ((j - 1) * w) / 3
          box(
            mx,
            bottom + ht / 2,
            z + 0.03,
            w / 3 - 0.062,
            ht - 0.088,
            0.042,
            [0x394446, 0x584c47, 0x35434a, 0x665950][(id + floor + j + k) % 4],
          )
        }
        box(mid, bottom + ht * 0.72, z + 0.058, w, 0.053, 0.06, frame)
      } else {
        face(
          'screen',
          0xe4c4a5,
          mid,
          bottom,
          z + 0.036,
          w,
          ht,
          w / 1.62,
          ht / 1.54,
        )
        for (let j = 1; j < 3; j++)
          box(
            mid + w * (j / 3 - 0.5),
            bottom + ht / 2,
            z + 0.064,
            0.095,
            ht,
            0.112,
            frame,
          )
      }
      for (const sign of [-1, 1])
        box(
          mid + (sign * w) / 2,
          bottom + ht / 2,
          z + 0.056,
          0.095,
          ht + 0.1,
          0.13,
          frame,
        )
      for (const dy of [0, ht])
        box(mid, bottom + dy, z + 0.03, w + 0.33, 0.115, 0.32, frame)
      if (ornate) {
        for (const dy of [-0.12, ht + 0.1])
          box(mid, bottom + dy, z + 0.08, w + 0.45, 0.08, 0.4, trim)
        for (const sign of [-1, 1])
          b.beam(
            at(mid + sign * w * 0.34, bottom - 0.49, 0.04),
            at(mid + sign * w * 0.34, bottom - 0.13, z + 0.16),
            0.115,
            teak,
          )
        for (let j = 0; j < 12; j++)
          box(
            mid + ((j + 0.5) / 12 - 0.5) * w,
            bottom - 0.06,
            z + 0.247,
            0.05,
            0.056,
            0.08,
            0xad7555,
          )
      }
    }
    if (!floor && shop) {
      if (finish === 'shop' && front === 0)
        face('sign', 0xffffff, half, 2.38, 0.215, len - 0.25, 0.58)
      else box(half, 2.59, 0.21, len - 0.25, 0.36, 0.2, 0x38665e)
      box(half, 2.94, 0.27, len, 0.085, 0.7, 0x61564d)
    }
  }
  // Downpipe, timber eave brackets and projecting rain hood on the red house.
  if (finish === 'carved') {
    for (let j = 0.19; j < len - 0.12; j += 0.42)
      box(j, h - 0.17, 0.28, 0.082, 0.12, 0.57, teak)
    if (id === 1248231446) {
      b.quad(
        'tile',
        0xa49287,
        at(0, 2.56, 0.89),
        at(len, 2.56, 0.89),
        at(len, 2.93, 0.03),
        at(0, 2.93, 0.03),
        len / 2.45,
        0.5,
      )
      box(half, 2.52, 0.85, len, 0.093, 0.12, ebony)
      for (let j = 0.34; j < len; j += 1.34)
        b.beam(at(j, 2.17, 0.09), at(j, 2.53, 0.79), 0.075, teak)
    }
  }
  box(0.19, h * 0.5, 0.12, 0.076, h, 0.09, 0x71675f)
  for (let y = 1; y < h; y += 2) box(0.19, y, 0.12, 0.14, 0.06, 0.13, 0x544238)
}
