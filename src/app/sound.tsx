import { useEffect, useRef, useState, type RefObject } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import type { Atlas } from '../engine/engine'
import { millSite } from '../world/layout'

function press(ctx: AudioContext, out: AudioNode) {
  const partials = [
    [84, 0.19, 0.25],
    [175, 0.065, 0.12],
    [442, 0.03, 0.083],
  ]
  for (const [frequency, level, decay] of partials) {
    const oscillator = ctx.createOscillator(),
      gain = ctx.createGain(),
      t = ctx.currentTime
    oscillator.frequency.value = frequency
    oscillator.frequency.exponentialRampToValueAtTime(
      frequency * 0.65,
      t + decay,
    )
    gain.gain
      .setValueAtTime(0, t)
      .linearRampToValueAtTime(level, t + 0.006)
      .exponentialRampToValueAtTime(0.0001, t + decay)
    oscillator.connect(gain).connect(out)
    oscillator.start(t)
    oscillator.stop(t + decay + 0.01)
  }
}
function strength(atlas: Atlas | null) {
  if (!atlas || atlas.mode === 'Satellite') return 0
  const [x, n] = atlas.position
  return Math.max(0, 1 - Math.hypot(x - millSite.x, n - millSite.n) / 13)
}
type Props = { atlas: RefObject<Atlas | null> }
export function Sound({ atlas }: Props) {
  const [near, setNear] = useState(false)
  useEffect(() => {
    const update = () => setNear(strength(atlas.current) > 0)
    update()
    const timer = setInterval(update, 160)
    return () => clearInterval(timer)
  }, [atlas])
  return near ? <PressSound atlas={atlas} /> : null
}
function PressSound({ atlas }: Props) {
  const audio = useRef<AudioContext | null>(null)
  const [enabled, set] = useState(false),
    [caption, describe] = useState('')
  async function toggle() {
    if (enabled) {
      set(false)
      describe('')
      return
    }
    try {
      const ctx = (audio.current ??= new AudioContext())
      await ctx.resume()
      set(true)
    } catch {
      describe('Sound unavailable')
    }
  }
  useEffect(
    () => () => {
      void audio.current?.close()
    },
    [],
  )
  useEffect(() => {
    const ctx = audio.current
    if (!enabled || !ctx) return
    const bus = ctx.createGain()
    bus.connect(ctx.destination)
    let next = 0
    function update() {
      if (!ctx) return
      const level = document.hidden ? 0 : strength(atlas.current)
      const t = ctx.currentTime
      const speaking =
        document.querySelector<HTMLAudioElement>('.accounts audio')
      bus.gain.setTargetAtTime(
        level * (speaking && !speaking.paused ? 0.13 : 0.77),
        t,
        0.09,
      )
      if (!level) describe('')
      else if (t >= next) {
        press(ctx, bus)
        next = t + 0.76 + Math.random() * 0.23
        describe('Oil press thumps')
      }
    }
    update()
    const timer = setInterval(update, 160)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
      bus.disconnect()
      if (ctx.state !== 'closed') void ctx.suspend()
    }
  }, [enabled, atlas])
  return (
    <div className="sound paper">
      <button
        onClick={toggle}
        aria-label="Village sounds"
        aria-pressed={enabled}
        title="Simulated village sounds with captions"
      >
        {enabled ? <Volume2 size={17} /> : <VolumeX size={17} />}Sound
      </button>
      <span role="status">
        {caption && (enabled ? caption + ' · simulated' : caption)}
      </span>
    </div>
  )
}
