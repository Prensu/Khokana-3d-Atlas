import { useState, useRef, useEffect } from 'react'
import { Play, Pause } from 'lucide-react'
import type { Atlas } from './engine'
export const chapters = ['temple', 'pond', 'oil', 'light', 'fields', 'hiti']
const process = [
  [
    'Seed',
    'First, clean the mustard seeds. Look for the sacks next to the stove.',
  ],
  ['Roast', 'Stir the seeds in a hot pan so they roast evenly.'],
  [
    'Press',
    'The wooden press squeezes oil from the seeds. Today, some mills use machines like the red one.',
  ],
  [
    'Oil',
    'The oil flows into a bowl. The seeds left behind form a hard cake called peena.',
  ],
]
const accounts = [
  {
    name: 'Bhim Lal Maharjan',
    file: '/bhim-lal.mp3',
    text: 'Bhim Lal Maharjan used to carry mustard oil to Patan. He balanced it on a bamboo pole called a kharpan. Some people paid him in cash. Others gave him mustard seeds.',
  },
  {
    name: 'Kanchha Maharjan',
    file: '/kanchha.mp3',
    text: 'Kanchha Maharjan knew Khokana’s mustard oil by its rich smell and deep red colour. At the mill, he noticed something. When the seeds came from far away, the oil smelled different.',
  },
  {
    name: 'Madan Krishna Maharjan',
    file: '/madan-krishna.mp3',
    text: 'In Khokana, Madan Krishna Maharjan grew up hearing this story from his grandfather. One evening, neighbours gathered at their house to see electric lights for the first time. People called it Bijuli Ghar, the house of light.',
  },
]
function Accounts({ ids }: { ids: number[] }) {
  const [selected, select] = useState(-1),
    [playing, setPlaying] = useState(false),
    [failed, fail] = useState(false)
  const audio = useRef<HTMLAudioElement>(null)
  useEffect(() => {
    const player = audio.current!
    const hide = () => {
      if (document.hidden) player.pause()
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      player.pause()
    }
  }, [])
  function listen(i: number) {
    const player = audio.current!
    if (i === selected && !player.paused) {
      player.pause()
      return
    }
    if (i !== selected || failed) {
      player.src = accounts[i].file
      select(i)
      fail(false)
    }
    player.play().catch((e) => {
      if (e.name !== 'AbortError') fail(true)
    })
  }
  return (
    <div className="accounts">
      <div className="voice-label">Listen to a story · AI narration</div>
      {ids.map((i) => {
        const item = accounts[i],
          active = selected === i,
          live = active && playing
        const Icon = live ? Pause : Play
        return (
          <div key={i} className="account">
            <button
              aria-label={(live ? 'Pause ' : 'Play ') + item.name}
              aria-expanded={active}
              onClick={() => listen(i)}
            >
              <Icon size={15} fill="currentColor" />
              {item.name}
            </button>
            {active && <p>{item.text}</p>}
          </div>
        )
      })}
      <audio
        ref={audio}
        preload="none"
        controls={selected >= 0}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => {
          setPlaying(false)
          fail(true)
        }}
      />
      {failed && selected >= 0 && (
        <p role="alert">
          Couldn’t play the story. Tap the name to retry or{' '}
          <a href={accounts[selected].file}>open the audio</a>.
        </p>
      )}
    </div>
  )
}
export function Story({ stop, atlas }: { stop: number; atlas: Atlas | null }) {
  const [stage, select] = useState(-1)
  if (stop === 2)
    return (
      <>
        <div className="stages" role="group" aria-label="From seed to oil">
          {process.map(([label], i) => (
            <button
              key={label}
              aria-pressed={stage === i}
              onClick={() => {
                select(i)
                atlas?.inspectMill(i)
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <p>
          {stage < 0
            ? 'Pick a step to see how people make mustard oil.'
            : process[stage][1]}
        </p>
        <Accounts ids={[0, 1]} />
      </>
    )
  if (stop === 3) return <Accounts ids={[2]} />
  return null
}
