import { useState, useRef, useEffect } from 'react'
import type { Atlas } from './engine'
export const chapters = ['temple', 'pond', 'oil', 'light', 'fields', 'hiti']
const process = [
  [
    'Seed',
    'Clean and sort the mustard seed. Look for the open sack beside the hearth.',
  ],
  [
    'Roast',
    'Warm the seed in a broad pan, stirring it so the batch roasts evenly.',
  ],
  [
    'Press',
    'Crush and press the roasted seed. The wooden beam shows the older method. The red machine is a later mechanical press.',
  ],
  [
    'Oil',
    'Collect the golden oil and let the sediment settle. The compressed seed remains as a solid cake called peena.',
  ],
]
const accounts = [
  {
    name: 'Bhim Lal Maharjan',
    year: 2020,
    slug: 'khokana-hasnt-stopped-producing-mustard-oil-but-the-mode-of-production-has-changed',
    text: 'At 81, Bhim Lal Maharjan remembered balancing oil on a bamboo shoulder pole called a kharpan. In Patan, some customers paid him in cash. Others traded mustard seed for the oil.',
  },
  {
    name: 'Kanchha Maharjan',
    year: 2017,
    slug: 'khokana-oil-capital-kathmandu',
    text: 'At Gabu Jyaasha mill, Kanchha Maharjan explained what made Khokana oil distinctive. He valued its fragrance and reddish colour. He worried that changes in the seed supply would alter the oil.',
  },
  {
    name: 'Madan Krishna Maharjan',
    year: 2021,
    slug: 'bijuli-ghar-the-story-of-nepals-first-house-with-electricity',
    text: 'Madan Krishna Maharjan grew up hearing his grandfather’s story of the evening neighbours gathered to see electric bulbs light up their family home. The house became known as Bijuli Ghar.',
  },
]
function Account({ index }: { index: number }) {
  const item = accounts[index]
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  const current = useRef<SpeechSynthesisUtterance | null>(null)
  function cancel() {
    if (!current.current) return
    current.current = null
    window.speechSynthesis.cancel()
  }
  useEffect(() => cancel, [])
  function read() {
    if (playing) {
      cancel()
      setPlaying(false)
      return
    }
    const speech = new SpeechSynthesisUtterance(item.text)
    current.current = speech
    speech.lang = 'en-US'
    speech.rate = 0.93
    speech.onend = speech.onerror = (event: Event) => {
      if (current.current !== speech) return
      current.current = null
      setPlaying(false)
      if (event.type === 'error') setFailed(true)
    }
    setPlaying(true)
    window.speechSynthesis.speak(speech)
  }
  return (
    <details
      className="account"
      onToggle={(e) => {
        if (!e.currentTarget.open) {
          cancel()
          setPlaying(false)
        }
      }}
    >
      <summary>
        {item.name} · {item.year}
      </summary>
      <p>{item.text}</p>
      <div className="row">
        {!failed &&
        'speechSynthesis' in window &&
        'SpeechSynthesisUtterance' in window ? (
          <button onClick={read} aria-pressed={playing}>
            {playing ? 'Stop narration' : 'Read aloud'}
          </button>
        ) : (
          <span>Text only</span>
        )}
        <a
          target="_blank"
          rel="noreferrer"
          href={'https://english.onlinekhabar.com/' + item.slug + '.html'}
        >
          Onlinekhabar ↗
        </a>
      </div>
      <div>Interview summary · Device voice</div>
    </details>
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
            ? 'Choose a stage to follow the seed through the mill.'
            : process[stage][1]}
        </p>
        <div className="source">
          Illustrative site ·{' '}
          <a
            href="https://commons.wikimedia.org/wiki/File:Khokana-60-Oelmuehle-2014-gje.jpg"
            target="_blank"
            rel="noreferrer"
          >
            2014 mill photograph
          </a>
        </div>
        <Account index={0} />
        <Account index={1} />
      </>
    )
  const links = [
    ['Sikali Jatra', 'https://en.wikipedia.org/wiki/Khokana#Sikhali_Jatra'],
    [
      'UNESCO · Tentative List 844',
      'https://whc.unesco.org/en/tentativelists/844/',
    ],
    [],
  ]
  if (stop === 3) return <Account index={2} />
  const link = links[stop]
  return link ? (
    <div className="source">
      <a href={link[1]} target="_blank" rel="noreferrer">
        {link[0]} ↗
      </a>
    </div>
  ) : null
}
