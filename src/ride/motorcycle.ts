import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
export function motorcycle() {
  const group = new T.Group()
  const paint = new T.MeshStandardMaterial({ color: 0xcd321a, roughness: 0.38 })
  const dark = new T.MeshStandardMaterial({ color: 0x242327 })
  const steel = new T.MeshStandardMaterial({ color: 0xc3c6c4 })
  const box = new RoundedBoxGeometry(1, 1, 1, 2, 0.16)
  function part(
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const m = new T.Mesh(box, mat)
    m.scale.set(w, h, d)
    m.position.set(x, y, z)
    group.add(m)
    return m
  }
  for (const z of [-0.72, 0.72]) {
    const tyre = new T.Mesh(new T.TorusGeometry(0.25, 0.085, 10, 32), dark)
    tyre.rotation.y = Math.PI / 2
    tyre.position.set(0, 0.34, z)
    group.add(tyre)
    const hub = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 0.13, 20), steel)
    hub.rotation.z = Math.PI / 2
    hub.position.copy(tyre.position)
    group.add(hub)
  }
  part(dark, 0, 0.49, 0, 0.31, 0.36, 0.88)
  part(paint, 0, 0.69, 0, 0.44, 0.21, 1.5)
  part(dark, 0, 0.82, -0.29, 0.39, 0.1, 0.87)
  part(steel, 0, 0.78, 0.62, 0.085, 0.93, 0.085).rotation.x = -0.23
  part(dark, 0, 1.21, 0.51, 0.76, 0.055, 0.06)
  for (const s of [-1, 1]) {
    part(steel, 0.36 * s, 1.35, 0.5, 0.022, 0.29, 0.022)
    part(dark, 0.36 * s, 1.49, 0.5, 0.17, 0.12, 0.042)
    part(steel, 0.135 * s, 0.44, -0.6, 0.04, 0.46, 0.06).rotation.x = 0.45
  }
  part(
    new T.MeshBasicMaterial({ color: 0xff361f }),
    0,
    0.71,
    -0.77,
    0.28,
    0.09,
    0.06,
  )
  part(dark, 0, 0.56, -0.86, 0.29, 0.16, 0.05)
  part(steel, 0.25, 0.34, -0.48, 0.1, 0.12, 0.82)
  const lens = new T.MeshBasicMaterial({ color: 0xffac28 })
  const plate = new T.MeshBasicMaterial({ color: 0x8f1821 })
  part(plate, 0, 0.56, -0.891, 0.254, 0.128, 0.012)
  for (let i = 0; i < 5; i++)
    part(steel, (i - 2) * 0.041, 0.555, -0.9, 0.02, 0.046, 0.01)
  for (const s of [-1, 1]) {
    part(steel, s * 0.18, 0.8, -0.52, 0.036, 0.058, 0.52)
    part(dark, s * 0.212, 0.666, -0.76, 0.13, 0.04, 0.042)
    part(lens, s * 0.262, 0.663, -0.76, 0.067, 0.055, 0.062)
    part(steel, s * 0.36, 1.49, 0.475, 0.145, 0.096, 0.017)
    part(dark, s * 0.31, 1.21, 0.5, 0.15, 0.075, 0.085)
    part(paint, s * 0.19, 0.667, -0.47, 0.11, 0.17, 0.63).rotation.x = 0.19
    part(steel, s * 0.15, 0.45, -0.62, 0.032, 0.44, 0.04).rotation.x = 0.39
    for (let k = 0; k < 6; k++)
      part(
        paint,
        s * 0.15,
        0.41 + k * 0.031,
        -0.64 + k * 0.013,
        0.07,
        0.016,
        0.077,
      )
  }
  const pipe = new T.Mesh(new T.CylinderGeometry(0.077, 0.069, 0.57, 16), steel)
  pipe.position.set(0.252, 0.4, -0.58)
  pipe.rotation.x = Math.PI / 2 + 0.18
  group.add(pipe)
  part(dark, 0.252, 0.447, -0.86, 0.091, 0.093, 0.04)
  return group
}
