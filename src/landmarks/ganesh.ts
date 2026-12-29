import * as T from 'three'
import { Builder, local, type XYZ } from '../engine/mesh'

// Face the hall frontage. Positive X is the visitor's right, towards
// the second arched opening in the side wall.
export function ganeshShrine(b: Builder, shrine: ReturnType<typeof local>) {
  const p = (x: number, y: number, z: number) => shrine(-x, y, -z)
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
  ) => b.prop(p(x, y, z), w, h, d, c)
  const red = 0xb45244,
    stone = 0x645953,
    dark = 0x352725,
    brass = 0xb88746
  const { cos, sin, PI } = Math
  const positions: number[] = [],
    coords: number[] = [],
    indices: number[] = [],
    colors: number[] = []
  function vertex(pt: XYZ, u: number, v: number, shade: number) {
    positions.push(...pt)
    coords.push(u / 1536, 1 - v / 1216)
    colors.push(shade, shade, shade)
  }
  function panel(
    at: (u: number, v: number) => XYZ,
    light: number,
    finish: 'plaster' | 'streaks' | 'floor' = 'plaster',
  ) {
    const k = positions.length / 3
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ])
      if (finish === 'floor')
        vertex(at(u, v), 128 + 760 * u, 1064 + 144 * v, light)
      else
        vertex(
          at(u, v),
          900 + 632 * u,
          (finish === 'streaks' ? 612 : 4) + 600 * v,
          light,
        )
    indices.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  // The 113 by 133 greyscale inset beneath the carving stores its depth.
  // Displace the actual grid once on load, retaining the surface in side views.
  const nx = 112,
    ny = 132
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const u = i / nx,
        v = j / ny
      // Roll the top corners back under the surrounding masonry.
      const x = 0.896 * (u - 0.5),
        y = 1.716 - 1.056 * v
      const recess = Math.min(
        0.13,
        Math.max(0, Math.hypot(x, Math.max(0, y - 1.295)) - 0.413) * 3,
      )
      vertex(p(x, y, -0.655 - recess), 2 + 891 * u, 2 + 1051 * v, 1.3)
      if (i && j) {
        const k = j * (nx + 1) + i
        indices.push(k - nx - 2, k - 1, k, k - nx - 2, k, k - nx - 1)
      }
    }
  box(0, 0.055, 0, 2.46, 0.11, 2.46, stone)
  box(0, 1.1, -1.067, 2.35, 2.2, 0.216, red)
  box(-1.067, 1.1, 0, 0.216, 2.2, 2.35, red)
  box(0, 2.129, 0, 2.16, 0.06, 2.16, dark)
  panel((u, v) => p(1.93 * (u - 0.5), 2.13 - 2.02 * v, -0.954), 0.185)
  panel((u, v) => p(-0.954, 2.13 - 2.02 * v, 2.12 * u - 0.96), 0.27)
  panel((u, v) => p(1.92 * (u - 0.5), 0.113, 2.11 * v - 0.95), 1.05, 'floor')
  // Both openings have deep plaster reveals and individual radial bricks.
  for (const side of [false, true]) {
    const at = (x: number, y: number, z: number) =>
      side ? p(z, y, -x) : p(x, y, z)
    const radius = side ? 0.53 : 0.616,
      spring = 1.41,
      bottom = side ? 0.718 : 0.11
    const arch = (a: number, r: number, z: number) =>
      at(sin(a) * r, spring + cos(a) * r, z)
    for (const s of [-1, 1]) {
      const w = 1.175 - radius
      b.prop(
        at(s * (radius + w / 2), 1.1, 1.067),
        side ? 0.216 : w,
        2.2,
        side ? w : 0.216,
        red,
      )
      panel((u, v) => at(s * (radius + w * u), 2.15 - 2.04 * v, 1.176), 0.93)
      panel(
        (u, v) =>
          at(s * radius, spring - v * (spring - bottom), 0.957 + 0.22 * u),
        0.55,
      )
      const n = side ? 9 : 17
      for (let i = 0; i < n; i++)
        b.prop(
          at(
            s * (radius + 0.051),
            bottom + ((i + 0.5) * (spring - bottom)) / n,
            1.185,
          ),
          side ? 0.021 : 0.102,
          (spring - bottom) / n - 0.006,
          side ? 0.102 : 0.021,
          i % 3 ? 0xc46b57 : 0xb66052,
        )
    }
    if (side) {
      b.prop(at(0, 0.359, 1.067), 0.216, 0.718, 1.06, red)
      b.prop(at(0, 0.728, 1.067), 0.24, 0.03, 1.11, stone)
    }
    for (let i = 0; i < 32; i++) {
      const a = (i / 32 - 0.5) * PI,
        c = a + PI / 32
      const top = (t: number, z: number) => at(radius * sin(t), 2.17, z)
      for (const z of [0.959, 1.175])
        b.quad(
          'plain',
          red,
          arch(a, radius, z),
          arch(c, radius, z),
          top(c, z),
          top(a, z),
        )
      b.quad(
        'plain',
        0x592e27,
        arch(a, radius, 0.958),
        arch(c, radius, 0.958),
        arch(c, radius, 1.19),
        arch(a, radius, 1.19),
      )
      b.quad(
        'plain',
        i % 3 ? 0xc56a54 : 0xb86352,
        arch(a + 0.004, radius, 1.194),
        arch(c - 0.004, radius, 1.194),
        arch(c - 0.004, radius + 0.102, 1.194),
        arch(a + 0.004, radius + 0.102, 1.194),
      )
      b.quad(
        'plain',
        0x995141,
        arch(a + 0.004, radius, 0.96),
        arch(c - 0.004, radius, 0.96),
        arch(c - 0.004, radius, 1.194),
        arch(a + 0.004, radius, 1.194),
      )
    }
  }
  // Altar ledge, backing and double brick archivolt.
  box(0, 0.333, -0.742, 1.42, 0.52, 0.424, dark)
  panel(
    (u, v) => p(1.42 * (u - 0.5), 0.591 - 0.48 * v, -0.524),
    0.88,
    'streaks',
  )
  box(0, 0.603, -0.706, 1.53, 0.07, 0.5, 0x382f2e)
  box(0, 0.652, -0.702, 1.56, 0.032, 0.51, 0x96745c)
  box(0, 1.08, -0.817, 0.912, 0.84, 0.31, dark)
  for (let i = 0; i < 32; i++) {
    const top = (t: number) => p(0.598 * cos(t), 1.51 + 0.598 * sin(t), -0.705)
    b.quad(
      'plain',
      0x412521,
      top((i * PI) / 32),
      top(((i + 1) * PI) / 32),
      p(0, 1.51, -0.705),
      p(0, 1.51, -0.705),
    )
  }
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 18; i++) {
      const q = (j: number, k: number) =>
        p(
          (0.304 + 0.14 * (row + k)) * cos((PI * j) / 18),
          1.51 + (0.304 + 0.14 * (row + k)) * sin((PI * j) / 18),
          -0.644 - 0.03 * row,
        )
      b.quad(
        'plain',
        i % 3 ? 0x884237 : 0x723932,
        q(i + 0.02, 0),
        q(i + 0.98, 0),
        q(i + 0.98, 1),
        q(i + 0.02, 1),
      )
    }
  for (const s of [-1, 1]) {
    const x = s * 0.535
    b.drum(p(x, 1.09, -0.692), 0.079, 0.84, 0x493b30)
    for (let i = -2; i <= 2; i++)
      box(x + i * 0.029, 1.08, -0.616, 0.012, 0.61, 0.023, 0xb1854f)
    for (const y of [0.719, 0.788, 1.338, 1.379, 1.516])
      b.drum(p(x, y, -0.693), 0.105, 0.031, 0xb08a58)
    for (const t of [-1, 1])
      b.beam(
        p(x + t * 0.039, 1.38, -0.621),
        p(x + t * 0.096, 1.507, -0.621),
        0.025,
        brass,
      )
    for (let j = 0; j < 10; j++) {
      const inner = (t: number) =>
        p(s * (0.016 + 0.184 * t), 1.684 + 0.075 * Math.sqrt(t), -0.612)
      const outer = (t: number) =>
        p(s * 0.2 * t, 1.51 + Math.sqrt(0.304 ** 2 - (0.2 * t) ** 2), -0.612)
      b.quad(
        'plain',
        0xc69544,
        inner(j / 10),
        inner((j + 1) / 10),
        outer((j + 1) / 10),
        outer(j / 10),
      )
    }
    b.beam(p(0, 1.69, -0.607), p(s * 0.082, 1.794, -0.607), 0.009, 0x795533)
  }
  b.beam(p(-0.62, 1.33, -0.604), p(-0.672, 1.084, -0.474), 0.026, 0xab1b17)
  b.beam(p(-0.609, 1.344, -0.583), p(-0.661, 1.162, -0.456), 0.008, brass)
  for (let i = 0; i <= 8; i++)
    b.drum(
      p(-0.661, 1.162 - 0.011 * i, -0.456),
      0.024 + 0.044 * (i / 8) ** 2,
      0.013,
      i === 8 ? brass : 0x8a5140,
    )
  b.orb(p(-0.661, 1.05, -0.456), 0.012, 0.021, 0.012, brass)
  // A shallow sill and a small worn block on the approach.
  box(0, 0.069, 1.305, 1.65, 0.089, 0.21, 0x84786d)
  box(0, 0.154, 1.96, 0.338, 0.317, 0.331, 0x995c4d)
  box(0, 0.311, 1.96, 0.349, 0.031, 0.342, 0xac7a67)
  for (let i = 0; i < 3; i++) {
    const cord = (t: number) =>
      p(-1.5 + (i + t), 2.247 - 0.135 * sin(t * PI), 1.52)
    for (let k = 0; k < 16; k++)
      b.beam(cord(k / 16), cord((k + 1) / 16), 0.009, dark)
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const map = new T.TextureLoader().load('/ganesh-relief.webp', (texture) => {
    const canvas = document.createElement('canvas')
    canvas.width = nx + 1
    canvas.height = ny + 1
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(
      texture.image as HTMLImageElement,
      0,
      1060,
      nx + 1,
      ny + 1,
      0,
      0,
      nx + 1,
      ny + 1,
    )
    const depth = ctx.getImageData(0, 0, nx + 1, ny + 1).data
    const pos = geo.attributes.position
    for (let i = 0; i < depth.length / 4; i++)
      pos.setZ(i, pos.getZ(i) - depth[i * 4] * 0.00048)
    pos.needsUpdate = true
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    mesh.visible = true
  })
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const mesh = new T.Mesh(
    geo,
    new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide }),
  )
  mesh.visible = false
  mesh.receiveShadow = true
  b.scene.add(mesh)
}
