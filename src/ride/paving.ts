import * as T from 'three'
import { random, type Point } from '../world/data'
import type { Builder, XYZ } from '../engine/mesh'
import { gap, mix, type Region } from './network'

// Wrap several scales of value noise exactly at the tile boundary.
function aggregate() {
  const size = 512,
    seed = random(482)
  const surface = new Float32Array(size * size)
  for (const [cells, strength] of [
    [4, 24],
    [16, 17],
    [64, 23],
    [128, 18],
    [512, 77],
  ]) {
    const grid = Float32Array.from(
      { length: cells * cells },
      () => seed() - 0.5,
    )
    const at = (x: number, y: number) => grid[(y % cells) * cells + (x % cells)]
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const u = (x * cells) / size,
          v = (y * cells) / size,
          a = Math.floor(u),
          b = Math.floor(v)
        const row = (j: number) =>
          T.MathUtils.lerp(at(a, j), at(a + 1, j), u - a)
        surface[x + size * y] +=
          strength * T.MathUtils.lerp(row(b), row(b + 1), v - b)
      }
  }
  const el = document.createElement('canvas')
  el.width = el.height = size
  const c = el.getContext('2d')!,
    pixels = c.createImageData(size, size)
  surface.forEach((s, i) => {
    const value = Math.min(255, 209 + s)
    pixels.data.set([value, value, value, 255], 4 * i)
  })
  c.putImageData(pixels, 0, 0)
  for (let i = 0; i < 9; i++) {
    let x = seed() * size,
      y = seed() * size
    c.strokeStyle = '#221e1845'
    c.lineWidth = seed() + 0.5
    c.beginPath()
    c.moveTo(x, y)
    for (let j = 0; j < 18; j++) {
      x += seed() * 9 - 3
      y += seed() * 9 - 3
      c.lineTo(x, y)
    }
    c.stroke()
  }
  const map = new T.CanvasTexture(el)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  return map
}
export function pavement(b: Builder) {
  // Keep one world-space texture over every turn and junction.
  const start = b.scene.children.length
  b.flush()
  for (const obj of b.scene.children.slice(start)) {
    if (!(obj instanceof T.Mesh) || obj.material !== b.m.plain) continue
    const g = obj.geometry,
      pos = g.attributes.position,
      uv = g.attributes.uv
    for (let i = 0; i < pos.count; i++)
      uv.setXY(i, pos.getX(i) / 6, pos.getZ(i) / 6)
    obj.material = b.m.plain.clone()
    obj.material.map = aggregate()
    obj.castShadow = false
  }
}

export function pondEdges(b: Builder, data: Region) {
  for (const ring of data.water) {
    const xz = (p: Point, h: number): XYZ => [p[0], b.ground(...p) + h, -p[1]]
    for (let j = 0; j < ring.length; j++) {
      const a = ring[j],
        c = ring[(j + 1) % ring.length],
        count = Math.ceil(gap(a, c) / 2.45)
      for (let k = 0; k < count; k++) {
        const u = mix(a, c, k / count),
          v = mix(a, c, (k + 1) / count)
        b.quad(
          'brick',
          0xb08a71,
          xz(u, -0.3),
          xz(v, -0.3),
          xz(v, 0.32),
          xz(u, 0.32),
          2,
          1,
        )
        b.beam(xz(u, 0.2), xz(v, 0.2), 0.31, 0x9e5740)
        b.beam(xz(u, 0.37), xz(v, 0.37), 0.11, 0xd1b48b, 0.38)
        for (const h of [0.61, 0.86])
          b.beam(xz(u, h), xz(v, h), 0.045, 0xe1d8bd)
        b.prop(xz(u, 0.61), 0.22, 0.94, 0.22, 0xb05236)
        b.prop(xz(u, 1.1), 0.29, 0.1, 0.29, 0xf3e3c7)
      }
    }
  }
}
