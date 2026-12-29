import * as T from 'three'
import { random } from '../world/data'
import { dharaSite, dharaScale as scale } from '../world/layout'
import { Builder, local, type XYZ } from '../engine/mesh'
import { stonework } from './hitiStone'

// Local +Z points toward the pond falcha. Setbacks estimated from the supplied
// side and frontal photographs. The floor and the outlet stay clear of props.
export function dhungedhara(b: Builder) {
  const { x, n, angle } = dharaSite
  const w = dharaSite.w / scale,
    d = dharaSite.d / scale
  const ground = b.ground(x, n),
    frame = local(x, ground, -n, angle)
  const at = (u: number, y: number, z: number) =>
    frame(u * scale, y * scale, z * scale)
  const { block, oval, line, add, finish } = stonework()
  const rng = random(392)
  const pick = (colors: number[]) => colors[Math.floor(rng() * colors.length)]
  const clay = [
    0xc77b62, 0xd28b71, 0xbd725e, 0xb86955, 0xdf9679, 0xb47566, 0xce856d,
  ]
  const wet = [0x674f44, 0x57483e, 0x565842, 0x67574c, 0x745546]
  const ash = 0x706959,
    basalt = 0x474942,
    shadow = 0x292921
  // Structural backing also supplies the camera clearance bounds.
  b.prop(
    at(0, 1.15, -0.689),
    w * 2 * scale,
    2.3 * scale,
    0.2 * scale,
    0x693d33,
    angle,
  )
  for (const s of [-1, 1])
    b.prop(
      at(s * (w - 0.29), 1.095, 0.1),
      0.56 * scale,
      2.19 * scale,
      1.36 * scale,
      0x573830,
      angle,
    )
  block([0, 1.36, -0.55], [0.49, 1.45, 0.12], 0x201e1c)
  // Vary the brick joints and darken the courses near the wet floor.
  for (const s of [-1, 1]) {
    for (const [lo, hi, face, rows] of [
      [0, 0.84, -0.29, 24],
      [0.84, 1.18, 0.024, 24],
      [1.18, 1.52, 0.36, 23],
      [1.52, w, d, 23],
    ]) {
      const step = 0.096
      for (let i = 0; i < rows; i++) {
        const y = (i + 0.5) * step
        const start =
          lo || (i < 10 ? 0 : Math.min(0.19, Math.max(0, (20 - i) * 0.048)))
        let a = start
        while (a < hi - 0.001) {
          let end =
            a + (a === start && i % 2 ? 0.125 : 0.242) + 0.019 * (rng() - 0.5)
          if (end > hi - 0.064) end = hi
          const u = (s * (a + end)) / 2
          const moisture = Math.max(
            0,
            Math.min(
              1,
              (0.54 + 0.23 * Math.cos(u * 3) + 0.26 * rng() - y) * 2.8,
            ),
          )
          const tint = new T.Color(pick(clay)).lerp(
            new T.Color(pick(wet)),
            moisture,
          )
          // Deep creases below the carved belt and in the inside corners.
          tint.multiplyScalar((i === 9 ? 0.54 : 1) * (a === start ? 0.85 : 1))
          const z = face + 0.014 * rng()
          block(
            [u, y + (rng() - 0.5) * 0.003, (z - 0.59) / 2],
            [end - a - 0.004, step - 0.004, z + 0.59],
            tint.getHex(),
            (rng() - 0.5) * 0.022,
          )
          a = end
        }
      }
      block(
        [(s * (lo + hi)) / 2, rows * step + 0.026, (face - d) / 2],
        [hi - lo + 0.015, 0.052, face + d + 0.03],
        0xc2836b,
      )
    }
  }
  b.quad(
    'brick',
    0xd7bbaa,
    at(w, 0, -d - 0.003),
    at(-w, 0, -d - 0.003),
    at(-w, 2.3, -d - 0.003),
    at(w, 2.3, -d - 0.003),
    1.18,
    0.76,
  )

  // Naga band. Work along each face in turn, following the stepped wall.
  function band(u: number, z: number, length: number, turn: boolean) {
    const p = (t: number, h: number, v: number): XYZ =>
      turn ? [u - Math.sign(u) * v, h, z + t] : [u + t, h, z + v]
    const count = Math.round(length / 0.147)
    block(
      p(length / 2, 1.118, 0.026),
      turn ? [0.073, 0.284, length] : [length, 0.284, 0.073],
      0x704536,
    )
    for (const h of [1.056, 1.18])
      line([p(0, h, 0.063), p(length, h, 0.063)], 0.015, 0xad7957, 2)
    for (let j = 0; j < count; j++) {
      const m = ((j + 0.5) * length) / count
      for (const sign of [-1, 1]) {
        const y = 1.118 + sign * 0.061
        const leaf = (a: number, h: number, v: number) =>
          p(m + a, y + sign * h, v)
        line(
          [
            leaf(-0.06, 0.006, 0.064),
            leaf(-0.046, 0.045, 0.078),
            leaf(0, 0.081, 0.084),
            leaf(0.046, 0.045, 0.078),
            leaf(0.06, 0.006, 0.064),
          ],
          0.017,
          0xe7b790,
          8,
        )
        oval(leaf(0, 0.032, 0.079), [0.024, 0.036, 0.024], 0xc68b62)
        for (const side of [-1, 1])
          line(
            [
              leaf(0, 0.005, 0.103),
              leaf(side * 0.024, 0.024, 0.099),
              leaf(side * 0.014, 0.042, 0.095),
            ],
            0.008,
            0xffc799,
            4,
          )
      }
    }
    // Two intertwining coils with a fine carved ridge on each strand.
    for (const phase of [0, Math.PI]) {
      const coil: XYZ[] = [],
        ridge: XYZ[] = []
      for (let k = 0; k <= count * 6; k++) {
        const t = k / (count * 6),
          a = t * count * Math.PI + phase
        coil.push(
          p(
            t * length,
            1.118 + 0.028 * Math.sin(a),
            0.099 + 0.029 * Math.cos(a),
          ),
        )
        ridge.push(
          p(
            t * length,
            1.118 + 0.038 * Math.sin(a),
            0.119 + 0.042 * Math.cos(a),
          ),
        )
      }
      line(coil, 0.034, 0xa4866b, count * 7)
      line(ridge, 0.006, 0xe4bc93, count * 7)
    }
  }
  for (const s of [-1, 1]) {
    for (const [lo, hi, z, prev] of [
      [0.32, 0.84, -0.29, -0.29],
      [0.84, 1.18, 0.024, -0.29],
      [1.18, 1.52, 0.36, 0.024],
      [1.52, w, d, 0.36],
    ]) {
      band(s > 0 ? lo : -hi, z, hi - lo, false)
      if (z > prev) {
        band(s * lo, prev, z - prev, true)
        // Fold the braid over the exposed corner of each stepped pier.
        for (const h of [1.064, 1.116, 1.17])
          line(
            [
              [s * lo, h, z + 0.095],
              [s * (lo - 0.073), h, z + 0.074],
              [s * (lo - 0.095), h, z],
            ],
            h === 1.116 ? 0.041 : 0.015,
            0xb39472,
          )
      }
    }
    block([s * 0.118, 1.73, -0.341], [0.076, 0.454, 0.145], 0xa6604a, s * 0.456)
    const u = s * 0.274
    block([u, 1.285, -0.264], [0.162, 0.4, 0.08], 0x976652)
    oval([u, 1.39, -0.194], [0.088, 0.125, 0.071], 0xca9271)
    oval([u, 1.385, -0.157], [0.067, 0.098, 0.05], 0x664738)
    line(
      [
        [u, 1.1, -0.119],
        [u, 1.27, -0.143],
        [u, 1.39, -0.126],
        [u, 1.407, -0.08],
      ],
      0.037,
      0xd5a57b,
    )
    for (let i = 0; i < 11; i++) {
      const y = 1.132 + i * 0.022
      oval(
        [u, y, -0.114 + 0.012 * Math.cos(i * 0.48)],
        [0.038, 0.008, 0.017],
        0x926547,
      )
    }
    oval([u, 1.404, -0.079], [0.047, 0.03, 0.055], 0xaf7659)
    for (const side of [-1, 1])
      oval([u + side * 0.027, 1.413, -0.041], [0.007, 0.006, 0.008], shadow)
    line(
      [
        [s * 0.194, 1.53, -0.286],
        [0, 1.922, -0.286],
      ],
      0.023,
      0x884d3c,
      2,
    )
  }
  // Recessed votive relief with worn vermilion and flower offerings.
  block([0, 1.013, -0.342], [0.395, 0.071, 0.37], basalt)
  oval([0, 1.206, -0.433], [0.074, 0.141, 0.06], 0x724133)
  oval([0, 1.361, -0.411], [0.06, 0.075, 0.049], 0x855242)
  for (const s of [-1, 1]) {
    line(
      [
        [s * 0.05, 1.283, -0.412],
        [s * 0.071, 1.199, -0.38],
        [s * 0.014, 1.183, -0.34],
      ],
      0.023,
      0x815141,
    )
    oval([s * 0.043, 1.125, -0.377], [0.07, 0.036, 0.043], 0x91533b, s * 0.24)
    oval([s * 0.022, 1.364, -0.363], [0.009, 0.004, 0.005], shadow)
  }
  oval([0, 1.398, -0.364], [0.017, 0.019, 0.008], 0xc32220)
  for (let i = 0; i < 17; i++) {
    const a = (i * Math.PI) / 16
    oval(
      [0.13 * Math.cos(a), 1.29 + 0.185 * Math.sin(a), -0.444],
      [0.018, 0.034, 0.022],
      0xa27b5e,
      a - Math.PI / 2,
    )
    oval(
      [0.28 * rng() - 0.14, 1.059, -0.3 + rng() * 0.11],
      [0.016, 0.01, 0.014],
      pick([0xf8a021, 0xe9c889, 0xb72b28]),
    )
  }

  // Sweep a U-shaped stone trough from a heavy wall corbel to a narrower lip.
  // Both inside and outside are modelled so the mouth remains open from above.
  const profile = [
    [-0.09, 0.975],
    [-0.15, 0.982],
    [-0.184, 0.938],
    [-0.176, 0.762],
    [-0.124, 0.706],
    [0, 0.675],
    [0.124, 0.706],
    [0.176, 0.762],
    [0.184, 0.938],
    [0.15, 0.982],
    [0.09, 0.975],
    [0.079, 0.835],
    [0.049, 0.793],
    [0, 0.785],
    [-0.049, 0.793],
    [-0.079, 0.835],
  ]
  const vertices: number[] = [],
    faces: number[] = []
  const ring = profile.length
  for (let i = 0; i <= 18; i++) {
    const t = i / 18
    for (const [j, [u, y]] of profile.entries()) {
      const lip = Math.pow(t, 9)
      vertices.push(
        u * (1.12 - 0.26 * t + 0.14 * lip) + 0.005 * rng(),
        y -
          0.059 * t -
          0.042 * lip -
          (j >= 3 && j <= 7 ? 0.24 * (1 - t) ** 3 : 0) +
          0.006 * rng(),
        -0.32 + t * 1.13,
      )
      if (i) {
        const a = (i - 1) * ring + j,
          c = (i - 1) * ring + ((j + 1) % ring)
        faces.push(a, c, c + ring, a, c + ring, a + ring)
      }
    }
  }
  const rim = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
  const inner = [0, 0, 15, 15, 14, 13, 12, 11, 11, 10, 10]
  for (let i = 0; i < 10; i++) {
    const [a, c, e, f] = [rim[i], rim[i + 1], inner[i + 1], inner[i]].map(
      (k) => k + 18 * ring,
    )
    if (c !== e) faces.push(a, c, e)
    if (a !== f) faces.push(a, e, f)
  }
  const trough = new T.BufferGeometry()
  trough.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  trough.setAttribute(
    'shade',
    new T.Float32BufferAttribute(
      vertices
        .filter((_, i) => i % 3 === 0)
        .map((_, i) => {
          const j = i % ring
          return j > 10 ? 0.2 : j === 0 || j === 10 ? 1.85 : 1
        }),
      1,
    ),
  )
  trough.setIndex(faces)
  trough.computeVertexNormals()
  add(trough, 0x707970)
  line(
    [
      [0, 0.78, -0.31],
      [0, 0.752, 0.32],
      [0, 0.677, 0.812],
    ],
    0.021,
    0x222824,
  )
  for (const s of [-1, 1]) {
    line(
      [
        [s * 0.159, 0.545, -0.27],
        [s * 0.176, 0.69, 0.1],
        [s * 0.152, 0.729, 0.5],
        [s * 0.146, 0.681, 0.774],
      ],
      0.029,
      ash,
    )
    for (let j = 0; j < 5; j++) {
      const curl: XYZ[] = []
      for (let i = 0; i < 17; i++) {
        const a = i * 0.48,
          r = 0.078 - 0.0038 * i
        curl.push([
          s * (0.197 - j * 0.008),
          0.806 - j * 0.008 + r * Math.sin(a),
          -0.159 + j * 0.16 + r * Math.cos(a),
        ])
      }
      line(curl, 0.015, 0x92917b, 19)
    }
    // Worn mouldings around the lip and curling cheek of the makara.
    line(
      [
        [s * 0.11, 0.955, -0.19],
        [s * 0.107, 0.95, 0.15],
        [s * 0.1, 0.92, 0.637],
        [s * 0.113, 0.878, 0.794],
        [s * 0.113, 0.746, 0.82],
        [s * 0.08, 0.69, 0.82],
      ],
      0.013,
      0xa2a293,
    )
    line(
      [
        [s * 0.165, 0.821, 0.81],
        [s * 0.166, 0.741, 0.816],
        [s * 0.127, 0.672, 0.822],
        [s * 0.067, 0.627, 0.82],
        [0, 0.619, 0.821],
      ],
      0.014,
      0x898e7b,
    )
    for (let j = 0; j < 4; j++) {
      const u = s * (0.021 + 0.035 * j)
      oval(
        [u, 0.65 + 0.021 * j, 0.821],
        [0.016, 0.024, 0.012],
        0x929681,
        -s * 0.48,
      )
    }
    oval([s * 0.137, 0.801, 0.661], [0.064, 0.106, 0.105], basalt)
    line(
      [
        [s * 0.176, 0.807, 0.585],
        [s * 0.171, 0.876, 0.68],
        [s * 0.143, 0.851, 0.782],
        [s * 0.116, 0.794, 0.824],
      ],
      0.023,
      0x898877,
    )
    oval([s * 0.172, 0.818, 0.733], [0.026, 0.029, 0.027], ash)
    oval([s * 0.189, 0.824, 0.748], [0.013, 0.015, 0.014], shadow)
  }
  oval([0, 0.984, -0.095], [0.079, 0.093, 0.103], 0x745344)
  oval([0, 1.042, -0.052], [0.043, 0.04, 0.062], 0xac2c2b)
  // Sandstone paving with a dark wet patch under the lip.
  const slab = new T.PlaneGeometry(0.588, 0.528, 22, 20).rotateX(-Math.PI / 2)
  const points = slab.attributes.position
  for (let i = -2; i <= 2; i++)
    for (let j = 0; j < 4; j++) {
      const u = i * 0.594,
        z = 0.046 + j * 0.534
      block([u, 0.042, z], [0.59, 0.076, 0.53], 0x675e54)
      const shade = new Float32Array(points.count)
      for (let k = 0; k < points.count; k++) {
        const a = points.getX(k) + u,
          c = points.getZ(k) + z
        const r =
          Math.hypot(a, c - 0.82) + 0.045 * Math.sin(33 * a) + 0.09 * rng()
        const wet = Math.exp(-5 * r * r)
        shade[k] = Math.max(
          0.14,
          1 -
            0.76 * wet -
            0.4 * Math.exp(-3 * Math.max(0, c + 0.14)) -
            0.31 * Math.exp(-6 * a * a - 3 * c * c),
        )
      }
      slab.setAttribute('shade', new T.BufferAttribute(shade, 1))
      add(slab, pick([0xa69b8f, 0xb0a18e, 0xa49c8f]), [u, 0.081, z])
    }
  b.drum(at(0, 0.088, 0.818), 0.145 * scale, 0.012 * scale, 0x4c4a40)
  b.drum(at(0, 0.095, 0.818), 0.105 * scale, 0.009 * scale, 0x262822)
  for (let i = -2; i <= 2; i++)
    block([0.037 * i, 0.101, 0.818], [0.013, 0.009, 0.209], 0x746c5d)
  const mesh = finish()
  mesh.position.set(x, ground, -n)
  mesh.scale.setScalar(scale)
  mesh.rotation.y = angle
  b.scene.add(mesh)
}
