import { random } from './data'
import { dharaSite } from './layout'
import { Builder, local } from './mesh'

// Local +Z runs down the spout toward the square. Heights and setbacks
// are estimated from the frontal and oblique photographs of the hiti.
export function dhungedhara(b: Builder) {
  const { x, n, angle, w, d } = dharaSite
  const at = local(x, b.ground(x, n), -n, angle)
  const rng = random(392)
  const box = (
    u: number,
    y: number,
    z: number,
    width: number,
    h: number,
    depth: number,
    color: number,
  ) => b.prop(at(u, y, z), width, h, depth, color, angle)
  const orb = (
    u: number,
    y: number,
    z: number,
    r: number,
    h: number,
    color: number,
  ) => b.orb(at(u, y, z), r, h, r, color)
  const basalt = 0x484843,
    dark = 0x252728,
    ridge = 0x736d60
  const clay = [0xb75f46, 0xa35540, 0xba7056, 0x914639, 0xaf6350, 0xc07859]
  const damp = [0x755043, 0x664a40, 0x60463a, 0x705346, 0x555144]
  // Stagger the joints, splitting the inner courses around the pointed niche.
  box(0, 1.12, -0.68, 2 * w, 2.24, 0.22, 0x723e31)
  b.quad(
    'brick',
    0xd7bbaa,
    at(w, 0, -d - 0.003),
    at(-w, 0, -d - 0.003),
    at(-w, 2.24, -d - 0.003),
    at(w, 2.24, -d - 0.003),
    1.18,
    0.76,
  )
  box(0, 1.31, -0.542, 0.48, 1.29, 0.078, 0x221e1c)
  for (const side of [-1, 1]) {
    const outer = side * (w + 0.005)
    b.quad(
      'brick',
      0xd7bbaa,
      at(outer, 0, -d),
      at(outer, 0, d),
      at(outer, 2.21, d),
      at(outer, 2.21, -d),
      0.45,
      0.76,
    )
    for (const [lo, hi, face, rows] of [
      [0, 0.84, -0.29, 23],
      [0.84, 1.18, 0.024, 23],
      [1.18, 1.52, 0.36, 22],
      [1.52, w, d, 22],
    ]) {
      for (let i = 0; i < rows; i++) {
        const y = 0.05 + i * 0.1
        const start =
          lo || (i < 9 ? 0 : Math.min(0.185, Math.max(0, (19 - i) * 0.046)))
        let u = start
        while (u < hi - 0.0001) {
          const end = Math.min(hi, u + (u === start && i % 2 ? 0.125 : 0.25))
          const z = face + rng() * 0.008
          const palette = i < 2 + rng() * 4 ? damp : clay
          box(
            (side * (u + end)) / 2,
            y,
            (z - 0.58) / 2,
            end - u - 0.003,
            0.097,
            z + 0.58,
            palette[Math.floor(rng() * palette.length)],
          )
          u = end
        }
      }
      box(
        (side * (lo + hi)) / 2,
        rows * 0.1 + 0.025,
        (face - d) / 2,
        hi - lo + 0.018,
        0.05,
        face + d + 0.03,
        0x9f624c,
      )
    }
  }
  // The raised lotus and twisted rope band returns around each projecting pier.
  function frieze(u: number, z: number, length: number, turn: boolean) {
    const count = Math.round(length / 0.155)
    const point = (s: number, y: number, v: number) =>
      turn ? at(u - Math.sign(u) * v, y, z + s) : at(u + s, y, z + v)
    b.prop(
      point(length / 2, 1.11, 0.019),
      turn ? 0.065 : length,
      0.26,
      turn ? length : 0.065,
      0x643829,
      angle,
    )
    for (let j = 0; j < count; j++) {
      const a = (j * length) / count,
        m = a + (0.5 * length) / count,
        end = ((j + 1) * length) / count
      for (const sign of [-1, 1]) {
        const y = 1.11 + sign * 0.066
        for (const edge of [a + 0.015, end - 0.015])
          b.beam(
            point(edge, y, 0.058),
            point(m, y + sign * 0.064, 0.064),
            0.037,
            0xca8e69,
          )
        b.orb(point(m, y + sign * 0.016, 0.075), 0.024, 0.034, 0.024, 0xe0ac80)
      }
      b.beam(
        point(a, 1.075, 0.081),
        point(end, 1.145, 0.081),
        0.064,
        j % 2 ? 0x9c7356 : 0xae8460,
      )
    }
  }
  for (const s of [-1, 1]) {
    for (const [lo, hi, z, prev] of [
      [0.32, 0.84, -0.29, -0.29],
      [0.84, 1.18, 0.024, -0.29],
      [1.18, 1.52, 0.36, 0.024],
      [1.52, w, d, 0.36],
    ]) {
      frieze(s > 0 ? lo : -hi, z, hi - lo, false)
      if (z > prev) frieze(s * lo, prev, z - prev, true)
    }
    // Hooded serpents flanking the shrine.
    const u = s * 0.27
    box(u, 1.265, -0.259, 0.156, 0.36, 0.066, 0x754f3b)
    orb(u, 1.387, -0.202, 0.084, 0.105, 0xb2815c)
    orb(u, 1.368, -0.165, 0.061, 0.08, 0x563930)
    for (let i = 0; i < 8; i++)
      b.drum(
        at(u, 1.125 + i * 0.031, -0.145),
        0.037 + i * 0.001,
        0.026,
        0xd4a278,
      )
    orb(u, 1.369, -0.13, 0.045, 0.04, 0x9b5843)
    b.beam(at(s * 0.194, 1.5, -0.278), at(0, 1.909, -0.278), 0.042, 0x854434)
  }
  // Small recessed relief and offerings.
  box(0, 1.014, -0.349, 0.37, 0.058, 0.36, basalt)
  orb(0, 1.193, -0.424, 0.087, 0.135, 0x654339)
  for (const s of [-1, 1]) {
    orb(s * 0.068, 1.252, -0.38, 0.029, 0.065, 0x855344)
    orb(s * 0.049, 1.138, -0.371, 0.05, 0.035, 0x945a42)
    orb(s * 0.026, 1.36, -0.36, 0.009, 0.006, 0xd69a54)
  }
  orb(0, 1.401, -0.369, 0.015, 0.017, 0xc42319)
  orb(0, 1.354, -0.423, 0.066, 0.077, 0x8b5441)
  for (let i = 0; i < 13; i++) {
    const a = (i * Math.PI) / 12
    orb(
      0.126 * Math.cos(a),
      1.305 + 0.16 * Math.sin(a),
      -0.438,
      0.027,
      0.033,
      0x95704d,
    )
    orb(
      0.27 * rng() - 0.135,
      1.056,
      -0.285 + rng() * 0.09,
      0.018,
      0.019,
      i % 2 ? 0xf29322 : 0xb22722,
    )
  }
  // Open stone channel with a carved animal head and curled cheek relief.
  box(0, 0.78, 0.184, 0.366, 0.174, 1.04, basalt)
  box(0, 0.87, 0.21, 0.164, 0.012, 1.01, dark)
  box(0, 0.596, -0.159, 0.29, 0.34, 0.31, 0x3a3934)
  for (const s of [-1, 1]) {
    box(s * 0.129, 0.91, 0.184, 0.112, 0.132, 1.04, 0x595a51)
    b.beam(
      at(s * 0.167, 0.53, -0.242),
      at(s * 0.167, 0.735, 0.536),
      0.075,
      basalt,
    )
    for (let j = 0; j < 5; j++) {
      const z = j * 0.16 - 0.15
      for (let i = 0; i < 12; i++) {
        const a = i * 0.52
        orb(
          s * 0.19,
          0.796 + 0.061 * Math.sin(a),
          z + 0.061 * Math.cos(a),
          0.02,
          0.022,
          ridge,
        )
      }
      orb(s * 0.19, 0.796, z, 0.033, 0.03, 0x625f52)
    }
    orb(s * 0.142, 0.853, 0.627, 0.098, 0.127, basalt)
    orb(s * 0.134, 0.906, 0.704, 0.049, 0.055, ridge)
    orb(s * 0.134, 0.91, 0.741, 0.023, 0.028, dark)
    orb(s * 0.13, 0.784, 0.72, 0.061, 0.043, 0x676653)
    b.drum(at(s * 0.11, 0.74, 0.728), 0.018, 0.052, 0xb7a888, true)
  }
  box(0, 0.772, 0.716, 0.189, 0.139, 0.034, 0x161b19)
  box(0, 0.693, 0.7, 0.319, 0.06, 0.127, basalt)
  orb(0, 0.985, -0.049, 0.09, 0.105, 0x694b43)
  orb(0, 1.046, -0.002, 0.057, 0.053, 0xb22926)
  // Swept stone apron, with a small inset drain under the outlet.
  for (let i = -2; i <= 2; i++)
    for (let j = 0; j < 4; j++)
      box(
        i * 0.594,
        0.044,
        0.046 + j * 0.534,
        0.587,
        0.074,
        0.528,
        [0x998d7c, 0xa19686, 0x91897b][Math.floor(rng() * 3)],
      )
  b.drum(at(0, 0.084, 0.773), 0.2, 0.012, 0x605c50)
  b.drum(at(0, 0.092, 0.773), 0.134, 0.009, 0x373831)
  for (let i = -2; i <= 2; i++)
    box(0.044 * i, 0.099, 0.773, 0.014, 0.01, 0.275, 0x696459)
}
