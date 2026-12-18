import { useRef, useEffect, useState } from 'react'
import type { Point, Village } from './data'
import { Minus, Plus, LocateFixed, ChevronsLeftRight } from 'lucide-react'

const R = 6378137
const merc = (lat: number) => Math.asinh(Math.tan((lat * Math.PI) / 180))
export function Satellite({ data, focus }: { data: Village; focus: Point }) {
  const [zoom, setZoom] = useState(18),
    [mid, setMid] = useState(focus),
    [split, setSplit] = useState(50)
  const [size, resize] = useState([innerWidth, innerHeight])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const grid = useRef<HTMLDivElement>(null)
  function status() {
    const images = Array.from(grid.current?.querySelectorAll('img') ?? [])
    setLoading(images.some((i) => !i.complete))
    setError(images.some((i) => i.complete && !i.naturalWidth))
  }
  const start = useRef<Point | null>(null)
  const ref = useRef<HTMLCanvasElement>(null)
  const [w, h] = size,
    scale = 256 * 2 ** zoom
  const east = 111320 * Math.cos((data.lat * Math.PI) / 180)
  const px = scale / (2 * Math.PI * R * Math.cos((data.lat * Math.PI) / 180))
  const left = scale * (0.5 + (data.lon + mid[0] / east) / 360) - w / 2
  const top =
    scale * (0.5 - merc(data.lat + mid[1] / 110820) / (2 * Math.PI)) - h / 2
  const tiles = []
  for (let x = Math.floor(left / 256); x < (left + w) / 256; x++)
    for (let y = Math.floor(top / 256); y < (top + h) / 256; y++) {
      tiles.push(
        <img
          key={zoom + '-' + x + '-' + y}
          alt=""
          draggable={false}
          style={{ left: x * 256 - left, top: y * 256 - top }}
          src={
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/' +
            zoom +
            '/' +
            y +
            '/' +
            x
          }
          onLoad={status}
          onError={status}
        />,
      )
    }
  useEffect(status, [zoom, top, left, w, h])
  function change(d: number) {
    setZoom((z) => Math.max(16, Math.min(19, z + d)))
    setError(false)
  }
  useEffect(() => {
    const fn = () => resize([innerWidth, innerHeight])
    window.addEventListener('resize', fn)
    return () => window.removeEventListener('resize', fn)
  }, [])
  useEffect(() => {
    const c = ref.current!.getContext('2d')!
    c.setTransform(2, 0, 0, 2, 0, 0)
    c.fillStyle = '#d1ce9d'
    c.fillRect(0, 0, w, h)
    const path = (p: Point[], color: string, width?: number) => {
      c.beginPath()
      for (const [a, n] of p)
        c.lineTo(
          scale * (0.5 + (data.lon + a / east) / 360) - left,
          scale * (0.5 - merc(data.lat + n / 110820) / (2 * Math.PI)) - top,
        )
      if (width) {
        c.strokeStyle = color
        c.lineWidth = width * px
        c.stroke()
      } else {
        c.fillStyle = color
        c.fill()
        c.strokeStyle = '#4b392238'
        c.lineWidth = 0.65
        c.closePath()
        c.stroke()
      }
    }
    for (const [p, k] of data.areas)
      path(
        p,
        (
          {
            water: '#7ab5b6',
            town: '#e4d5b9',
            field: '#c8ba6c',
            trees: '#8caa6a',
          } as Record<string, string>
        )[k],
      )
    for (const [p, w] of data.roads) path(p, '#fff7df', w)
    for (const [p, , , roof, id] of data.buildings)
      path(
        p,
        roof === 'flat' ? '#c3aea2' : ['#ac5336', '#c16d4e', '#b46648'][id % 3],
      )
    const [, x, n] = data.stops[0]
    path(
      [
        [x - 4, n - 4],
        [x - 4, n + 4],
        [x + 4, n + 4],
        [x + 4, n - 4],
      ],
      '#782817',
    )
  }, [data, w, h, scale, top, left])
  return (
    <div className="sat" onWheel={(e) => change(e.deltaY < 0 ? 1 : -1)}>
      <div
        ref={grid}
        className="tiles"
        onPointerDown={(e) => {
          start.current = [e.clientX, e.clientY]
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onLostPointerCapture={() => (start.current = null)}
        onPointerMove={(e) => {
          if (!start.current) return
          const a = mid[0] - (e.clientX - start.current[0]) / px,
            b = mid[1] + (e.clientY - start.current[1]) / px
          setMid([a, b].map((x) => Math.max(-500, Math.min(500, x))) as Point)
          start.current = [e.clientX, e.clientY]
        }}
      >
        {tiles}
        <canvas
          ref={ref}
          width={w * 2}
          height={h * 2}
          style={{
            width: w,
            height: h,
            clipPath: 'inset(0 ' + (100 - split) + '% 0 0)',
          }}
        />
      </div>
      <div className="split" style={{ left: split + '%' }}>
        <ChevronsLeftRight />
      </div>
      <input
        className="swipe"
        aria-label="Map comparison divider"
        type="range"
        min="0"
        max="100"
        value={split}
        onChange={(e) => setSplit(Number(e.target.value))}
      />
      <span className="paper satlabel">Village map</span>
      <span className="paper satlabel right">
        {loading ? 'Loading imagery…' : 'Satellite'}
      </span>
      <div className="rail">
        <div className="paper tools">
          <button aria-label="Zoom in" onClick={() => change(1)}>
            <Plus />
          </button>
          <button aria-label="Zoom out" onClick={() => change(-1)}>
            <Minus />
          </button>
          <button aria-label="Recenter" onClick={() => setMid([0, 0])}>
            <LocateFixed />
          </button>
        </div>
      </div>
      {error && (
        <div className="paper tileError">
          Some satellite tiles couldn’t load. Check your connection or try
          another zoom level.{' '}
          <a
            href={
              'https://www.google.com/maps/@' +
              (data.lat + mid[1] / 110820) +
              ',' +
              (data.lon + mid[0] / east) +
              ',18z/data=!3m1!1e3'
            }
            target="_blank"
            rel="noreferrer"
          >
            Open satellite map
          </a>
        </div>
      )}
    </div>
  )
}
