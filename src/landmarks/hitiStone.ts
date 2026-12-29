import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../world/data'
import type { XYZ } from '../engine/mesh'

// Tileable, seeded mineral grain. Broad stains, fine pits and pale deposits
// share a single mipmapped texture across the entire monument.
function grain() {
  const size = 512,
    rand = random(5892)
  const pixels = new Uint8Array(size * size * 4)
  const field = new Float32Array(size * size)
  for (let n = 4; n <= size; n *= 2) {
    const grid = Float32Array.from({ length: n * n }, () => rand() - 0.5)
    const cell = (x: number, y: number) => grid[(x % n) + n * (y % n)]
    for (let y = 0; y < size; y++) {
      const v = (y * n) / size,
        j = Math.floor(v),
        b = v - j
      for (let x = 0; x < size; x++) {
        const u = (x * n) / size,
          i = Math.floor(u),
          a = u - i
        field[y * size + x] +=
          ((1 - a) * ((1 - b) * cell(i, j) + b * cell(i, j + 1)) +
            a * ((1 - b) * cell(i + 1, j) + b * cell(i + 1, j + 1))) *
          (n < 32 ? 0.24 : 0.19)
      }
    }
  }
  for (let k = 0; k < field.length; k++) {
    const value = Math.max(
      0.21,
      Math.min(1, 0.73 + field[k] + (rand() - 0.5) * 0.19),
    )
    pixels[4 * k] =
      pixels[4 * k + 1] =
      pixels[4 * k + 2] =
        Math.round(value * 255)
    pixels[4 * k + 3] = 255
  }
  const tex = new T.DataTexture(pixels, size, size)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

// Assemble the detailed relief as one indexed draw, in the spout's local frame.
export function stonework() {
  const positions: number[] = [],
    normals: number[] = [],
    uv: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const round = new T.SphereGeometry(1, 9, 6)
  const brick = mergeVertices(new RoundedBoxGeometry(1, 1, 1, 1, 0.046))
  const v = new T.Vector3(),
    n = new T.Vector3()
  function add(
    g: T.BufferGeometry,
    color: number,
    offset: XYZ = [0, 0, 0],
    scale: XYZ = [1, 1, 1],
    rotation = 0,
  ) {
    const { position, normal } = g.attributes,
      base = positions.length / 3
    const tint = new T.Color(color),
      ca = Math.cos(rotation),
      sa = Math.sin(rotation)
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i)
      n.fromBufferAttribute(normal, i)
      const x = v.x * scale[0],
        y = v.y * scale[1],
        z = v.z * scale[2] + offset[2]
      const u = offset[0] + x * ca - y * sa,
        h = offset[1] + x * sa + y * ca
      positions.push(u, h, z)
      normals.push(n.x * ca - n.y * sa, n.x * sa + n.y * ca, n.z)
      uv.push((u + 0.61 * z) * 1.23, (h - 0.84 * z) * 1.23)
      const shade =
        (g.attributes.shade?.getX(i) ?? 1) *
        (0.79 + 0.21 * Math.max(0, n.y) + 0.15 * Math.abs(n.z))
      colors.push(tint.r * shade, tint.g * shade, tint.b * shade)
    }
    if (g.index) for (const j of g.index.array) indices.push(base + j)
    else for (let i = 0; i < position.count; i++) indices.push(base + i)
  }
  function line(
    points: XYZ[],
    radius: number,
    color: number,
    segments = points.length * 2,
  ) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    add(new T.TubeGeometry(path, segments, radius, 6, false), color)
  }
  function finish() {
    const g = new T.BufferGeometry()
    for (const [key, a, size] of [
      ['position', positions, 3],
      ['normal', normals, 3],
      ['color', colors, 3],
      ['uv', uv, 2],
    ] as const)
      g.setAttribute(key, new T.Float32BufferAttribute(a, size))
    g.setIndex(indices)
    const mesh = new T.Mesh(
      g,
      new T.MeshLambertMaterial({
        map: grain(),
        vertexColors: true,
        side: T.DoubleSide,
      }),
    )
    mesh.castShadow = mesh.receiveShadow = true
    mesh.name = 'Dhungedhara stonework'
    return mesh
  }
  return {
    line,
    finish,
    add,
    oval: (p: XYZ, r: XYZ, c: number, angle = 0) => add(round, c, p, r, angle),
    block: (p: XYZ, size: XYZ, c: number, angle = 0) =>
      add(brick, c, p, size, angle),
  }
}
