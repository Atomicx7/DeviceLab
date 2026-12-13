import { describe, expect, it } from 'vitest'
import { createReportsBackup, parseReportsBackup } from './reportBackup'
import type { InspectionReport } from './types'

const sample: InspectionReport = {
  id: 'report-1',
  schemaVersion: 1,
  createdAt: '2026-12-11T12:00:00.000Z',
  device: {
    browser: 'Example Browser', platform: 'Example OS', userAgent: 'Example UA', language: 'en',
    screenWidth: 390, screenHeight: 844, viewportWidth: 390, viewportHeight: 760,
    pixelRatio: 3, colorDepth: 24, orientation: 'portrait', maxTouchPoints: 5,
    hasPointerEvents: true, hasFullscreen: true, hasWakeLock: false, isSecureContext: true, colorGamut: 'srgb',
  },
  results: [],
  label: 'Phone inspection',
  context: 'Second-hand purchase',
  sessionType: 'inspection',
  sessionStatus: 'in_progress',
}

describe('local report backup', () => {
  it('round-trips reports and optional session metadata', () => {
    const backup = createReportsBackup([sample], '2026-12-11T12:30:00.000Z')
    expect(parseReportsBackup(backup)).toEqual([sample])
  })

  it('preserves schema-v1 reports with legacy statuses and observations without a kind', () => {
    const legacy: InspectionReport = {
      ...sample,
      results: [{
        testId: 'display.solid-colors',
        title: 'Solid colors',
        category: 'display',
        status: 'not_run',
        startedAt: '2025-12-01T09:00:00.000Z',
        completedAt: '2025-12-01T09:00:10.000Z',
        observations: [{ source: 'user', text: 'No issue noticed.', recordedAt: '2025-12-01T09:00:05.000Z' }],
        limitations: ['Visual inspection only.'],
      }],
    }
    const restored = parseReportsBackup(createReportsBackup([legacy]))[0]
    expect(restored).toEqual(legacy)
    expect(restored?.results[0]?.status).toBe('not_run')
    expect(restored?.results[0]?.observations[0]?.kind).toBeUndefined()
  })

  it('rejects malformed, unsupported, and oversized backups', () => {
    expect(() => parseReportsBackup('{')).toThrow(/valid JSON/i)
    expect(() => parseReportsBackup(JSON.stringify({ format: 'other', schemaVersion: 1, reports: [] }))).toThrow(/supported/i)
    expect(() => parseReportsBackup(JSON.stringify({ format: 'testmydevice-report-backup', schemaVersion: 1, reports: [{}] }))).toThrow(/incomplete/i)
    expect(() => parseReportsBackup(' '.repeat(10 * 1024 * 1024 + 1))).toThrow(/larger than 10 MB/i)
  })
})
