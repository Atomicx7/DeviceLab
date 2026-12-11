let audioContext: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined' || typeof window.AudioContext !== 'function') return null
  if (!audioContext || audioContext.state === 'closed') audioContext = new window.AudioContext()
  return audioContext
}

/** A small, locally generated thock for website controls. No audio asset or recording is used. */
export function playMechanicalClick(): void {
  try {
    const context = getAudioContext()
    if (!context) return
    if (context.state === 'suspended') void context.resume().catch(() => undefined)

    const now = context.currentTime
    const output = context.createGain()
    output.gain.setValueAtTime(0.34, now)
    output.connect(context.destination)

    const thock = context.createOscillator()
    const thockEnvelope = context.createGain()
    thock.type = 'sine'
    thock.frequency.setValueAtTime(155, now)
    thock.frequency.exponentialRampToValueAtTime(68, now + 0.075)
    thockEnvelope.gain.setValueAtTime(0.0001, now)
    thockEnvelope.gain.exponentialRampToValueAtTime(0.38, now + 0.002)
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
    clickEnvelope.gain.exponentialRampToValueAtTime(0.12, now + 0.001)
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
    noiseEnvelope.gain.exponentialRampToValueAtTime(0.18, now + 0.001)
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
