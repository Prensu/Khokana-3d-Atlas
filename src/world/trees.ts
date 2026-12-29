import * as T from 'three'
import { random } from './data'
import type { Builder, XYZ } from '../engine/mesh'

const V = T.Vector3
type Vec = T.Vector3

// Three resolutions of the same branching skeleton. The smallest elements
// are folded leaf sprays with different bearings, never camera-facing cards.
function broadleaf(seed: number, lod: number) {
  const branch = random(seed),
    leaf = random(seed + 71)
  const vertices: number[] = [],
    colors: number[] = []
  function triangle(a: Vec, b: Vec, c: Vec, tint: T.Color) {
    for (const v of [a, b, c]) {
      vertices.push(v.x, v.y, v.z)
      colors.push(tint.r, tint.g, tint.b)
    }
  }
  function limb(a: Vec, b: Vec, r: number, tip: number) {
    const axis = b.clone().sub(a).normalize()
    const u = new V(0, 0, 1).cross(axis).normalize(),
      v = axis.clone().cross(u)
    const sides = lod === 0 ? 6 : 3
    function point(origin: Vec, i: number, w: number) {
      const t = (i * 2 * Math.PI) / sides
      return origin
        .clone()
        .addScaledVector(u, Math.cos(t) * w)
        .addScaledVector(v, Math.sin(t) * w)
    }
    for (let i = 0; i < sides; i++) {
      const p = point(a, i, r),
        q = point(a, i + 1, r),
        s = point(b, i, tip),
        t = point(b, i + 1, tip)
      const bark = new T.Color(i % 2 ? 0x543e31 : 0x624e40)
      triangle(p, q, s, bark)
      triangle(s, q, t, bark)
    }
  }
  const offset = (p: Vec, a: number, len: number, h: number) =>
    p.clone().add(new V(Math.cos(a) * len, h, Math.sin(a) * len))
  const palette = [0x315332, 0x41603b, 0x546f3b, 0x6e843f, 0x819749, 0x9aab59]
  function spray(p: Vec, scale: number, count: number) {
    for (let j = 0; j < count; j++) {
      const t = leaf() * Math.PI * 2,
        d = Math.sqrt(leaf()) * scale
      const root = offset(p, t, d, (leaf() - 0.42) * scale)
      const bearing = t + leaf() * 2 - 1
      const length =
        (lod === 0 ? 0.044 : lod === 1 ? 0.105 : 0.19) * (0.62 + leaf() * 0.7)
      const tip = offset(root, bearing, length, (leaf() - 0.6) * length)
      const mid = root.clone().lerp(tip, 0.48)
      const a = offset(
        mid,
        bearing + 1.57,
        length * 0.45,
        length * (leaf() - 0.4),
      )
      const b = offset(mid, bearing - 1.57, length * 0.45, -length * 0.24)
      const tone = new T.Color(
        palette[Math.floor(leaf() * palette.length)],
      ).multiplyScalar(0.45 + Math.max(0, root.y - 0.38) * 1.1)
      triangle(root, a, tip, tone)
      triangle(root, tip, b, tone.multiplyScalar(0.78))
    }
  }
  const root = new V(0, -0.055, 0)
  const spreading = seed % 2 === 0
  const joint = spreading
    ? new V(0.019, 0.19, 0.015)
    : new V(-0.014, 0.245, 0.012)
  const crotch = spreading
    ? new V(-0.018, 0.33, 0.024)
    : new V(0.014, 0.42, 0.027)
  const leader = offset(crotch, seed, 0.052, 0.285)
  limb(crotch, leader, 0.017, 0.006)
  limb(root, joint, 0.033, 0.021)
  limb(joint, crotch, 0.022, 0.016)
  if (!lod)
    for (let i = 0; i < 5; i++)
      limb(
        new V(0, 0.049, 0),
        offset(root, 1.27 * i, 0.046, 0.054),
        0.017,
        0.009,
      )
  for (let i = 0; i < 10; i++) {
    const az = i * 2.4 + branch() * 0.48,
      rise = (spreading ? 0.19 : 0.14) + i * 0.033 + branch() * 0.06
    const start =
      i < 2
        ? joint.clone().lerp(crotch, 0.53 + 0.33 * i)
        : crotch.clone().lerp(leader, (i - 2) / 8)
    const width = (spreading ? 1.13 : 0.81) * (0.93 + 0.16 * branch())
    const elbow = offset(
      start,
      az,
      (0.094 + branch() * 0.057) * width,
      (crotch.y + rise - start.y) * 0.55,
    )
    const fork = offset(
      elbow,
      az + 0.44,
      0.12 * width * (1 - i / 13),
      crotch.y + rise - elbow.y,
    )
    if (lod < 2) {
      limb(start, elbow, 0.013, 0.009)
      limb(elbow, fork, 0.009, 0.005)
    } else if (i % 3 === 0) limb(start, fork, 0.01, 0.004)
    for (let k = 0; k < 5; k++) {
      const tip = offset(
        fork,
        az + k * 2.4,
        0.055 + branch() * 0.055,
        0.02 + branch() * 0.095,
      )
      if (!lod) {
        limb(fork, tip, 0.0045, 0.0017)
        spray(tip, 0.087, 62)
      } else if (lod === 1 && k % 2 === 0) spray(tip, 0.08, 10)
    }
    if (lod === 2) spray(fork, 0.105, 5)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

export function grove(b: Builder, trees: XYZ[]) {
  const rand = random(117)
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  })
  const small = innerWidth < 760
  const pools = [0, 1, 2].map((lod) =>
    [0, 1].map((variant) => {
      const mesh = new T.InstancedMesh(
        broadleaf(140 + variant * 31, lod),
        material,
        trees.length,
      )
      mesh.castShadow = lod < 2
      mesh.receiveShadow = true
      mesh.frustumCulled = false
      b.scene.add(mesh)
      return mesh
    }),
  )
  const models = trees.map(([x, n, h]) => {
    if (Math.max(Math.abs(x), Math.abs(n)) < 35) {
      const soil = b.ground(x, n)
      const r = 0.36 + 0.032 * h
      b.drum([x, soil + 0.034, -n], r, 0.054, 0x564132)
      for (let j = 0; j < 12; j++) {
        const a = (j * Math.PI) / 6
        b.prop(
          [x + r * Math.sin(a), soil + 0.063, -n + r * Math.cos(a)],
          r * 0.501,
          0.086,
          0.128,
          j % 3 ? 0x93654a : 0x876252,
          a,
        )
      }
    }
    const obj = new T.Object3D()
    obj.rotation.y = rand() * Math.PI * 2
    obj.position.set(x, b.ground(x, n), -n)
    obj.scale.set(h * (0.72 + rand() * 0.55), h, h * (0.75 + rand() * 0.54))
    obj.updateMatrix()
    return {
      obj,
      variant: rand() > 0.5 ? 0 : 1,
      tint: new T.Color().setRGB(
        0.73 + rand() * 0.55,
        0.76 + rand() * 0.47,
        0.56 + rand() * 0.57,
      ),
    }
  })
  b.flush()
  const last = new V(Infinity, 0, 0)
  return (eye: Vec) => {
    if (last.distanceToSquared(eye) < 16) return
    last.copy(eye)
    for (const pool of pools) for (const m of pool) m.count = 0
    for (const { obj, variant, tint } of models) {
      const dist = eye.distanceTo(obj.position)
      if (dist > Math.max(475, eye.y * 2 + 240)) continue
      const lod =
        dist < (small ? 34 : 51) ? 0 : dist < (small ? 105 : 150) ? 1 : 2
      const m = pools[lod][variant]
      m.setMatrixAt(m.count, obj.matrix)
      m.setColorAt(m.count++, tint)
    }
    for (const pool of pools)
      for (const m of pool) {
        m.instanceMatrix.needsUpdate = true
        if (m.instanceColor) m.instanceColor.needsUpdate = true
      }
  }
}
