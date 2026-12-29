import * as T from 'three'
import { random } from '../world/data'

type Pen = CanvasRenderingContext2D
function paint(draw: (c: Pen, r: () => number) => void) {
  const el = document.createElement('canvas')
  el.width = el.height = 512
  draw(el.getContext('2d')!, random(460))
  const map = new T.CanvasTexture(el)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 2
  return map
}
function masonry(c: Pen, r: () => number, stone = false) {
  c.fillStyle = stone ? '#948375' : '#834332'
  c.fillRect(0, 0, 512, 512)
  const w = stone ? 64 : 32,
    h = stone ? 32 : 16
  for (let y = 0; y < 512; y += h)
    for (let x = (-((y / h) % 2) * w) / 2; x < 512; x += w) {
      const v = r()
      c.fillStyle = stone
        ? 'hsl(33,19%,' + (64 + v * 15) + '%)'
        : 'hsl(' + (10 + r() * 10) + ',46%,' + (41 + v * 17) + '%)'
      c.fillRect(x, y, w - 1.5, h - 1.6)
      c.fillStyle = '#ffedc345'
      c.fillRect(x, y, w - 2, 1.4)
      c.fillStyle = '#42160725'
      c.fillRect(x, y + h - 3, w - 2, 1.6)
    }
  const d = c.getImageData(0, 0, 512, 512)
  for (let i = 0; i < d.data.length; i += 4) {
    const n = (r() - 0.5) * 24
    for (let k = 0; k < 3; k++) d.data[i + k] += n
  }
  c.putImageData(d, 0, 0)
}
function lattice(
  c: Pen,
  l: number,
  t: number,
  w: number,
  h: number,
  step: number,
) {
  c.save()
  c.beginPath()
  c.rect(l, t, w, h)
  c.clip()
  c.strokeStyle = '#a76940'
  c.lineWidth = 3
  for (let a = l - h; a < l + w + h; a += step) {
    c.beginPath()
    c.moveTo(a, t)
    c.lineTo(a + h, t + h)
    c.moveTo(a, t)
    c.lineTo(a - h, t + h)
    c.stroke()
  }
  c.restore()
}
function facade(door = false, night = false) {
  return paint((c, r) => {
    masonry(c, r)
    function rect(x: number, y: number, w: number, h: number, color: string) {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    const shade = c.createLinearGradient(0, 0, 0, 512)
    shade.addColorStop(0, '#261610ad')
    shade.addColorStop(0.3, '#39190700')
    shade.addColorStop(0.8, '#42190900')
    shade.addColorStop(1, '#260e0b66')
    c.fillStyle = shade
    c.fillRect(0, 0, 512, 512)
    const dark = '#301c1a',
      wood = '#633523',
      edge = '#ad7044'
    const l = door ? 152 : 102,
      t = door ? 108 : 105,
      w = 512 - 2 * l,
      h = door ? 404 : 254
    c.shadowColor = '#260f0ddb'
    c.shadowOffsetY = 14
    c.shadowOffsetX = 5
    c.shadowBlur = 14
    rect(l - 14, t - 12, w + 28, h + 24, dark)
    c.shadowBlur = c.shadowOffsetX = c.shadowOffsetY = 0
    rect(l - 6, t - 5, w + 12, h + 10, wood)
    rect(l, t, w, h, '#21191a')
    if (door) {
      for (let i = l + 9; i < l + w - 6; i += 24) {
        rect(i, t + 85, 22, h - 86, wood)
        rect(i, t + 85, 2, h - 86, edge)
      }
      rect(252, t + 84, 8, h - 84, dark)
      for (const y of [245, 410]) rect(l + 10, y, w - 20, 8, dark)
      for (const x of [236, 276]) {
        c.fillStyle = '#d99943'
        c.beginPath()
        c.arc(x, 330, 6, 0, 7)
        c.fill()
      }
    } else {
      if (night) rect(l + 7, t + 7, w - 14, h - 14, '#ffd589')
      lattice(c, l + 5, t + 5, w - 10, h - 10, 19)
      for (let i = 0; i < 4; i++) {
        const x = l + 8 + (i * (w - 16)) / 3
        rect(x - 10, t, 20, h, dark)
        rect(x - 6, t, 11, h, wood)
        rect(x - 6, t, 2, h, edge)
        for (const y of [t + 70, t + h - 34]) {
          rect(x - 13, y, 26, 18, wood)
          rect(x - 13, y + 3, 26, 3, edge)
        }
      }
    }
    lattice(c, l + 5, t + 5, w - 10, 61, 14)
    for (const y of [t - 23, t + 63, t + h - 10]) {
      const v = y === t + 63 ? 4 : 34
      rect(l - v, y, w + 2 * v, 20, dark)
      rect(l - v, y + 3, w + 2 * v, 4, edge)
      rect(l - v + 6, y + 9, w + 2 * v - 12, 5, wood)
    }
    for (let x = l - 18; x < l + w + 23; x += 18) {
      c.fillStyle = '#c08450'
      c.beginPath()
      c.arc(x, t - 11, 3, 0, 7)
      c.fill()
    }
    rect(0, 0, 512, 12, dark)
    rect(0, 12, 512, 3, edge)
    rect(0, 16, 512, 6, wood)
  })
}
export function materials() {
  const plain = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    flatShading: true,
  })
  function mat(map: T.Texture) {
    return new T.MeshLambertMaterial({
      map,
      vertexColors: true,
      side: T.DoubleSide,
    })
  }
  const tile = mat(
    paint((c, r) => {
      c.fillStyle = '#683420'
      c.fillRect(0, 0, 512, 512)
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 16; i++) {
          const x = i * 32,
            y = j * 64
          const g = c.createLinearGradient(x, 0, x + 32, 0)
          const s = 42 + r() * 14
          ;[0, 0.19, 0.65, 0.96].forEach((u, k) =>
            g.addColorStop(u, 'hsl(16,52%,' + (s + [9, -9, -3, 13][k]) + '%)'),
          )
          c.fillStyle = g
          c.fillRect(x, y, 31, 61)
          c.fillStyle = '#ffc484a0'
          c.fillRect(x, y + 58, 31, 3)
        }
    }),
  )
  const screen = mat(
    paint((c) => {
      c.fillStyle = '#211516'
      c.fillRect(0, 0, 512, 512)
      lattice(c, 0, 0, 512, 512, 32)
    }),
  )
  const day = facade(),
    night = facade(false, true)
  const glow = paint((c) => {
    c.fillStyle = '#000'
    c.fillRect(0, 0, 512, 512)
    c.fillStyle = '#ffcb80'
    c.fillRect(110, 115, 292, 233)
    c.fillStyle = '#000'
    lattice(c, 110, 115, 292, 233, 18)
    for (let j = 0; j < 4; j++) c.fillRect(102 + j * 97, 115, 19, 233)
    c.fillRect(110, 169, 292, 20)
  })
  return {
    plain,
    tile,
    screen,
    render: mat(
      paint((c, r) => {
        c.fillStyle = '#f2eae4'
        c.fillRect(0, 0, 512, 512)
        for (let i = 0; i < 7400; i++) {
          c.fillStyle = i < 300 ? '#725c4712' : '#56433b1c'
          c.fillRect(
            r() * 512,
            r() * 512,
            r() * 3,
            i < 300 ? 28 * r() : r() * 5,
          )
        }
      }),
    ),
    shutter: mat(
      paint((c) => {
        for (let i = 0; i < 64; i++) {
          c.fillStyle = '#c4c4c4'
          c.fillRect(0, i * 8, 512, 8)
          c.fillStyle = '#eeeeee'
          c.fillRect(0, i * 8, 512, 1)
          c.fillStyle = '#464748'
          c.fillRect(0, i * 8 + 6, 512, 2)
        }
      }),
    ),
    sign: mat(
      paint((c) => {
        c.fillStyle = '#216586'
        c.fillRect(0, 0, 512, 512)
        c.fillStyle = '#28795f'
        c.fillRect(0, 0, 87, 512)
        c.fillRect(425, 0, 87, 512)
        c.scale(1, 10)
        c.fillStyle = '#f7edd9'
        c.font = 'bold 32px sans-serif'
        c.textAlign = 'center'
        c.fillText('SANDIP STORE', 256, 37, 315)
      }),
    ),
    brick: mat(paint(masonry)),
    stone: mat(paint((c, r) => masonry(c, r, true))),
    door: mat(facade(true)),
    wall: mat(day),
    lit: mat(day),
    day,
    night,
    glow,
  }
}
export type Palette = ReturnType<typeof materials>
