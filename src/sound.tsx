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
// The village uses one bell. A second, softer strike can follow as the
// bell swings back. Keep the same pitch and leave space for the decay.
function courtyard(ctx: AudioContext, bus: GainNode) {
  const echo = ctx.createDelay()
  echo.delayTime.value = 0.124
  const reflected = ctx.createGain()
  reflected.gain.value = 0.14
  echo.connect(reflected).connect(bus)
  const sample = fetch('/temple-bell.mp3')
    .then((r) => r.arrayBuffer())
    .then((b) => ctx.decodeAudioData(b))
    .catch(() => null)
  let live = true
  return {
    close() {
      live = false
    },
    async ring() {
      const buffer = await sample
      if (!live || ctx.state !== 'running') return
      if (!buffer) {
        strike(ctx, bus, true)
        return
      }
      const volume = 0.68 + Math.random() * 0.27
      const times =
        Math.random() < 0.35 ? [0, 0.52 + Math.random() * 0.48] : [0]
      for (const delay of times) {
        const source = ctx.createBufferSource(),
          level = ctx.createGain()
        source.buffer = buffer
        level.gain.value = volume * (delay ? 0.34 : 1)
        source.connect(level)
        level.connect(bus)
        level.connect(echo)
        source.start(ctx.currentTime + delay)
      }
    },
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
    const bellBus = ctx.createGain(),
      millBus = ctx.createGain()
    bellBus.connect(bus)
    millBus.connect(bus)
    const bell = courtyard(ctx, bellBus)
    let nextBell = 0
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
      const speaking =
        document.querySelector<HTMLAudioElement>('.accounts audio')
      bus.gain.setTargetAtTime(
        speaking && !speaking.paused ? 0.13 : 0.77,
        t,
        0.09,
      )
      bellBus.gain.setTargetAtTime(source === 0 ? level : 0, t, 0.12)
      millBus.gain.setTargetAtTime(source === 2 ? level : 0, t, 0.12)
      if (source !== last) {
        last = source
        next = source === 0 ? Math.max(t, nextBell) : t
        describe('')
      }
      if (source === 0 && t >= next) {
        void bell.ring()
        next = nextBell = t + 24 + Math.random() * 33
        captionEnd = t + 3.8
        describe('Temple bell rings')
      } else if (source === 2 && t >= next) {
        strike(ctx, millBus, false)
        next = t + 0.76 + Math.random() * 0.23
        describe('Oil press thumps')
      } else if (source === 0 && t >= captionEnd) describe('')
    }
    let captionEnd = 0
    update()
    const timer = setInterval(update, 160)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
      bell.close()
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
