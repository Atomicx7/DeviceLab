let audioContext: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined' || typeof window.AudioContext !== 'function') return null
  if (!audioContext || audioContext.state === 'closed') audioContext = new window.AudioContext()
  return audioContext
}

function resumeIfNeeded(context: AudioContext): void {
  if (context.state === 'suspended') void context.resume().catch(() => undefined)
}

/** A small, locally generated thock for website controls. No audio asset or recording is used. */
export function playMechanicalClick(): void {
  try {
    const context = getAudioContext()
    if (!context) return
    resumeIfNeeded(context)

    const now = context.currentTime
    const output = context.createGain()
    output.gain.setValueAtTime(0.62, now)
    output.connect(context.destination)

    const thock = context.createOscillator()
    const thockEnvelope = context.createGain()
    thock.type = 'sine'
    thock.frequency.setValueAtTime(155, now)
    thock.frequency.exponentialRampToValueAtTime(68, now + 0.075)
    thockEnvelope.gain.setValueAtTime(0.0001, now)
    thockEnvelope.gain.exponentialRampToValueAtTime(0.44, now + 0.002)
    thockEnvelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.085)
    thock.connect(thockEnvelope)
    thockEnvelope.connect(output)
    thock.start(now)
    thock.stop(now + 0.09)

    const click = context.createOscillator()
    const clickEnvelope = context.createGain()
    click.type = 'triangle'
    click.frequency.setValueAtTime(560, now)
    click.frequency.exponentialRampToValueAtTime(260, now + 0.018)
    clickEnvelope.gain.setValueAtTime(0.0001, now)
    clickEnvelope.gain.exponentialRampToValueAtTime(0.16, now + 0.001)
    clickEnvelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.022)
    click.connect(clickEnvelope)
    clickEnvelope.connect(output)
    click.start(now)
    click.stop(now + 0.025)

    const noiseLength = Math.max(1, Math.floor(context.sampleRate * 0.018))
    const noiseBuffer = context.createBuffer(1, noiseLength, context.sampleRate)
    const noiseSamples = noiseBuffer.getChannelData(0)
    for (let index = 0; index < noiseSamples.length; index += 1) {
      const fade = 1 - index / noiseSamples.length
      noiseSamples[index] = (Math.random() * 2 - 1) * fade * fade
    }
    const noise = context.createBufferSource()
    const noiseFilter = context.createBiquadFilter()
    const noiseEnvelope = context.createGain()
    noise.buffer = noiseBuffer
    noiseFilter.type = 'bandpass'
    noiseFilter.frequency.setValueAtTime(1650, now)
    noiseFilter.Q.setValueAtTime(0.8, now)
    noiseEnvelope.gain.setValueAtTime(0.0001, now)
    noiseEnvelope.gain.exponentialRampToValueAtTime(0.2, now + 0.001)
    noiseEnvelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.016)
    noise.connect(noiseFilter)
    noiseFilter.connect(noiseEnvelope)
    noiseEnvelope.connect(output)
    noise.start(now)
    noise.stop(now + 0.02)
  } catch {
    // Sound is an enhancement; unsupported or blocked audio must never affect the control.
  }
}

type ToneWaveform = OscillatorType

interface ToneOptions {
  frequency: number
  endFrequency: number
  duration: number
  level: number
  waveform?: ToneWaveform
  delay?: number
}

function scheduleTone(context: AudioContext, output: AudioNode, now: number, options: ToneOptions): void {
  const start = now + (options.delay ?? 0)
  const end = start + options.duration
  const oscillator = context.createOscillator()
  const envelope = context.createGain()
  oscillator.type = options.waveform ?? 'sine'
  oscillator.frequency.setValueAtTime(options.frequency, start)
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, options.endFrequency), end)
  envelope.gain.setValueAtTime(0.0001, start)
  envelope.gain.exponentialRampToValueAtTime(options.level, start + Math.min(0.012, options.duration / 3))
  envelope.gain.exponentialRampToValueAtTime(0.0001, end)
  oscillator.connect(envelope)
  envelope.connect(output)
  oscillator.start(start)
  oscillator.stop(end + 0.005)
}

function playSynthesizedSound(schedule: (context: AudioContext, output: GainNode, now: number) => void): void {
  try {
    const context = getAudioContext()
    if (!context) return
    resumeIfNeeded(context)
    const now = context.currentTime
    const output = context.createGain()
    output.gain.setValueAtTime(0.32, now)
    output.connect(context.destination)
    schedule(context, output, now)
  } catch {
    // Audio support is optional; keep interactions working if synthesis is unavailable.
  }
}

/** A quiet relay click, static flicker, and rising CRT whirr for the power-on switch. */
export function playCrtPowerOn(): void {
  playSynthesizedSound((context, output, now) => {
    scheduleTone(context, output, now, { frequency: 125, endFrequency: 48, duration: 0.14, level: 0.52, waveform: 'triangle' })
    scheduleTone(context, output, now, { frequency: 86, endFrequency: 430, duration: 0.3, level: 0.2, delay: 0.06 })
    scheduleTone(context, output, now, { frequency: 58, endFrequency: 55, duration: 0.34, level: 0.12, delay: 0.08 })
    scheduleTone(context, output, now, { frequency: 1900, endFrequency: 700, duration: 0.075, level: 0.08, waveform: 'triangle', delay: 0.02 })
  })
}

/** A relay thump and short, falling CRT whine for the power-off switch. */
export function playCrtPowerOff(): void {
  playSynthesizedSound((context, output, now) => {
    scheduleTone(context, output, now, { frequency: 145, endFrequency: 52, duration: 0.12, level: 0.48, waveform: 'triangle' })
    scheduleTone(context, output, now, { frequency: 920, endFrequency: 170, duration: 0.24, level: 0.16, delay: 0.025 })
    scheduleTone(context, output, now, { frequency: 66, endFrequency: 34, duration: 0.18, level: 0.12, delay: 0.04 })
  })
}

/** A short two-note, 8-bit-style cue when Dino Dash starts or restarts. */
export function playDinoStart(): void {
  playSynthesizedSound((context, output, now) => {
    scheduleTone(context, output, now, { frequency: 440, endFrequency: 440, duration: 0.075, level: 0.24, waveform: 'square' })
    scheduleTone(context, output, now, { frequency: 660, endFrequency: 660, duration: 0.09, level: 0.22, waveform: 'square', delay: 0.085 })
  })
}

/** A tiny rising chiptune blip for the dinosaur's jump. */
export function playDinoJump(): void {
  playSynthesizedSound((context, output, now) => {
    scheduleTone(context, output, now, { frequency: 300, endFrequency: 760, duration: 0.16, level: 0.25, waveform: 'square' })
  })
}

/** A two-note pixel ping after clearing a cactus. */
export function playDinoScore(): void {
  playSynthesizedSound((context, output, now) => {
    scheduleTone(context, output, now, { frequency: 760, endFrequency: 760, duration: 0.065, level: 0.2, waveform: 'square' })
    scheduleTone(context, output, now, { frequency: 1120, endFrequency: 1120, duration: 0.085, level: 0.18, waveform: 'square', delay: 0.075 })
  })
}

/** A soft descending arcade buzzer when a run ends. */
export function playDinoCrash(): void {
  playSynthesizedSound((context, output, now) => {
    scheduleTone(context, output, now, { frequency: 230, endFrequency: 74, duration: 0.24, level: 0.28, waveform: 'sawtooth' })
  })
}
