import { Sound } from './sound'
import { Story } from './stories'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { TextureLoader } from 'three'
import {
  Box,
  Footprints,
  Layers,
  Sun,
  Moon,
  CloudRain,
  CloudFog,
  ChevronDown,
  Info,
  Plus,
  Minus,
  LocateFixed,
  MapPin,
  MapPinOff,
  RotateCw,
  Route,
  ArrowRight,
  ArrowLeft,
  X,
  House,
  Waves,
  Wheat,
  Droplets,
  Landmark,
  Download,
  Mouse,
  Move,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  BookOpen,
} from 'lucide-react'
import {
  places,
  placeIndex,
  type Village,
  type Mode,
  type Weather,
  type Point,
} from '../world/data'
import { Atlas, squareViews } from '../engine/engine'
import { Satellite } from './Satellite'
import { Modal } from './Modal'
import './style.css'

const modes = [Box, Footprints, Layers]
const icons = {
  temple: Landmark,
  pond: Waves,
  oil: House,
  kha: Waves,
  fields: Wheat,
  hiti: Droplets,
  light: House,
  shikali: Landmark,
}
const weatherIcons = { Clear: Sun, Rain: CloudRain, Fog: CloudFog }
function clock(time: number) {
  const n = Math.floor(time),
    minutes = Math.floor((time - n) * 60)
  return (
    (n % 12 || 12) +
    ':' +
    String(minutes).padStart(2, '0') +
    (time < 12 ? ' AM' : ' PM')
  )
}
const routes = [
  places.map((_, i) => i),
  ['temple', 'oil', 'fields'].map(placeIndex),
  ['pond', 'kha', 'hiti'].map(placeIndex),
]
function App() {
  const host = useRef<HTMLDivElement>(null),
    view = useRef<Atlas | null>(null)
  const [data, setData] = useState<Village>(),
    [error, setError] = useState('')
  const [mode, setMode] = useState<Mode>('3D View'),
    [menu, setMenu] = useState(''),
    [spin, setSpin] = useState(false),
    [running, setRunning] = useState(false),
    [pins, setPins] = useState(true),
    [squareLabels, setSquareLabels] = useState(false),
    [square, setSquare] = useState(() =>
      squareViews.find(
        (v) => v.id === new URLSearchParams(location.search).get('view'),
      ),
    )
  const [time, setTime] = useState(15.5),
    [play, setPlay] = useState(false),
    [weather, setWeather] = useState<Weather>('Clear')
  const [stop, setStop] = useState(() =>
      square
        ? -1
        : placeIndex(new URLSearchParams(location.search).get('story') ?? ''),
    ),
    [tour, setTour] = useState(0),
    [focus, setFocus] = useState<Point>([0, 0])
  const Icon =
    weather === 'Clear' && (time < 6 || time >= 19)
      ? Moon
      : weatherIcons[weather]
  const place = places[stop],
    route = routes[tour],
    idx = route.indexOf(stop)
  const labels = square ? squareLabels : pins
  const sat = mode === 'Satellite',
    walking = mode === 'Walk'
  useEffect(() => {
    let closed = false
    Promise.all([
      fetch('/village.json').then((r) => r.json()),
      fetch('/height.json').then((r) => r.json()),
      new TextureLoader().loadAsync('/land.webp'),
      new TextureLoader().loadAsync(
        innerWidth < 760 ? '/chwe-small.webp' : '/chwe.webp',
      ),
    ])
      .then(([d, dem, tex, paving]) => {
        if (!closed) {
          view.current = new Atlas(host.current!, d, dem, tex, paving)
          if (square) view.current.showSquare(square)
          else if (stop >= 0) view.current.go(stop)
          setData(d)
          if (new URLSearchParams(location.search).get('view') === 'streets')
            switchMode('Satellite')
          // Show the village first, then bring in the people (1.9 MB).
          new GLTFLoader()
            .loadAsync('/residents.glb')
            .then((people) => {
              if (!closed) view.current?.addPeople(people)
            })
            .catch((e) => console.warn('Residents unavailable', e))
        }
      })
      .catch((e) => {
        console.error(e)
        setError(
          'The village could not load. Check the local map files and enable WebGL 2, then reload.',
        )
      })
    return () => {
      closed = true
      view.current?.dispose()
    }
  }, [])
  useEffect(() => {
    if (play) {
      const id = setInterval(() => setTime((t) => (t + 0.25) % 24), 850)
      return () => clearInterval(id)
    }
  }, [play])
  useEffect(() => view.current?.light(time, weather), [time, weather])
  useEffect(() => {
    if (view.current) {
      view.current.markers = labels && !sat
      view.current.spin = spin
    }
  }, [labels, spin, sat, data])
  function switchMode(m: Mode) {
    if (m === 'Satellite' && mode !== m)
      setFocus(view.current?.position ?? [0, 0])
    view.current?.setMode(m, stop < 0 ? undefined : stop)
    setMode(m)
    if (m !== mode) setRunning(false)
    if (m === 'Walk' && document.activeElement instanceof HTMLButtonElement)
      document.activeElement.blur()
    setMenu('')
    setSpin(false)
  }
  function selectSquare(next?: (typeof squareViews)[number]) {
    if (!next && !square) return
    setSquare(next)
    const url = new URL(location.href)
    if (next) {
      setMenu('')
      setSpin(false)
      view.current?.showSquare(next)
      url.searchParams.set('view', next.id)
    } else url.searchParams.delete('view')
    history.replaceState(null, '', url)
  }
  function stepSquare(delta: number) {
    if (!square) return
    const index =
      (squareViews.indexOf(square) + delta + squareViews.length) %
      squareViews.length
    selectSquare(squareViews[index])
  }
  function storyUrl(i: number) {
    const url = new URL(location.href)
    if (i < 0) url.searchParams.delete('story')
    else url.searchParams.set('story', places[i].id)
    history.replaceState(null, '', url)
  }
  function close() {
    storyUrl(-1)
    selectSquare()
    setStop(-1)
    setMenu('')
    if (!sat) view.current?.home()
  }
  function go(i: number, routeId = tour) {
    setSpin(false)
    setMenu('')
    selectSquare()
    storyUrl(i)
    setTour(routeId)
    setStop(i)
    view.current?.go(i)
  }
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (menu) setMenu('')
        else if (mode !== '3D View') switchMode('3D View')
        else close()
      }
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  })
  function toggle(m: string) {
    setMenu(menu === m ? '' : m)
  }
  return (
    <main>
      <div
        className="scene"
        ref={host}
        onPointerDown={() => {
          setMenu('')
          setSpin(false)
        }}
      />
      <div className="pins" hidden={sat}>
        {places.map((p, i) => {
          const I = icons[p.id]
          return (
            <button
              key={p.id}
              className={
                'pin ' +
                (i === stop || (!place && p.id === 'temple') ? 'active' : '')
              }
              onClick={() => go(i, 0)}
            >
              <I size={16} />
              {p.name}
              <i />
            </button>
          )
        })}
      </div>
      {sat && data && <Satellite focus={focus} data={data} />}
      <header>
        <div className="paper brand">
          <img src="/pagoda.svg" alt="" />
          <div>
            <h1>Khokana</h1>
            <small>Lalitpur, Nepal</small>
          </div>
          <button
            aria-label="About and controls"
            onClick={() => toggle('about')}
          >
            <Info size={18} />
          </button>
        </div>
        <nav className="paper" aria-label="View mode">
          {(['3D View', 'Walk', 'Satellite'] as Mode[]).map((m, i) => {
            const I = modes[i]
            return (
              <button
                key={m}
                aria-pressed={m === mode}
                onClick={() => switchMode(m)}
              >
                <I />
                {m}
              </button>
            )
          })}
        </nav>
        {!sat && (
          <div className="sky">
            <button
              className="paper climate"
              aria-expanded={menu === 'sky'}
              aria-label="Time and weather"
              onClick={() => toggle('sky')}
            >
              <Icon className="sun" />
              <span>{clock(time)}</span>
              <b />
              {weather}
              <ChevronDown size={16} />
            </button>
            {menu === 'sky' && (
              <section className="paper forecast">
                <div className="row">
                  <strong>Time of day</strong>
                  <button
                    className="small"
                    aria-label={play ? 'Pause day cycle' : 'Play day cycle'}
                    onClick={() => setPlay(!play)}
                  >
                    {play ? <Pause /> : <Play />}
                    {clock(time)}
                  </button>
                </div>
                <input
                  aria-label="Hour"
                  type="range"
                  min="0"
                  max="23.75"
                  step=".25"
                  value={time}
                  onChange={(e) => {
                    setPlay(false)
                    setTime(+e.target.value)
                  }}
                />
                <div className="row ticks">
                  <span>12 AM</span>
                  <span>Noon</span>
                  <span>12 AM</span>
                </div>
                <strong>Weather</strong>
                <div className="row options">
                  {(Object.keys(weatherIcons) as Weather[]).map((k) => {
                    const I = weatherIcons[k]
                    return (
                      <button
                        key={k}
                        onClick={() => setWeather(k)}
                        aria-pressed={weather === k}
                      >
                        <I />
                        {k}
                      </button>
                    )
                  })}
                </div>
              </section>
            )}
          </div>
        )}
      </header>
      {!sat && <Sound atlas={view} />}
      <aside hidden={sat} className="rail">
        <button
          className="paper compass"
          title="Face north"
          aria-label="Face north"
          onClick={() => view.current?.orient()}
        >
          <svg id="needle" viewBox="0 0 48 48">
            <text
              x="24"
              y="11"
              textAnchor="middle"
              fill="#793421"
              fontSize="10"
              fontWeight="800"
            >
              N
            </text>
            <path d="M24 13L18 27H30Z" fill="#b74228" />
            <path d="M24 41L18 27H30Z" fill="#4e473c" />
          </svg>
        </button>
        {!walking && (
          <div className="tools paper">
            <button
              title="Zoom in"
              aria-label="Zoom in"
              onClick={() => view.current?.zoom(0.78)}
            >
              <Plus />
            </button>
            <button
              title="Zoom out"
              aria-label="Zoom out"
              onClick={() => view.current?.zoom(1.28)}
            >
              <Minus />
            </button>
          </div>
        )}
        <div className="tools paper">
          <button
            title="Reset view"
            aria-label="Reset view"
            onClick={() => {
              setSpin(false)
              close()
            }}
          >
            <LocateFixed />
          </button>
          <button
            title={labels ? 'Hide labels' : 'Show labels'}
            aria-label={labels ? 'Hide labels' : 'Show labels'}
            onClick={() =>
              square ? setSquareLabels(!squareLabels) : setPins(!pins)
            }
          >
            {labels ? <MapPin /> : <MapPinOff />}
          </button>
          {!walking && (
            <button
              title="Auto orbit"
              aria-label="Auto orbit"
              aria-pressed={spin}
              onClick={() => setSpin(!spin)}
            >
              <RotateCw />
            </button>
          )}
        </div>
      </aside>
      <div hidden={sat || walking} className="mini paper">
        <canvas
          width={330}
          height={220}
          id="mini"
          aria-label="Local map and direction"
        />
        <span>N</span>
      </div>
      {!sat &&
        (place ? (
          <section key={stop} className="paper story" aria-live="polite">
            <div className="row">
              <small>
                <BookOpen />
                {place.type}
                {place.id === 'light' && ' · Approximate site'}
              </small>
              <button className="bare" aria-label="Close tour" onClick={close}>
                <X />
              </button>
            </div>
            <h2>{place.name}</h2>
            {place.id === 'shikali' && !walking && (
              <div
                className="ground-views"
                role="group"
                aria-label="Shikali views"
              >
                <button onClick={() => view.current?.go(stop)}>Temple</button>
                <button onClick={() => view.current?.viewGrounds('grounds')}>
                  Grounds
                </button>
                <button onClick={() => view.current?.viewGrounds('falcha')}>
                  Falcha
                </button>
                <button onClick={() => view.current?.viewGrounds('grove')}>
                  Pond
                </button>
              </div>
            )}
            <p>{place.text}</p>
            <Story stop={place.id} atlas={view.current} />
            <div className="row">
              <button
                className="previous"
                disabled={!idx}
                onClick={() => go(route[idx - 1])}
                aria-label="Previous stop"
              >
                <ArrowLeft />
              </button>
              <span>
                {idx + 1} of {route.length}
              </span>
              <button
                className="primary"
                onClick={() =>
                  idx < route.length - 1 ? go(route[idx + 1]) : close()
                }
              >
                {idx === route.length - 1 ? 'Finish' : 'Next stop'}
                <ArrowRight />
              </button>
            </div>
          </section>
        ) : (
          !walking && (
            <section
              className={square ? 'paper tour viewpoints' : 'paper tour'}
            >
              {square ? (
                <div className="start">
                  <button
                    aria-label="Previous viewpoint"
                    onClick={() => stepSquare(-1)}
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    aria-label="Tour routes and stops"
                    aria-expanded={menu === 'routes'}
                    onClick={() => toggle('routes')}
                  >
                    {square.title} <ChevronDown size={15} />
                  </button>
                  <button
                    aria-label="Next viewpoint"
                    onClick={() => stepSquare(1)}
                  >
                    <ChevronRight />
                  </button>
                </div>
              ) : (
                <>
                  <small>
                    <Route />
                    Guided tour
                  </small>
                  <h2>Khokana Heritage</h2>
                  {location.protocol !== 'file:' && (
                    <a className="rideEntry" href="/ride/">
                      Ride the valley ↗
                    </a>
                  )}
                  <div className="start">
                    <button
                      className="primary"
                      onClick={() => go(routes[0][0], 0)}
                    >
                      Start tour <ArrowRight />
                    </button>
                    <button
                      className="more"
                      aria-label="Tour routes and stops"
                      onClick={() => toggle('routes')}
                    >
                      {places.length} stops <ChevronDown size={14} />
                    </button>
                  </div>
                </>
              )}
              {menu === 'routes' && (
                <div className="paper routes">
                  <div className="routeList">
                    <small>Choose a route</small>
                    {square && (
                      <button onClick={() => go(routes[0][0], 0)}>
                        Start tour <ArrowRight />
                      </button>
                    )}
                    <button onClick={() => go(routes[1][0], 1)}>
                      Temple to oil fields <ArrowRight />
                    </button>
                    <button onClick={() => go(routes[2][0], 2)}>
                      Ponds and spouts <ArrowRight />
                    </button>
                    <hr />
                    <small>Street views</small>
                    {squareViews.map((v) => (
                      <button key={v.id} onClick={() => selectSquare(v)}>
                        {v.title} <ArrowRight />
                      </button>
                    ))}
                    <hr />
                    <small>Jump to a stop</small>
                    {places.map((p, i) => (
                      <button key={p.id} onClick={() => go(i, 0)}>
                        <span>0{i + 1}</span>
                        {p.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )
        ))}
      {!sat && (
        <div className="hint">
          {walking ? (
            'WASD move · Shift run · Space jump · Drag to look · Esc exit'
          ) : (
            <>
              <Mouse />
              Drag to rotate <i /> Scroll to zoom <i />
              <Move />
              Right-drag to pan
            </>
          )}
        </div>
      )}
      {walking && (
        <div className="pad">
          <button
            className="paper action"
            aria-pressed={running}
            onClick={(e) => {
              if (view.current) view.current.running = !running
              setRunning(!running)
              e.currentTarget.blur()
            }}
          >
            Run
          </button>
          <button
            className="paper action"
            onClick={(e) => {
              view.current?.jump()
              e.currentTarget.blur()
            }}
          >
            Jump
          </button>
          {[ChevronUp, ChevronLeft, ChevronDown, ChevronRight].map((I, i) => {
            const key = ['KeyW', 'KeyA', 'KeyS', 'KeyD'][i]
            return (
              <button
                key={i}
                className="paper"
                aria-label={['Forward', 'Left', 'Backward', 'Right'][i]}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId)
                  view.current?.keys.add(key)
                }}
                onLostPointerCapture={() => view.current?.keys.delete(key)}
              >
                <I />
              </button>
            )
          })}
        </div>
      )}
      <footer>
        {sat && (
          <>
            Imagery © Esri, Maxar, Earthstar Geographics, GIS User Community
            ·{' '}
          </>
        )}
        <a
          target="_blank"
          rel="noreferrer"
          href="https://www.openstreetmap.org/copyright"
        >
          © OpenStreetMap contributors
        </a>
        {' · '}
        <a
          href="https://github.com/microsoft/GlobalMLBuildingFootprints"
          target="_blank"
          rel="noreferrer"
        >
          Microsoft
        </a>
      </footer>
      {menu === 'about' && (
        <Modal label="About Khokana" onClose={() => setMenu('')}>
          <div className="row">
            <small>Village atlas · Nepal</small>
            <button
              className="bare"
              aria-label="Close information"
              onClick={() => setMenu('')}
            >
              <X />
            </button>
          </div>
          <h2>Khokana Live</h2>
          <p>
            Explore Khokana (खोकना), a Newar village in Lalitpur, Nepal.{' '}
            <a href="https://www.khokana.live/guide.html">
              Read the village guide
            </a>
          </p>
          <p>
            27.63578° N, 85.29810° E · 1 km² village map and Shikali
            <br />
            {data?.buildings.length} buildings · {data?.roads.length} roads and
            paths
          </p>
          <strong>Explore the map</strong>
          <p>
            Drag to orbit, scroll to zoom, or right-drag to pan. On touch
            screens, pinch to zoom and drag with two fingers to pan. Pick a
            label to visit a stop. Select Shikali from the tour to visit the
            field northwest of the village.
          </p>
          <p>
            In Walk, use WASD or the on-screen arrows and drag to look around.
            Hold either Shift key to run and press Space to jump. On
            touchscreens, tap Run to toggle speed and Jump to leap. In
            Satellite, drag the divider to compare the footprint map with
            live-loaded imagery.
          </p>
          <p>
            Tap a name to hear a short story. Molly is the AI narrator from
            ElevenLabs. Sound controls the oil press near the mill.{' '}
            <a
              href="https://github.com/Prensu/Khokana-3d-Atlas/blob/Main/docs/stories.md"
              target="_blank"
              rel="noreferrer"
            >
              Story sources
            </a>
          </p>
          <strong>About this reconstruction</strong>
          <p>
            OpenStreetMap supplies streets, buildings and four landmarks. The
            map also uses {data?.buildings.filter((b) => b[4] >= 8e12).length}{' '}
            estimated footprints from Microsoft Global ML Building Footprints (
            <a href="/CDLA-Permissive-2.0.txt" target="_blank" rel="noreferrer">
              CDLA Permissive 2.0
            </a>
            ). Use Satellite → Street review to compare these with imagery.{' '}
            {data?.buildings.filter((b) => b[2] === 'estimate').length} building
            heights are estimated. Architecture, oil mill locations, crop
            patterns, traffic and weather are illustrative. Smoothed terrain
            uses{' '}
            <a
              href="https://registry.opendata.aws/terrain-tiles/"
              target="_blank"
              rel="noreferrer"
            >
              AWS Terrain Tiles
            </a>
            . Global GMTED2010 and SRTM terrain data courtesy of the U.S.
            Geological Survey.
          </p>
          <p>
            <a
              href="https://en.wikipedia.org/wiki/Khokana"
              target="_blank"
              rel="noreferrer"
            >
              Historical context
            </a>{' '}
            ·{' '}
            <a
              href="https://commons.wikimedia.org/wiki/File:Khokana-Rudrayani-Tempel-06-2014-gje.jpg"
              target="_blank"
              rel="noreferrer"
            >
              Temple reference
            </a>
          </p>
          <a className="primary" href="/village.json" download="Khokana.json">
            <Download />
            Save map data · JSON
          </a>
        </Modal>
      )}
      {!data && (
        <div className="loading">
          <img src="/pagoda.svg" alt="" />
          <h2>Khokana Live</h2>
          <span>
            {error || 'Preparing the 3D map of Khokana, Lalitpur, Nepal…'}
          </span>
        </div>
      )}
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
