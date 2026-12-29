import * as T from 'three'
import { Builder, local, mahogany, type XYZ } from '../engine/mesh'
import { random } from '../world/data'

// Curved surfaces share one texture and draw call. Coordinates in the
// texture atlas are measured from the upper left, in pixels.
export function sanctuary(b: Builder, p: ReturnType<typeof local>) {
  const positions: number[] = [],
    uv: number[] = [],
    indices: number[] = [],
    colors: number[] = []
  const { sin, cos, PI } = Math
  const rng = random(997)
  const sample = (
    x: number,
    y: number,
    z: number,
    u: number,
    v: number,
    light = 1,
  ) => {
    positions.push(...p(x, y, z))
    uv.push(u / 2048, 1 - v / 2048)
    colors.push(light, light, light)
  }
  function patch(nx: number, ny: number, emit: (u: number, v: number) => void) {
    const base = positions.length / 3
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        emit(i / nx, j / ny)
        if (i && j) {
          const k = base + j * (nx + 1) + i
          indices.push(k - nx - 2, k - nx - 1, k, k - nx - 2, k, k - 1)
        }
      }
  }
  const dark = 0x302724,
    brass = 0xd59a4b
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
  ) => b.prop(p(x, y, z), w, h, d, c)
  box(0, 1.53, -1.64, 6.4, 3.06, 1.52, 0x933d31)
  box(0, 0.055, 0.78, 3.8, 0.038, 3.36, 0x786456)
  patch(1, 1, (u, v) =>
    sample(
      3.76 * u - 1.88,
      2.8 - 2.73 * v,
      -0.867,
      2 + 1020 * u,
      2 + 1020 * v,
      1.17,
    ),
  )
  patch(1, 1, (u, v) =>
    sample(
      3.76 * u - 1.88,
      0.079,
      3.29 * v - 0.87,
      2 + 1020 * u,
      1026 + 1020 * v,
      1.22,
    ),
  )
  box(0, 2.805, 0.76, 3.8, 0.045, 3.28, 0x211815)
  for (let i = -4; i <= 4; i++)
    box(i * 0.42, 2.748, 0.76, 0.11, 0.1, 3.28, mahogany)
  for (const s of [-1, 1]) {
    box(s * 2.54, 1.54, 0.81, 1.32, 3.08, 3.2, 0x903e32)
    box(s * 1.85, 1.45, 2.36, 0.14, 2.9, 0.17, 0x211916)
    patch(1, 1, (u, v) =>
      sample(
        s * 1.875,
        2.8 - 2.73 * v,
        3.27 * u - 0.87,
        1026 + 1020 * u,
        2 + 1020 * v,
      ),
    )
    // Recessed bands run up each jamb and follow the pointed arch.
    const profile = (u: number) =>
      0.047 * sin(PI * u) ** 0.4 +
      0.012 * cos(PI * u * 10) +
      0.008 * cos(PI * u * 18)
    const face = (x: number, y: number, z: number, shade: number) =>
      sample(s * x, y, z, 1024 + 500 * x, 1024 + 500 * (2.16 - y), shade)
    patch(36, 18, (u, v) =>
      face(
        0.714 + 0.252 * u,
        0.102 + 0.99 * v,
        -0.629 + 0.03 * cos(u * PI * 8) - profile(u),
        0.83 + 0.19 * sin(u * PI),
      ),
    )
    for (const x of [0.714, 0.966])
      box(s * x, 0.595, -0.745, 0.026, 1.02, 0.26, dark)
    for (const y of [0.104, 0.145, 0.211, 0.26, 1.024, 1.066, 1.116, 1.154]) {
      box(s * 0.84, y, -0.725, 0.305, 0.034, 0.31, dark)
      box(s * 0.84, y + 0.013, -0.565, 0.312, 0.009, 0.024, 0x74604a)
    }
    function arch(u: number, t: number, depth = 0) {
      const d = (u - 0.5) * 0.324,
        a = (t * PI) / 2
      const scallop = 0.023 * (1 - u) ** 3 * cos(t * PI * 10)
      const x = (0.84 + d + scallop) * cos(a),
        y =
          1.072 +
          (0.626 + d + scallop) * sin(a) +
          (0.226 - 0.119 * (1 - u) ** 3) * t ** 9
      face(x, y, -0.607 - profile(u) + depth, 1.28 - 0.55 * depth)
    }
    patch(40, 84, (u, t) => arch(u, t))
    for (const u of [0, 1]) patch(1, 84, (v, t) => arch(u, t, -0.246 * v))
    // Stepped bronze bells suspended beneath the two projecting brackets.
    box(s * 0.984, 1.242, -0.58, 0.43, 0.046, 0.51, 0x473c32)
    box(s * 0.984, 1.275, -0.58, 0.47, 0.02, 0.54, 0x997343)
    for (let j = 0; j < 6; j++) {
      b.drum(
        p(s * 1.063, 1.205 - j * 0.034, -0.394),
        j % 2 ? 0.008 : 0.016,
        0.036,
        brass,
      )
    }
    for (let j = 0; j <= 12; j++) {
      const t = j / 12
      b.drum(
        p(s * 1.063, 1.006 - t * 0.143, -0.394),
        0.027 + 0.03 * Math.sqrt(t) + 0.04 * t ** 4,
        0.014,
        j === 11 || j === 5 ? 0x7f4c24 : brass,
      )
    }
    b.orb(p(s * 1.063, 0.835, -0.394), 0.021, 0.04, 0.021, brass)
    box(s * 0.856, 1.576, -0.792, 0.138, 0.94, 0.14, 0x50362a)
    b.orb(p(s * 0.856, 2.044, -0.792), 0.079, 0.062, 0.075, dark)
    if (s === 1) {
      for (let j = 0; j < 32; j++) {
        const a = (j * PI) / 16
        b.beam(
          p(s * 1.22 + 0.119 * cos(a), 1.94 + 0.119 * sin(a), -0.839),
          p(
            s * 1.22 + 0.119 * cos(a + PI / 16),
            1.94 + 0.119 * sin(a + PI / 16),
            -0.839,
          ),
          0.014,
          brass,
        )
        if (j % 4 === 0)
          b.orb(
            p(s * 1.22 + 0.085 * cos(a), 1.94 + 0.085 * sin(a), -0.802),
            0.009,
            0.01,
            0.006,
            0x715136,
          )
      }
      b.orb(p(s * 1.22, 1.94, -0.842), 0.127, 0.127, 0.033, 0xffecb7)
      b.orb(p(s * 1.22, 1.94, -0.806), 0.013, 0.013, 0.009, brass)
      b.beam(
        p(s * 1.22, 1.94, -0.799),
        p(s * 1.22 + 0.046, 1.994, -0.799),
        0.006,
        dark,
      )
    }
    for (let j = 0; j < 6; j++)
      box(
        s * 0.84,
        1.021 - 0.038 * j,
        -0.73,
        0.33 - 0.014 * j,
        0.028,
        0.366 - 0.021 * j,
        0x50403a,
      )
    // Fabric ties beside the brackets
    for (let j = 0; j < (s === 1 ? 1 : 3); j++)
      patch(12, 18, (u, v) =>
        sample(
          s *
            (1.1 +
              (s < 0 ? 0.25 : 0.032) * u * (v + 0.12) +
              0.02 * sin(v * 5) +
              0.045 * j),
          (s < 0 ? 1.625 : 1.237) - v * (0.43 + 0.12 * j + 0.038 * cos(11 * u)),
          -0.385 + 0.028 * cos(v * 2 + u * 12 + j) - 0.046 * j,
          1540 + 501 * u,
          1540 + 501 * v,
          1.09 - 0.18 * j,
        ),
      )
  }
  for (let j = -1; j <= 1; j++) {
    const x = j * 0.205
    b.drum(p(x, 1.428, -0.818), 0.009, 0.18, dark)
    b.drum(p(x, 1.34, -0.818), 0.023, 0.065, dark, true)
    b.orb(p(x, 1.288, -0.818), 0.016, 0.024, 0.021, brass)
  }
  box(0, 1.885, -0.789, 1.68, 0.125, 0.1, 0x533d2d)
  box(0, 0.748, -0.787, 1.49, 0.114, 0.114, 0x897563)
  box(-0.689, 0.51, -0.765, 0.091, 0.862, 0.105, 0x756251)
  box(1.153, 0.532, -0.824, 0.354, 0.907, 0.061, 0xa78969)
  // Uneven stone courses and pigment. No lettering or invented figures.
  const height = (u: number) =>
    0.634 - 0.233 * u + 0.008 * sin(8 * u) + 0.006 * cos(23 * u)
  function rock(u: number, v: number, back = 0) {
    const t = 1 - v
    const x =
      (u - 0.5) * (1.37 - 0.22 * t ** 3) +
      0.019 * sin(16 * t + 3 * u) +
      0.014 * cos(25 * t + 5 * u) -
      0.012 * t
    const y =
      0.072 +
      t * height(u) +
      t * (1 - t) * (0.046 * cos(26 * u + v * 6) + 0.088 * sin(8 * u + v * 3))
    const ridge = sin(10 * PI * (v + 0.036 * sin(5 * u) - 0.087 * u))
    const grit =
      0.008 * sin(52 * u + 17 * v) * cos(77 * v - 31 * u) +
      0.005 * cos(121 * u + 66 * v)
    const z =
      -0.135 -
      0.22 * t ** 3 +
      0.008 * ridge +
      0.023 * sin(17 * u + 7 * v) +
      grit
    sample(
      x,
      y,
      z + (-0.854 - z) * back,
      1539 + 506 * (u * (1 - back) + 0.52 * back),
      1027 + 506 * v,
      (1.07 + 0.15 * ridge - 0.34 * back) * (0.48 + 0.52 * Math.min(1, t * 7)),
    )
  }
  patch(96, 54, rock)
  for (const u of [0, 1]) patch(15, 54, (d, v) => rock(u, v, d))
  patch(96, 24, (u, v) =>
    sample(
      (u - 0.5) * 1.15 - 0.015,
      0.073 + height(u) - 0.067 * sin(v * PI),
      -0.854 + 0.57 * v,
      1540 + 500 * u,
      1027 + 80 * v,
      0.62 + 0.31 * v,
    ),
  )
  // The low projecting piece beneath the tilted stone.
  patch(36, 18, (u, v) =>
    sample(
      (u - 0.5) * (0.52 + 0.06 * v) + 0.023 * sin(12 * v),
      0.06 + v * (0.163 + 0.017 * sin(12 * u)),
      -0.177 +
        0.278 * sin(PI * u) ** 0.38 * (1 - v ** 3) +
        0.012 * cos(21 * u + 11 * v),
      1630 + 252 * u,
      1528 - 125 * v,
      0.56 + 0.53 * v,
    ),
  )
  function flowers(x: number, y: number, z: number, r: number) {
    for (let j = 0; j < 10; j++) {
      const a = (j * PI) / 5
      b.orb(
        p(
          x + r * 0.61 * cos(a),
          y + r * 0.29 * sin(3 * a),
          z + r * 0.62 * sin(a),
        ),
        r * 0.54,
        r * 0.57,
        r * 0.54,
        [0xffb900, 0xff8110, 0xffcf27][j % 3],
      )
    }
  }
  for (let j = 0; j < 14; j++) {
    const u = 0.06 + 0.88 * rng()
    const r = 0.015 + 0.026 * rng()
    flowers(
      1.15 * (u - 0.5) - 0.018,
      0.033 + height(u) + r * 0.48,
      -0.39 - 0.1 * rng(),
      r,
    )
  }
  for (let j = 0; j < 18; j++) {
    const x = (rng() - 0.5) * 1.94
    const r = 0.009 + 0.018 * rng()
    flowers(x, 0.079 + 0.48 * r, -0.04 + rng() ** 2 * 0.47, r)
  }
  // Ceiling joist and the small hanging bells above the canopy.
  box(0, 2.684, 0.35, 3.74, 0.123, 0.14, mahogany)
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.442
    b.drum(p(x, 2.58, 0.35), 0.004, 0.103, brass)
    b.drum(p(x, 2.513, 0.35), 0.025, 0.054, brass, true)
    b.drum(p(x, 2.487, 0.35), 0.027, 0.009, brass)
  }
  // Two slender rails and the row of chain-hung bells across the entrance.
  for (const y of [2.326, 2.615]) box(0, y, 1.52, 3.76, 0.013, 0.013, 0x967859)
  for (let i = -5; i <= 5; i++) {
    const x = i * 0.316
    const size = 0.74 + 0.25 * cos(i * 3.25 + 0.32)
    const y = 2.136 + 0.047 * sin(i * 5.2)
    b.beam(p(x, 2.615, 1.52), p(x, 2.326, 1.52), 0.009, 0x9b815e)
    for (let j = 0; j < 6; j++) {
      const t = j / 6
      b.drum(
        p(x, 2.326 + (y - 2.326) * t, 1.52),
        j % 2 ? 0.007 : 0.011,
        (2.326 - y) / 6 + 0.001,
        brass,
      )
    }
    for (let j = 0; j <= 10; j++) {
      const t = j / 10
      b.drum(
        p(x, y - 0.116 * size * t, 1.52),
        size * (0.027 + 0.018 * Math.sqrt(t) + 0.038 * t ** 4),
        size * 0.013,
        [
          0xbe9152, 0xb38751, 0x976c3b, 0x70512d, 0xdba960, 0x976c3b, 0x987243,
          0x976c3b, 0x976c3b, 0xddae69, 0x936b3c,
        ][j],
      )
    }
    b.drum(p(x, y - 0.13 * size, 1.52), 0.007, 0.049 * size, dark)
    b.orb(p(x, y - 0.153 * size, 1.52), 0.014, 0.013, 0.014, brass)
  }
  box(0, 2.649, -0.282, 2.08, 0.029, 0.76, 0xffaf37)
  // Two folded red valances and the outer fringe, each with a sewn edge.
  for (const [z, y, w, drop] of [
    [-0.61, 2.54, 1.04, 0.237],
    [-0.12, 2.686, 1.09, 0.226],
    [2.405, 2.86, 1.86, 0.182],
  ]) {
    box(0, y + 0.055, z, 2 * w, 0.118, 0.12, mahogany)
    const folds = Math.round(20 * w)
    patch(folds * 8, 12, (u, v) => {
      const a = u * PI * 2 * folds + 1.35 * sin(u * 23) + v * 0.37
      const wave = cos(a) + 0.28 * sin(2 * a)
      const h =
        y -
        v * (drop + 0.052 * sin(u * PI) + 0.038 * wave + 0.021 * cos(u * 18))
      sample(
        (2 * u - 1) * w,
        h,
        z + 0.038 * wave * (1 + 0.55 * v) + 0.044 * sin(u * PI),
        1540 + 500 * u,
        1540 + 500 * v,
        (0.7 + 0.33 * sin(a) + 0.14 * cos(2 * a)) * (0.59 + 0.62 * v),
      )
    })
    for (let i = 0; i < folds * 8; i++) {
      const k = positions.length - 3 * (folds * 8 + 1 - i)
      b.beam(
        [positions[k], positions[k + 1], positions[k + 2]],
        [positions[k + 3], positions[k + 4], positions[k + 5]],
        0.011,
        0xffbe55,
      )
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const map = new T.TextureLoader().load('/shikali-detail.webp', () => {
    mesh.visible = true
  })
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const mesh = new T.Mesh(
    geometry,
    new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide }),
  )
  mesh.visible = false
  mesh.receiveShadow = true
  b.scene.add(mesh)
}
