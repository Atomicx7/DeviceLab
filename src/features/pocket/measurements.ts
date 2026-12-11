export function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value))
}

/** Digital microphone level only; it is not a calibrated sound-pressure level. */
export function dbfsFromRms(rms: number): number {
  if (!Number.isFinite(rms) || rms <= 0) return -100
  return Math.max(-100, 20 * Math.log10(rms))
}

export function soundSignalCue(dbfs: number): string {
  if (dbfs < -55) return 'Near this microphone’s quiet floor'
  if (dbfs < -40) return 'Quiet-room-like input'
  if (dbfs < -26) return 'Conversation-like input'
  return 'Loud or close-by input'
}

export function luxCue(lux: number): string {
  if (lux < 10) return 'Very dim'
  if (lux < 100) return 'Low indoor light'
  if (lux < 500) return 'Typical indoor range'
  if (lux < 10_000) return 'Bright room or indirect daylight'
  return 'Very bright light'
}

/** Approximate relative height change from pressure only, not absolute altitude. */
export function relativeAltitudeMeters(referenceHpa: number, currentHpa: number): number | null {
  if (!Number.isFinite(referenceHpa) || !Number.isFinite(currentHpa) || referenceHpa <= 0 || currentHpa <= 0) return null
  return 8434 * Math.log(referenceHpa / currentHpa)
}

export function wrappedAngleDifference(angle: number, reference: number): number {
  return ((angle - reference + 540) % 360) - 180
}

export function sparklinePoints(values: number[], width = 100, height = 42): string {
  if (!values.length) return ''
  const low = Math.min(...values)
  const high = Math.max(...values)
  const range = high - low || 1
  return values.map((value, index) => {
    const x = values.length === 1 ? width / 2 : (index / (values.length - 1)) * width
    const y = height - 3 - ((value - low) / range) * (height - 9)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  }).join(' ')
}
