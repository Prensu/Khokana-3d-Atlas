import '@fontsource-variable/dm-sans'
import '@fontsource-variable/fraunces'
import './style.css'
import { rider } from './motion'
import { ahead, heading, wrap, type Region } from './network'
import { createScene } from './scene'
import type { Point, DEM } from '../world/data'

const root = document.querySelector<HTMLDivElement>('#root')!
async function start() {
  async function load<T>(url: string): Promise<T> {
    const result = await fetch(url)
    if (!result.ok) throw Error(url)
    return result.json()
  }
  const [data, dem] = await Promise.all([
    load<Region>('/roads/region.json'),
    load<DEM>('/height.json'),
  ])
  const bike = rider(data)
  const view = document.createElement('canvas')
  const draw = await createScene(data, bike, dem, view)
  root.innerHTML = `
 <section id="trip">
 <small>VALLEY RIDE · SOUTH LALITPUR</small>
 <select aria-label="Destination"></select>
 <div id="progress"></div>
 <div class="actions"><button id="assist" aria-pressed="false">Steer assist</button><button id="reset">Reset</button><a href="/">Exit</a></div>
 </section>
 <canvas id="map" aria-label="Nearby roads and route" width="320" height="320"></canvas>
 <div id="speed"></div>
 <div id="keys">WASD or arrows to ride · Space to brake · R to reset</div>
 <div class="pad left"><button data-key="ArrowLeft" aria-label="Left">←</button><button data-key="ArrowRight" aria-label="Right">→</button></div>
 <div class="pad right"><button data-key="ArrowDown">Brake<br>/ Rev</button><button data-key="ArrowUp">Gas</button></div>
 <footer>Illustrative roads · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a></footer>`
  root.prepend(view)
  const select = root.querySelector('select')!
  data.stops.forEach(([label], i) =>
    select.add(new Option(label + (i === 4 ? ' · approach' : ''), String(i))),
  )
  const progress = root.querySelector('#progress')!,
    speed = root.querySelector('#speed')!
  const assist = root.querySelector<HTMLButtonElement>('#assist')!
  const ctx = root.querySelector<HTMLCanvasElement>('#map')!.getContext('2d')!
  select.value = String(bike.goal)
  select.onchange = () => {
    bike.select(Number(select.value))
    select.blur()
  }
  select.onfocus = bike.stop
  assist.onclick = () => {
    bike.assist = !bike.assist
    assist.setAttribute('aria-pressed', String(bike.assist))
    assist.textContent = bike.assist ? 'Assist on' : 'Steer assist'
    assist.blur()
  }
  function reset() {
    bike.reset()
    select.value = String(bike.goal)
  }
  root.querySelector<HTMLButtonElement>('#reset')!.onclick = reset
  for (const el of root.querySelectorAll<HTMLButtonElement>('[data-key]')) {
    el.onpointerdown = (e) => {
      e.preventDefault()
      el.setPointerCapture(e.pointerId)
      bike.keys.add(el.dataset.key!)
    }
    el.onlostpointercapture = el.onpointercancel = () =>
      bike.keys.delete(el.dataset.key!)
    el.oncontextmenu = (e) => e.preventDefault()
  }
  window.onkeydown = (e) => {
    if (e.target === select || e.ctrlKey || e.altKey || e.metaKey) return
    if (e.code === 'KeyR') reset()
    if (
      [
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'Space',
      ].includes(e.code)
    ) {
      e.preventDefault()
      bike.keys.add(e.code)
    }
  }
  window.onkeyup = (e) => bike.keys.delete(e.code)
  window.onblur = bike.stop
  document.onvisibilitychange = bike.stop
  const roads = new Path2D()
  for (const [a, b] of data.edges) {
    roads.moveTo(...data.points[a])
    roads.lineTo(...data.points[b])
  }
  // Keep the minimap aligned with the collision rings and the rendered pond.
  function outlines(rings: Point[][]) {
    const path = new Path2D()
    for (const ring of rings) {
      path.moveTo(...ring[0])
      for (const pt of ring) path.lineTo(...pt)
      path.closePath()
    }
    return path
  }
  const blocks = outlines(data.houses.map((h) => h[0]))
  const ponds = outlines(data.water)
  function update(line: Point[], distance: number) {
    const [x, n] = bike.p
    ctx.resetTransform()
    ctx.clearRect(0, 0, 320, 320)
    ctx.save()
    ctx.translate(160, 160)
    ctx.rotate(-bike.yaw)
    ctx.scale(1.65, -1.65)
    ctx.translate(-x, -n)
    ctx.fillStyle = '#d8c3a9'
    ctx.fill(blocks)
    ctx.fillStyle = '#82b3bf'
    ctx.fill(ponds)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 15
    ctx.stroke(roads)
    ctx.strokeStyle = '#b09d82'
    ctx.lineWidth = 12
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.stroke(roads)
    ctx.strokeStyle = '#126a59'
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.moveTo(...line[0])
    for (const pt of line) ctx.lineTo(...pt)
    ctx.stroke()
    ctx.fillStyle = '#ab3419'
    ctx.beginPath()
    ctx.arc(...line[line.length - 1], 7, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    ctx.fillStyle = '#b2361a'
    ctx.strokeStyle = 'white'
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.moveTo(160, 133)
    ctx.lineTo(179, 179)
    ctx.lineTo(160, 171)
    ctx.lineTo(141, 179)
    ctx.closePath()
    ctx.stroke()
    ctx.fill()
    const delta = wrap(heading(bike.p, ahead(line, 15)) - bike.yaw)
    const hint =
      Math.abs(delta) > 2
        ? 'Turn around'
        : Math.abs(delta) < 0.36
          ? 'Ahead'
          : delta < 0
            ? 'Bear left'
            : 'Bear right'
    const remain =
      distance > 999
        ? (distance / 1000).toFixed(2) + ' km'
        : Math.round(distance) + ' m'
    progress.textContent = bike.hit
      ? 'Edge · Reverse or turn'
      : distance < 9
        ? Math.abs(bike.speed) < 2
          ? 'Arrived · Choose next stop'
          : 'Slow down to stop'
        : hint + ' · ' + remain + ' remaining'
    speed.textContent =
      (bike.speed < 0 ? 'R  ' : '') +
      Math.round(Math.abs(bike.speed) * 3.6) +
      ' km/h'
  }
  let last = performance.now(),
    hud = -Infinity
  let dirty = true
  window.addEventListener('resize', () => {
    dirty = true
  })
  root.addEventListener('click', () => {
    dirty = true
  })
  select.addEventListener('change', () => {
    dirty = true
  })
  window.addEventListener('keydown', () => {
    dirty = true
  })
  window.addEventListener('blur', () => {
    dirty = true
  })
  function frame(t: number) {
    const dt = Math.max(0, Math.min(0.1, (t - last) / 1000))
    last = t
    if (
      !dirty &&
      !bike.keys.size &&
      !bike.speed &&
      Math.abs(bike.lean) < 0.001
    ) {
      requestAnimationFrame(frame)
      return
    }
    dirty = false
    bike.step(dt)
    const { line, distance } = bike.path()
    draw(dt, line)
    if (t - hud > 80 || !bike.speed) {
      update(line, distance)
      hud = t
    }
    requestAnimationFrame(frame)
  }
  frame(last)
}
start().catch((e) => {
  console.error(e)
  root.innerHTML =
    '<section id="trip">Could not load the ride. <a href="/">Return to Khokana</a></section>'
})
