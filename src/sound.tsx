import { useEffect, useRef, useState, type RefObject } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import type { Atlas } from './engine'
import { places } from './data'

// Original synthesis. The partials decay independently like struck metal.
function strike(ctx: AudioContext, out: AudioNode, bell: boolean) {
  const partials = bell
    ? [
        [414, 0.15, 2.9],
        [832, 0.055, 2],
        [1110, 0.042, 1.8],
        [1730, 0.027, 1],
        [2356, 0.018, 0.55],
      ]
    : [
        [84, 0.19, 0.25],
        [175, 0.065, 0.12],
        [442, 0.03, 0.083],
      ]
  for (const [frequency, level, decay] of partials) {
    const oscillator = ctx.createOscillator(),
      gain = ctx.createGain(),
      t = ctx.currentTime
    oscillator.frequency.value = frequency
    if (!bell)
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
export function Sound({ atlas }: { atlas: RefObject<Atlas | null> }) {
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
    let last = -1,
      next = 0
    function update() {
      const a = atlas.current
      if (!a || !ctx) return
      const [x, n] = a.position
      let source = -1,
        level = 0
      if (!document.hidden && a.mode !== 'Satellite') {
        for (const i of [0, 2]) {
          const [e, h] = places[i].at
          const strength = 1 - Math.hypot(x - e, n - h) / (i === 0 ? 26 : 13)
          if (strength > level) {
            source = i
            level = strength
          }
        }
      }
      const t = ctx.currentTime
      bus.gain.setTargetAtTime(level * 0.72, t, 0.08)
      if (source !== last) {
        last = source
        next = t
        describe('')
      }
      if (source >= 0 && t >= next) {
        const bell = source === 0
        strike(ctx, bus, bell)
        next = t + (bell ? 6.2 : 0.84)
        describe(bell ? 'Temple bell rings' : 'Oil press thumps')
      } else if (source === 0 && next - t < 3.4) describe('')
    }
    update()
    const timer = setInterval(update, 160)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
      bus.disconnect()
      void ctx.suspend()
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
