import { type Builder, type XYZ, local } from './mesh'

// Street furniture is indicative. Keep the junction clear and put utility
// lines on the lane perimeter, running between physical anchors.
export function streetFurniture(b: Builder) {
  const iron = 0x423e39,
    concrete = 0x9f9488
  const poles: XYZ[] = []
  for (const [x, n, h] of [
    [-7.3, 14, 7.4],
    [8.95, 15.38, 7.15],
    [20.75, 2.32, 7.5],
    [33.5, -6.4, 7.9],
  ]) {
    const base = b.ground(x, n),
      point = (y: number): XYZ => [x, y + base, -n]
    b.drum(point(h / 2), 0.102, h, concrete)
    b.drum(point(0.51), 0.154, 1.09, 0x756758)
    for (const dh of [0.22, 0.72, 1.11]) {
      b.prop(point(h - dh), 0.93, 0.068, 0.088, iron, 0.77)
      for (const s of [-1, 1])
        b.drum(
          [x + s * 0.272, h - dh + 0.083 + base, -n - s * 0.264],
          0.045,
          0.135,
          0x584436,
        )
    }
    b.prop([x + 0.105, h - 1.85 + base, -n], 0.29, 0.42, 0.23, 0x6b695e)
    poles.push(point(h))
  }
  for (let i = 1; i < poles.length; i++) {
    const a = poles[i - 1],
      c = poles[i]
    for (let j = 0; j < 6; j++) {
      const side = j % 2 ? 1 : -1
      const point = (f: number): XYZ => [
        a[0] + (c[0] - a[0]) * f + side * 0.272,
        a[1] +
          (c[1] - a[1]) * f -
          [0.12, 0.61, 1][j >> 1] -
          (0.53 + j * 0.065) * 4 * f * (1 - f),
        a[2] + (c[2] - a[2]) * f - side * 0.264,
      ]
      for (let k = 0; k < 12; k++)
        b.beam(
          point(k / 12),
          point((k + 1) / 12),
          j === 5 ? 0.034 : 0.017,
          0x302e2c,
        )
    }
  }
  // Painted marker and square stone bollards beside the chaitya.
  for (let i = 0; i < 14; i++)
    b.drum(
      [13.23, 0.176 + i * 0.29, 6.28],
      0.074,
      0.292,
      i % 2 ? 0xf0e6cd : 0xa63127,
    )
  for (const s of [-1, 1]) {
    const p = local(9.55, 0, 3.55, 1.15)
    b.prop(p(1.89 * s, 0.36, 2.16), 0.21, 0.66, 0.21, 0x917b70, 1.15)
    b.orb(p(1.89 * s, 0.682, 2.16), 0.118, 0.084, 0.118, 0xab9380)
  }
  // Slatted metal benches along the raised shop threshold.
  for (const [x, n, a] of [
    [19.64, 9.25, 1],
    [20.62, 10.95, 1],
  ]) {
    const at = local(x, b.ground(x, n), -n, a)
    const box = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
    ) => b.prop(at(x, y, z), w, h, d, iron, a)
    for (let i = 0; i < 6; i++)
      box(0, 0.51, i * 0.083 - 0.2, 1.65, 0.038, 0.059)
    for (const s of [-1, 1]) {
      box(0.71 * s, 0.485, 0, 0.044, 0.064, 0.49)
      for (const v of [-1, 1])
        box(0.71 * s, 0.255, 0.216 * v, 0.041, 0.48, 0.041)
    }
  }
}
