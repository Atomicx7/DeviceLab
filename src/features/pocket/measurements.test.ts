import { describe, expect, it } from 'vitest'
import {
  dbfsFromRms,
  luxCue,
  relativeAltitudeMeters,
  soundSignalCue,
  sparklinePoints,
  wrappedAngleDifference,
} from './measurements'

describe('Pocket Lab measurement helpers', () => {
  it('keeps microphone level in digital dBFS and labels it as a relative cue', () => {
    expect(dbfsFromRms(1)).toBe(0)
    expect(dbfsFromRms(0)).toBe(-100)
    expect(soundSignalCue(-60)).toMatch(/quiet floor/i)
    expect(soundSignalCue(-30)).toMatch(/conversation-like/i)
  })

  it('estimates only relative pressure-based height change', () => {
    expect(relativeAltitudeMeters(1013.25, 1013.25)).toBeCloseTo(0)
    expect(relativeAltitudeMeters(1013.25, 1012.25)).toBeGreaterThan(0)
    expect(relativeAltitudeMeters(1013.25, 1014.25)).toBeLessThan(0)
    expect(relativeAltitudeMeters(0, 1013)).toBeNull()
  })

  it('uses plain-language ambient-light bands and safely plots sensor history', () => {
    expect(luxCue(3)).toBe('Very dim')
    expect(luxCue(300)).toBe('Typical indoor range')
    expect(sparklinePoints([])).toBe('')
    expect(sparklinePoints([4, 4, 8])).toBe('0.0,39.0 50.0,39.0 100.0,6.0')
  })

  it('wraps relative angles across the -180/180 boundary', () => {
    expect(wrappedAngleDifference(-179, 179)).toBe(2)
    expect(wrappedAngleDifference(179, -179)).toBe(-2)
  })
})
