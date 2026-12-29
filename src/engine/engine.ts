import { templePoint } from '../landmarks/rudrayani'
import { Clearance, nearWall } from './clearance'
import { buildShikali } from '../landmarks/shikali'
import { museum } from '../landmarks/museum'
import {
  dharaSite,
  millSite,
  galleryWay,
  onMonument,
  museumSite,
  grounds,
  falchaAngle,
  onShikaliStructure,
  museumForecourt,
  shikali,
  distanceToShikali,
} from '../world/layout'
import { squareBuilding } from '../landmarks/square'
import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { Builder, buildings, local, V } from './mesh'
import { materials } from './materials'
import { landscape, mustard } from '../world/land'
import { heritage } from '../landmarks/heritage'
import { traffic } from '../simulation/life'
import { rain } from './rain'
import {
  places,
  placeIndex,
  terrain,
  inside,
  type Village,
  type Mode,
  type Weather,
  type DEM,
  type Point,
} from '../world/data'

const clamp = T.MathUtils.clamp
const dharaView = local(dharaSite.x, 0, -dharaSite.n, dharaSite.angle)
export const squareViews = [
  {
    id: 'square',
    title: 'Across the square',
    eye: [31.5, 33, 2],
    target: [9, 1, -3.4],
    width: 0.86,
  },
  {
    id: 'chaitya',
    title: 'Rudrayani chaitya',
    eye: [20.6, 3.75, 4.6],
    target: [9.3, 2.05, 4.3],
    width: 0.78,
  },
  {
    id: 'lane',
    title: 'Thalachhi Marg',
    eye: [24, 2.05, 6.35],
    target: [6, 2.7, -3.9],
    width: 1.09,
  },
  {
    id: 'corner',
    title: 'Pond junction',
    eye: [7.06, 2.05, -3.57],
    target: [6, 2.75, -17.4],
    width: 1.02,
  },
  {
    id: 'pond',
    title: 'Dey Pukhu bank',
    eye: [20.6, 2.35, -16.8],
    target: [23.5, 2.7, -25.3],
    width: 1.04,
  },
  {
    id: 'dhungedhara',
    title: 'Dhungedhara',
    eye: dharaView(0.3, 2.1, 2.89),
    target: dharaView(0, 1.28, 0.16),
    width: 1.02,
  },
  {
    id: 'residents',
    title: 'Neighbours in the square',
    eye: [15.37, 1.43, -4.83],
    target: [13.16, 0.98, -8.52],
    width: 0.43,
  },
  {
    id: 'rudrayani-entrance',
    title: 'Rudrayani entrance',
    eye: templePoint(0, 2.3, 11.9),
    target: templePoint(0, 2.86, 3.85),
    width: 0.91,
  },
  {
    id: 'rudrayani-gajur',
    title: 'Rudrayani gajur',
    eye: templePoint(1.85, 17.85, 5.06),
    target: templePoint(0, 17.04, 0),
    width: 0.54,
  },
] as const
type SquareView = (typeof squareViews)[number]
export class Atlas {
  mode: Mode = '3D View'
  hour = 15.5
  weather: Weather = 'Clear'
  spin = false
  markers = true
  keys = new Set<string>()
  yaw = 0
  pitch = 0
  scene = new T.Scene()
  cam = new T.PerspectiveCamera(42, 1, 0.14, 3600)
  renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  controls: OrbitControls
  ground
  private roofs = new Clearance()
  private lastOrbit?: T.Vector3
  private pendingFrame: WebGLSync | null = null
  private reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private shikaliBuilt = false
  private museumLight
  private updateTrees
  private life
  private rain
  private mobileRatio = 1.35
  private slowFrames = 0
  private last = performance.now()
  private frameId = 0
  private start = new V(70, 47, -23)
  private focus = new V(5, 4.7, -5)
  private eye = this.start.clone()
  private anchor = this.focus.clone()
  private fly?: {
    from: T.Vector3
    at: T.Vector3
    eye: T.Vector3
    to: T.Vector3
    start: number
  }
  private zenith = new T.Color()
  private sun = new T.DirectionalLight()
  private fill = new T.HemisphereLight()
  private lamp = new T.PointLight(0xff993b, 0, 36, 1.48)
  private m = materials()
  private drag?: [number, number, number]
  private events = new AbortController()
  private pins: HTMLElement[]
  private compass: HTMLElement | null
  private minimap: HTMLCanvasElement | null
  private map = document.createElement('canvas')
  private water: Point[][]
  private lots
  private elapsed = 0
  constructor(
    public host: HTMLElement,
    public data: Village,
    dem: DEM,
    land: T.Texture,
    paving: T.Texture,
  ) {
    const { scene, cam, renderer, sun, fill } = this,
      canvas = renderer.domElement
    this.data = data = {
      ...data,
      buildings: data.buildings.filter((h) => !museumForecourt.has(h[4])),
    }
    this.ground = terrain(dem, data)
    this.pins = Array.from(document.querySelectorAll('.pin'))
    this.compass = document.querySelector('#needle')
    this.minimap = document.querySelector('#mini')
    this.drawMap()
    this.water = data.areas
      .filter(([, kind]) => kind === 'water')
      .map(([p]) => p)
    this.lots = data.buildings
      .filter((house) => house[4] !== galleryWay)
      .map(([p]) => {
        const xs = p.map((a) => a[0]),
          ys = p.map((a) => a[1])
        return {
          p,
          x: Math.min(...xs),
          u: Math.max(...xs),
          n: Math.min(...ys),
          v: Math.max(...ys),
        }
      })
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFSoftShadowMap
    renderer.shadowMap.autoUpdate = false
    host.append(canvas)
    canvas.setAttribute('aria-label', 'Interactive 3D model of Khokana')
    scene.background = new T.Color(0xfceacd)
    scene.fog = new T.FogExp2(0xffead1, 0.004)
    const sky = new T.Mesh(
      new T.SphereGeometry(2200, 32, 16),
      new T.ShaderMaterial({
        uniforms: {
          horizon: { value: scene.fog.color },
          topColor: { value: this.zenith },
        },
        side: T.BackSide,
        depthWrite: false,
        vertexShader:
          'varying float y;void main(){y=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `uniform vec3 horizon;uniform vec3 topColor;varying float y;
 void main(){gl_FragColor=vec4(mix(horizon,topColor,smoothstep(-.015,.75,y)),1.);
 #include <colorspace_fragment>
 }`,
      }),
    )
    sky.renderOrder = -1
    scene.add(sky)
    sun.castShadow = true
    const shadowSize = innerWidth < 760 ? 1536 : 2048
    sun.shadow.mapSize.set(shadowSize, shadowSize)
    Object.assign(sun.shadow.camera, {
      left: -63,
      right: 63,
      top: 63,
      bottom: -63,
      near: 0.5,
      far: 550,
    })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.bias = -0.000095
    sun.shadow.normalBias = 0.026
    this.lamp.position.set(8, 7, -4)
    scene.add(sun, sun.target, fill, this.lamp)
    const b = new Builder(scene, this.m, this.ground)
    this.updateTrees = landscape(b, data, land, paving)
    b.clearance = this.roofs
    b.beginBuilding()
    this.museumLight = museum(b)
    buildings(
      b,
      data,
      (builder, house) =>
        house[4] === museumSite.way || squareBuilding(builder, house),
    )
    heritage(b)
    b.clearance = undefined
    mustard(b)
    this.life = traffic(scene, data, this.ground)
    this.rain = rain(scene)
    this.light(this.hour, this.weather)
    cam.position.copy(this.start)
    const ctrl = (this.controls = new OrbitControls(cam, canvas))
    ctrl.target.copy(this.focus)
    Object.assign(ctrl, {
      maxPolarAngle: 1.42,
      minDistance: 12,
      maxDistance: 1100,
      screenSpacePanning: false,
      enableDamping: true,
      dampingFactor: 0.14,
      autoRotateSpeed: 0.55,
    })
    ctrl.addEventListener('start', () => {
      this.fly = undefined
    })
    ctrl.update()
    const opt = { signal: this.events.signal }
    window.addEventListener('resize', this.resize, opt)
    window.addEventListener('blur', () => this.keys.clear(), opt)
    window.addEventListener(
      'keydown',
      (e) => {
        if (this.mode === 'Walk' && !(e.target instanceof HTMLInputElement)) {
          if (e.code === 'Space') {
            if (
              e.target instanceof HTMLButtonElement &&
              e.target.matches(':focus-visible')
            )
              return
            e.preventDefault()
            if (!e.repeat) this.jump()
            return
          }
          if (e.code.startsWith('Arrow')) e.preventDefault()
          this.keys.add(e.code)
        }
      },
      opt,
    )
    window.addEventListener('keyup', (e) => this.keys.delete(e.code), opt)
    canvas.addEventListener(
      'pointerdown',
      (e) => {
        if (this.mode === 'Walk') {
          canvas.setPointerCapture(e.pointerId)
          this.drag = [e.clientX, e.clientY, e.pointerId]
        }
      },
      opt,
    )
    canvas.addEventListener(
      'pointermove',
      (e) => {
        if (!this.drag || this.drag[2] !== e.pointerId) return
        this.yaw -= (e.clientX - this.drag[0]) * 0.005
        this.pitch = clamp(
          this.pitch - (e.clientY - this.drag[1]) * 0.005,
          -1.29,
          1.4,
        )
        this.drag = [e.clientX, e.clientY, e.pointerId]
      },
      opt,
    )
    canvas.addEventListener(
      'lostpointercapture',
      () => (this.drag = undefined),
      opt,
    )
    this.resize()
    this.frame()
  }
  // Adds the residents once their model has downloaded.
  addPeople(people: GLTF) {
    this.life.populate(people)
  }
  private square?: SquareView
  private millClose = false
  private touring = false
  private portraitOffset = 0.16
  private projection() {
    const { cam, controls } = this
    const street = this.mode === '3D View' && this.square
    controls.minDistance = street ? 2.3 : 12
    controls.maxPolarAngle = street ? 1.62 : 1.42
    const width = this.square?.width ?? 0.77
    cam.fov =
      this.mode === 'Walk'
        ? 69
        : street
          ? clamp((2 * Math.atan(width / cam.aspect) * 180) / Math.PI, 42, 100)
          : 42
    cam.clearViewOffset()
    // Frame the subject above the story card on tall phone displays.
    if (
      this.touring &&
      !street &&
      !this.millClose &&
      cam.aspect < 0.78 &&
      this.mode === '3D View'
    )
      cam.setViewOffset(
        innerWidth,
        innerHeight,
        0,
        innerHeight * this.portraitOffset,
        innerWidth,
        innerHeight,
      )
    if (this.millClose && this.mode === '3D View') {
      controls.minDistance = 1
      cam.fov = clamp(54 / cam.aspect, 54, 96)
      if (cam.aspect < 1)
        cam.setViewOffset(
          innerWidth,
          innerHeight,
          0,
          innerHeight * 0.1,
          innerWidth,
          innerHeight,
        )
    }
    cam.updateProjectionMatrix()
  }
  showSquare(view: SquareView) {
    this.touring = false
    this.millClose = false
    this.square = view
    this.fly = undefined
    this.controls.target.fromArray(view.target)
    this.cam.position.fromArray(view.eye)
    this.projection()
    this.controls.update()
  }
  resize = () => {
    const { cam, renderer } = this
    cam.aspect = innerWidth / innerHeight
    this.projection()
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, innerWidth < 760 ? this.mobileRatio : 1.65),
    )
    renderer.setSize(innerWidth, innerHeight)
  }
  light(hour: number, w: Weather) {
    this.hour = hour
    this.weather = w
    const { sun, fill, scene } = this
    const day = clamp(Math.min(hour - 5, 19.5 - hour) / 2.3, 0, 1),
      overcast = w !== 'Clear'
    this.museumLight(day)
    const sunAngle = ((hour - 12) / 12) * Math.PI
    const offset = new V(
      -Math.sin(sunAngle),
      Math.max(0.24, Math.cos(sunAngle)),
      0.36,
    )
      .normalize()
      .multiplyScalar(213)
    sun.position.copy(sun.target.position).add(offset)
    sun.color.set(0xff9e61).lerp(new T.Color(0xfff1df), day)
    sun.intensity = (overcast ? 0.62 : 2.1) * day + 0.13
    fill.color
      .set(0xa5b2ea)
      .lerp(new T.Color(overcast ? 0xdbe5f0 : 0xe3efff), day)
    fill.groundColor.set(overcast ? 0xa9a6ae : 0xe3d6cb)
    fill.intensity = 0.48 + day * 1.36
    const fog = scene.fog as T.FogExp2
    fog.color
      .set(0x222844)
      .lerp(
        new T.Color(
          w === 'Fog' ? 0xdddcd5 : w === 'Rain' ? 0x9babbb : 0xffbc8a,
        ),
        Math.min(day * 2, 1),
      )
    if (!overcast) fog.color.lerp(new T.Color(0xf2f0ee), day)
    fog.density = w === 'Fog' ? 0.012 : w === 'Rain' ? 0.006 : 0.0034
    this.zenith
      .set(0x0c1235)
      .lerp(new T.Color(overcast ? 0x8b9baa : 0x98bce0), day)
    ;(scene.background as T.Color).copy(fog.color)
    this.lamp.intensity = 125 * (1 - day)
    this.m.lit.map = day < 0.6 ? this.m.night : this.m.day
    this.m.lit.emissive.set(0xfdaa49).multiplyScalar((1 - day) * 0.95)
    this.m.lit.emissiveMap = this.m.glow
    this.renderer.shadowMap.needsUpdate = true
  }
  get position(): Point {
    const p = this.mode === 'Walk' ? this.cam.position : this.controls.target
    return [p.x, -p.z]
  }
  private clear(x: number, n: number) {
    if (
      (Math.max(Math.abs(x), Math.abs(n)) > 498 &&
        distanceToShikali(x, n) > shikali.radius) ||
      onShikaliStructure(x, n) ||
      Math.hypot(x, n) < 5.5 ||
      onMonument(x, n) ||
      Math.hypot(x - 12.58, n + 4.91) < 0.8
    )
      return false
    if (this.water.some((p) => inside(x, n, p))) return false
    return !this.lots.some(
      (l) =>
        x >= l.x - 0.4 &&
        x <= l.u + 0.4 &&
        n >= l.n - 0.4 &&
        n <= l.v + 0.4 &&
        nearWall(x, n, l.p),
    )
  }
  setMode(m: Mode, stop?: number) {
    if (this.mode === m) return
    if (this.mode === '3D View') {
      this.eye.copy(this.cam.position)
      this.anchor.copy(this.controls.target)
    }
    this.fly = undefined
    this.mode = m
    this.projection()
    this.controls.enabled = m === '3D View'
    this.keys.clear()
    this.running = false
    if (m === 'Walk') this.walkAt(stop)
    if (m === '3D View') {
      this.cam.position.copy(this.eye)
      this.controls.target.copy(this.anchor)
      this.controls.update()
      if (stop !== undefined) this.go(stop)
    }
  }
  private walkAt(i?: number) {
    this.lift = this.velocity = 0
    const dest = places[i ?? placeIndex('temple')]
    let [x, n] = dest.walk
    let [a, c] = dest.at
    if (i === undefined && this.square) {
      // Lower the aerial overview onto the open lane, clear of the roofs.
      const overview = this.square.id === 'square' && this.eye.y > 10
      x = overview ? 19 : this.eye.x
      n = overview ? -3.25 : -this.eye.z
      a = this.anchor.x
      c = -this.anchor.z
    } else if (
      i === undefined &&
      Math.hypot(this.anchor.x, this.anchor.z) > 35
    ) {
      a = this.anchor.x
      c = -this.anchor.z
      x = a
      n = c
    }
    if (!this.clear(x, n)) {
      for (let j = 0; j < 300; j++) {
        const radius = 0.8 * Math.sqrt(j)
        const u = x + radius * Math.sin(j * 2.4),
          v = n + radius * Math.cos(j * 2.4)
        if (this.clear(u, v)) {
          x = u
          n = v
          break
        }
      }
    }
    this.cam.position.set(x, this.ground(x, n) + 1.72, -n)
    this.yaw = Math.hypot(x - a, n - c) < 0.1 ? 0 : Math.atan2(x - a, c - n)
    this.pitch =
      i === undefined && this.square
        ? 0.1
        : i === undefined || dest.id === 'temple'
          ? 0.39
          : 0
  }
  private lift = 0
  private velocity = 0
  running = false
  jump() {
    if (this.mode === 'Walk' && this.lift === 0 && this.velocity === 0)
      this.velocity = 4.65
  }
  private move(dt: number) {
    const key = (k: string) => Number(this.keys.has(k)),
      cam = this.cam
    this.yaw += (key('ArrowLeft') - key('ArrowRight')) * dt * 1.75
    const forward =
        key('KeyW') + key('ArrowUp') - key('KeyS') - key('ArrowDown'),
      side = key('KeyD') - key('KeyA')
    const run = this.running || key('ShiftLeft') || key('ShiftRight')
    const speed =
      (dt * (run ? 6 : 2.7)) / Math.max(1, Math.hypot(forward, side))
    const a = Math.sin(this.yaw),
      c = Math.cos(this.yaw),
      p = cam.position
    const x = p.x + speed * (side * c - forward * a),
      z = p.z - speed * (forward * c + side * a)
    if (this.clear(x, -p.z)) p.x = x
    if (this.clear(p.x, -z)) p.z = z
    this.lift = Math.max(0, this.lift + this.velocity * dt - 4.905 * dt * dt)
    this.velocity = this.lift ? this.velocity - 9.81 * dt : 0
    p.y = this.ground(p.x, -p.z) + 1.72 + this.lift
    cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
  }
  private glide(to: T.Vector3, eye: T.Vector3) {
    eye = eye.clone()
    this.millClose = false
    this.square = undefined
    this.projection()
    this.lastOrbit = undefined
    if (this.reduced.matches) {
      this.fly = undefined
      this.renderer.domElement.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 160,
        easing: 'ease-out',
      })
      this.controls.target.copy(to)
      this.cam.position.copy(eye)
      this.controls.update()
      return
    }
    // Start descending only toward a destination already clear of roofs.
    eye.y = Math.max(
      eye.y,
      this.roofs.floor(eye.x, eye.z, this.ground(eye.x, -eye.z) + 3),
    )
    this.fly = {
      to,
      eye,
      from: this.cam.position.clone(),
      at: this.controls.target.clone(),
      start: performance.now(),
    }
  }
  inspectMill(stage: number) {
    const { x, n, angle } = millSite
    const u = [-2.2, -1.02, 0.56, 1.38][stage]
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const at = (v: number, h: number) =>
      new V(x + u * c + v * s, this.ground(x, n) + h, -n - u * s + v * c)
    const eye = at(2.79, 2.06),
      target = at(stage === 3 ? 1.35 : 0.92, [1, 0.98, 1.12, 0.59][stage])
    if (!this.clear(eye.x, -eye.z)) return
    this.fly = undefined
    this.spin = false
    if (this.mode === 'Walk') {
      this.cam.position.copy(eye)
      this.yaw = angle
      this.pitch = -Math.atan2(
        eye.y - target.y,
        Math.hypot(eye.x - target.x, eye.z - target.z),
      )
      return
    }
    this.millClose = true
    this.projection()
    this.controls.target.copy(target)
    this.cam.position.copy(eye)
    this.controls.update()
  }
  viewGrounds(view: 'grounds' | 'falcha' | 'grove') {
    const [u, v] = view === 'grounds' ? grounds.temple : grounds[view]
    const x = shikali.x + u,
      n = shikali.n - v
    const target = new V(
      x,
      this.ground(x, n) + (view === 'falcha' ? 2.45 : 0.4),
      -n,
    )
    const portrait = innerWidth < 670
    if (view === 'falcha' && !portrait) {
      target.x -= 2.35 * Math.cos(falchaAngle)
      target.z += 2.35 * Math.sin(falchaAngle)
    }
    const offset =
      view === 'falcha'
        ? new V(
            20 * Math.sin(falchaAngle),
            2.6,
            20 * Math.cos(falchaAngle),
          ).multiplyScalar(portrait ? 2.55 : 1.29)
        : view === 'grove'
          ? new V(0, 20, 6).multiplyScalar(portrait ? 2.25 : 1)
          : portrait
            ? new V(155, 167, 35)
            : new V(49, 76, 67)
    this.glide(target, target.clone().add(offset))
  }
  go(i: number) {
    this.touring = true
    if (places[i].id === 'shikali' && !this.shikaliBuilt) {
      buildShikali(new Builder(this.scene, this.m, this.ground, this.roofs))
      this.shikaliBuilt = true
      this.renderer.shadowMap.needsUpdate = true
    }
    if (this.mode === 'Walk') {
      this.walkAt(i)
      return
    }
    const {
      at: [x, n],
      height,
      eye: [e, h, v],
    } = places[i]
    const focus = new V(
      x,
      this.ground(x, n) + height * (places[i].id === 'light' ? 0.64 : 0.45),
      -n,
    )
    // Keep tall landmarks below the mode bar and above the story card.
    const id = places[i].id
    this.portraitOffset =
      id === 'temple' ? 0.1 : id === 'shikali' ? 0.105 : 0.16
    const offset = new V(e, h, -v)
    if (innerWidth < 670) {
      if (id === 'light') {
        // Leave the right-hand zoom rail clear of the facade.
        focus.x -= 2.5
        focus.z -= 1.8
        offset.set(34, 22, -47)
      } else
        offset.multiplyScalar(
          id === 'temple' ? 2 : id === 'shikali' ? 2.38 : 1.68,
        )
    } else if (id === 'shikali') offset.multiplyScalar(1.13)
    this.glide(focus, focus.clone().add(offset))
  }
  home() {
    this.touring = false
    if (this.mode === 'Walk') {
      this.square = undefined
      this.walkAt(placeIndex('temple'))
    } else this.glide(this.focus, this.start)
  }
  orient() {
    if (this.mode === 'Walk') {
      this.yaw = this.pitch = 0
      return
    }
    const t = this.controls.target.clone(),
      v = this.cam.position.clone().sub(t)
    this.glide(t, t.clone().add(new V(0, v.y, Math.hypot(v.x, v.z))))
  }
  zoom(mult: number) {
    const p = this.controls.target
    this.fly = undefined
    this.cam.position
      .sub(p)
      .multiplyScalar(mult)
      .clampLength(this.controls.minDistance, 1100)
      .add(p)
  }
  private drawMap() {
    this.map.width = this.map.height = 1200
    const c = this.map.getContext('2d')!
    c.translate(600, 600)
    c.fillStyle = '#eee3cb'
    c.fillRect(-600, -600, 1200, 1200)
    function draw(p: Point[], color: string, w = 0) {
      c.beginPath()
      p.forEach(([x, y]) => c.lineTo(x, -y))
      if (w) {
        c.strokeStyle = color
        c.lineWidth = w
        c.stroke()
      } else {
        c.fillStyle = color
        c.fill()
      }
    }
    for (const [p, k] of this.data.areas)
      draw(p, k === 'water' ? '#71aaa8' : k === 'town' ? '#e0c8a5' : '#bec494')
    for (const [p] of this.data.buildings) draw(p, '#b08a71')
    for (const [p, w] of this.data.roads) draw(p, '#fffcf1', w + 1)
  }
  private overlay() {
    const { cam } = this
    const [x, n] = this.position
    const forward = cam.getWorldDirection(new V())
    const yaw = Math.atan2(forward.x, -forward.z)
    if (this.compass) this.compass.style.transform = 'rotate(' + -yaw + 'rad)'
    if (this.minimap) {
      const c = this.minimap.getContext('2d')!
      c.save()
      c.translate(165, 110)
      c.scale(1.55, 1.55)
      c.fillStyle = '#bdc990'
      c.fillRect(-110, -74, 220, 148)
      if (distanceToShikali(x, n) < 400) {
        c.save()
        c.translate(shikali.x - x, n - shikali.n)
        c.fillStyle = '#dce0ac'
        c.beginPath()
        c.arc(0, 0, 52, 0, Math.PI * 2)
        c.fill()
        c.fillStyle = '#984a32'
        for (const site of Object.values(grounds)) {
          if (site.length === 4) {
            c.save()
            c.translate(site[0], site[1])
            if (site === grounds.falcha) c.rotate(-falchaAngle)
            c.fillRect(-site[2] / 2, -site[3] / 2, site[2], site[3])
            c.restore()
          } else {
            c.fillStyle = '#456632'
            c.beginPath()
            c.arc(site[0], site[1], site[2], 0, Math.PI * 2)
            c.fill()
            if (site === grounds.grove) {
              c.beginPath()
              c.fillStyle = '#69b7bc'
              c.arc(site[0], site[1], 4.46, 0, Math.PI * 2)
              c.fill()
            }
          }
        }
        c.restore()
      } else {
        c.drawImage(this.map, -600 - x, -600 + n)
        c.fillStyle = '#883620'
        c.fillRect(-101, -66, 65, 19)
        c.fillStyle = 'white'
        c.font = 'bold 13px sans-serif'
        c.fillText('↖ Shikali', -96, -52)
      }
      c.rotate(yaw)
      c.fillStyle = '#aa3d25aa'
      c.beginPath()
      c.moveTo(0, 0)
      c.arc(0, 0, 38, -2.06, -1.08)
      c.fill()
      c.fillStyle = '#aa3d25'
      c.strokeStyle = 'white'
      c.lineWidth = 2
      c.beginPath()
      c.arc(0, 0, 6, 0, 7)
      c.fill()
      c.stroke()
      c.restore()
    }
    const occupied: number[][] = []
    this.pins.forEach((el, i) => {
      const {
        at: [a, b],
        height,
      } = places[i]
      const v = new V(a, this.ground(a, b) + height, -b)
      const d = v.distanceTo(cam.position)
      v.project(cam)
      const u = ((v.x + 1) * innerWidth) / 2,
        y = ((1 - v.y) * innerHeight) / 2
      const show =
        (places[i].id === 'shikali'
          ? distanceToShikali(x, n) < 200
          : distanceToShikali(x, n) > 450) &&
        this.markers &&
        this.mode !== 'Satellite' &&
        d > 10 &&
        (this.mode !== 'Walk' || d < 60) &&
        v.z < 1 &&
        v.z > 0 &&
        u > 62 &&
        u < innerWidth - 66 &&
        y > 148 &&
        y < innerHeight - 28 &&
        !occupied.some(
          ([x, z]) => Math.abs(x - u) < 160 && Math.abs(z - y) < 58,
        )
      el.hidden = !show
      if (show) {
        occupied.push([u, y])
        el.style.left = u + 'px'
        el.style.top = y + 'px'
      }
    })
  }
  private frame = () => {
    this.frameId = requestAnimationFrame(this.frame)
    const now = performance.now(),
      dt = Math.min((now - this.last) * 0.001, 0.1)
    this.last = now
    if (this.mode === 'Satellite' || document.hidden) return
    // Back off fragment work after sustained slow frames, not a single
    // compilation hitch. Never override a smaller native device scale.
    if (innerWidth < 760 && this.mobileRatio > 1 && devicePixelRatio > 1) {
      this.slowFrames = Math.max(0, this.slowFrames + (dt > 0.045 ? 1 : -1))
      if (this.slowFrames >= 30) {
        this.mobileRatio = 1
        this.resize()
      }
    }
    this.elapsed += dt
    const { cam, controls: ctrl, sun } = this
    if (this.mode === 'Walk') this.move(dt)
    else {
      if (this.fly) {
        const { start, from, eye, at, to } = this.fly
        const length = from.distanceTo(eye)
        const t = clamp(
            (now - start) / (1250 + Math.min(1250, length * 1.25)),
            0,
            1,
          ),
          s = t * t * (3 - 2 * t)
        ctrl.target.lerpVectors(at, to, s)
        cam.position.lerpVectors(from, eye, s)
        cam.position.y +=
          Math.sin(s * Math.PI) * Math.min(225, 6 + length * 0.48)
        if (t === 1) this.fly = undefined
      }
      ctrl.autoRotate = this.spin && !this.fly && !this.reduced.matches
      if (!this.fly) {
        const d = distanceToShikali(ctrl.target.x, -ctrl.target.z)
        if (this.shikaliBuilt && d < 680) {
          const scale = Math.min(1, shikali.radius / Math.max(0.01, d))
          ctrl.target.x = shikali.x + (ctrl.target.x - shikali.x) * scale
          ctrl.target.z = -shikali.n + (ctrl.target.z + shikali.n) * scale
        } else {
          ctrl.target.x = clamp(ctrl.target.x, -495, 495)
          ctrl.target.z = clamp(ctrl.target.z, -495, 495)
        }
        const h = this.ground(ctrl.target.x, -ctrl.target.z)
        // A preset may focus on the crown above the normal pan range.
        const ceiling = Math.max(h + 12, this.square?.target[1] ?? 0)
        ctrl.target.y = clamp(ctrl.target.y, h + 0.3, ceiling)
        if (Math.max(Math.abs(cam.position.x), Math.abs(cam.position.z)) < 600)
          cam.position.y = Math.max(
            cam.position.y,
            this.ground(cam.position.x, -cam.position.z) + 1.5,
          )
      }
      ctrl.update(dt)
    }
    const orbit = this.mode === '3D View' && !this.square && !this.millClose
    if (orbit) {
      const p = cam.position
      const floor = (x: number, z: number) =>
        this.roofs.floor(x, z, this.ground(x, -z) + 3)
      const min = floor(p.x, p.z)
      if (
        !this.fly &&
        this.lastOrbit &&
        !this.reduced.matches &&
        min > this.lastOrbit.y + dt * 24
      ) {
        // A fast drag can cross the entire easing zone in one event. Slow
        // horizontal travel while climbing instead of snapping up a storey.
        const limit = this.lastOrbit.y + dt * 24
        const requested = p.clone()
        let lo = 0,
          hi = 1
        for (let j = 0; j < 9; j++) {
          const mid = (lo + hi) / 2
          p.lerpVectors(this.lastOrbit, requested, mid)
          if (floor(p.x, p.z) > limit) hi = mid
          else lo = mid
        }
        p.lerpVectors(this.lastOrbit, requested, lo)
        p.y = Math.max(limit, p.y)
      } else p.y = Math.max(p.y, min)
      cam.lookAt(ctrl.target)
      if (!this.fly) (this.lastOrbit ??= new V()).copy(p)
    } else this.lastOrbit = undefined
    const [a, n] = this.position
    if (sun.target.position.distanceTo(new V(a, this.ground(a, n), -n)) > 32) {
      sun.target.position.set(a, this.ground(a, n), -n)
      this.light(this.hour, this.weather)
    }
    const fog = this.scene.fog as T.FogExp2
    const distance =
      this.mode === 'Walk' ? 0 : cam.position.distanceTo(ctrl.target)
    fog.density =
      (this.weather === 'Fog'
        ? 0.012
        : this.weather === 'Rain'
          ? 0.006
          : 0.0034) * Math.min(1, 104 / Math.max(1, distance))
    this.updateTrees(cam.position)
    this.life.update(this.elapsed, dt, cam)
    this.rain(cam, this.weather === 'Rain', dt)
    // Keep UI input and camera updates responsive on software WebGL.
    // Avoid queueing another expensive draw while a slow GPU is busy.
    const gl = this.renderer.getContext() as WebGL2RenderingContext
    if (this.pendingFrame) {
      if (gl.clientWaitSync(this.pendingFrame, 0, 0) === gl.TIMEOUT_EXPIRED)
        return
      gl.deleteSync(this.pendingFrame)
      this.pendingFrame = null
    }
    this.renderer.render(this.scene, cam)
    if (dt > 0.06)
      this.pendingFrame = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    this.overlay()
  }
  dispose() {
    cancelAnimationFrame(this.frameId)
    this.events.abort()
    if (this.pendingFrame)
      (this.renderer.getContext() as WebGL2RenderingContext).deleteSync(
        this.pendingFrame,
      )
    this.controls.dispose()
    this.scene.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.LineSegments) {
        o.geometry.dispose()
        o.material.map?.dispose()
        o.material.dispose()
        if (o instanceof T.InstancedMesh) o.dispose()
        if (o instanceof T.SkinnedMesh) o.skeleton.dispose()
      }
    })
    this.m.day.dispose()
    this.m.night.dispose()
    this.m.glow.dispose()
    this.sun.shadow.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
