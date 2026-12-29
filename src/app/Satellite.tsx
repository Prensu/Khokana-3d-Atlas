import { vehicleRoutes } from '../simulation/routes'
import { useMemo, useRef, useEffect, useState, type WheelEvent } from 'react'
import { places, type Point, type Village } from '../world/data'
import { distanceToShikali, falchaAngle, grounds, shikali } from '../world/layout'
import { Minus, Plus, LocateFixed, ChevronsLeftRight } from 'lucide-react'

const R = 6378137
// How far the map can move, in metres. Covers the village and Shikali.
const edge = {
  west: shikali.x - shikali.radius,
  east: 500,
  south: -500,
  north: shikali.n + shikali.radius,
}
const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v))
const merc = (lat: number) => Math.asinh(Math.tan((lat * Math.PI) / 180))
export function Satellite({ data, focus }: { data: Village; focus: Point }) {
  const initialReview =
    new URLSearchParams(location.search).get('view') === 'streets'
  const [review, setReview] = useState(initialReview)
  const routes = useMemo(
    () => (review ? vehicleRoutes(data, true) : []),
    [data, review],
  )
  const [zoom, setZoom] = useState(initialReview ? 16 : 18),
    [mid, setMid] = useState(focus),
    [split, setSplit] = useState(initialReview ? 100 : 50)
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
  const wheel = useRef({ sum: 0, last: 0, zoomed: 0 })
  const atShikali = distanceToShikali(...mid) < 400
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
    setZoom((z) => clamp(z + d, 16, 19))
    setError(false)
  }
  // Add up small scrolls, then zoom one level at a time. A trackpad sends
  // many tiny scrolls, so zooming on each one would race to the limit.
  function scroll(e: WheelEvent) {
    const w = wheel.current,
      now = e.timeStamp
    if (now - w.last > 300) w.sum = 0
    w.last = now
    if (now - w.zoomed < 250) return
    // Some browsers count lines instead of pixels.
    w.sum += e.deltaY * (e.deltaMode ? 33 : 1)
    if (Math.abs(w.sum) < 50) return
    change(w.sum < 0 ? 1 : -1)
    w.sum = 0
    w.zoomed = now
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
        review && id >= 8e12
          ? '#714496'
          : roof === 'flat'
            ? '#c3aea2'
            : ['#ac5336', '#c16d4e', '#b46648'][id % 3],
      )
    for (const route of routes) {
      const line: Point[] = route.path.map((v) => [v.x, -v.z])
      path(line, '#fffaf0', Math.max(4, 5 / px))
      path(line, '#006358', Math.max(2, 2.8 / px))
    }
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
    if (review) {
      c.save()
      c.font = '650 12px "DM Sans Variable", sans-serif'
      c.textAlign = 'center'
      c.lineWidth = 3
      c.lineJoin = 'round'
      c.strokeStyle = '#fffaf0'
      c.fillStyle = '#38261f'
      for (const {
        id,
        name,
        at: [e, n],
      } of places) {
        if (
          id === 'shikali' ||
          (px < 1.5 && ['light', 'oil', 'pond'].includes(id))
        )
          continue
        const x = scale * (0.5 + (data.lon + e / east) / 360) - left
        const y =
          scale * (0.5 - merc(data.lat + n / 110820) / (2 * Math.PI)) - top
        c.beginPath()
        c.arc(x, y, 3.5, 0, 2 * Math.PI)
        c.stroke()
        c.fill()
        const labelY = y + (id === 'temple' || id === 'oil' ? 17 : -10)
        c.strokeText(name, x, labelY)
        c.fillText(name, x, labelY)
      }
      c.restore()
    }
    drawShikali(
      c,
      scale * (0.5 + (data.lon + shikali.x / east) / 360) - left,
      scale * (0.5 - merc(data.lat + shikali.n / 110820) / (2 * Math.PI)) - top,
      px,
    )
  }, [data, w, h, scale, top, left, routes, review])
  return (
    <div className="sat" onWheel={scroll}>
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
          setMid([
            clamp(a, edge.west, edge.east),
            clamp(b, edge.south, edge.north),
          ])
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
      <div className="paper streetReview">
        <button
          aria-pressed={review}
          onClick={() => {
            setReview(!review)
            if (!review && split < 50) setSplit(50)
          }}
        >
          Street review
        </button>
        {review && (
          <div>
            <strong>Village estimates</strong>
            <span>
              <i />
              Motorcycle clearance
            </span>
            <span>
              <i />
              Inferred buildings
            </span>
            <small>
              For the model only. Access and widths need local checks.
            </small>
          </div>
        )}
      </div>
      <span className="paper satlabel">
        {atShikali ? 'Shikali · Estimated plan' : 'Village map'}
      </span>
      <span className="paper satlabel right">
        {split === 100
          ? 'Drag to compare'
          : loading
            ? 'Loading imagery…'
            : 'Satellite'}
      </span>
      <div className="rail">
        <div className="paper tools">
          <button aria-label="Zoom in" onClick={() => change(1)}>
            <Plus />
          </button>
          <button aria-label="Zoom out" onClick={() => change(-1)}>
            <Minus />
          </button>
          <button
            aria-label="Recenter"
            onClick={() => setMid(atShikali ? [shikali.x, shikali.n] : [0, 0])}
          >
            <LocateFixed />
          </button>
        </div>
      </div>
      {error && split < 100 && (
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

// Shikali is outside the village data, so draw the same estimated plan that
// the 3D model uses. x and y are the temple on screen, px is pixels per metre.
function drawShikali(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  px: number,
) {
  const circle = (u: number, v: number, r: number, color: string) => {
    c.beginPath()
    c.arc(u, v, r, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
  }
  c.save()
  c.translate(x, y)
  c.scale(px, px)
  circle(0, 0, 52, '#dce0ac')
  for (const site of Object.values(grounds)) {
    if (site.length === 3) {
      circle(site[0], site[1], site[2], '#8caa6a')
      if (site === grounds.grove) circle(site[0], site[1], 4.46, '#7ab5b6')
      continue
    }
    c.save()
    c.translate(site[0], site[1])
    if (site === grounds.falcha) c.rotate(-falchaAngle)
    c.fillStyle = site === grounds.temple ? '#782817' : '#b46648'
    c.fillRect(-site[2] / 2, -site[3] / 2, site[2], site[3])
    c.restore()
  }
  c.restore()
  // Names stay the same size at every zoom level.
  c.font = '600 13px "DM Sans Variable", sans-serif'
  c.textAlign = 'center'
  c.lineWidth = 3
  c.strokeStyle = '#fffaf0'
  c.fillStyle = '#322920'
  for (const [name, [u, v], gap] of [
    ['Temple', grounds.temple, 7],
    ['Falcha', grounds.falcha, 9],
    ['Pond', grounds.grove, 12],
  ] as const) {
    const top = y + (v - gap) * px
    c.strokeText(name, x + u * px, top)
    c.fillText(name, x + u * px, top)
  }
}
