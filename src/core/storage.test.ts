// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearReports, deleteReport, getReport, listReports, loadReports, saveReport } from './storage'
import type { InspectionReport } from './types'

const sampleReport: InspectionReport = {
  id: 'local-report', schemaVersion: 1, createdAt: '2026-12-11T12:00:00.000Z', results: [],
  device: {
    browser: 'Browser', platform: 'Platform', userAgent: 'UA', language: 'en', screenWidth: 390, screenHeight: 844,
    viewportWidth: 390, viewportHeight: 760, pixelRatio: 3, colorDepth: 24, orientation: 'portrait',
    maxTouchPoints: 5, hasPointerEvents: true, hasFullscreen: true, hasWakeLock: false, isSecureContext: true, colorGamut: 'srgb',
  },
}

let indexedDbDescriptor: PropertyDescriptor | undefined

beforeEach(() => {
  indexedDbDescriptor = Object.getOwnPropertyDescriptor(window, 'indexedDB')
  window.localStorage.clear()
})

afterEach(() => {
  if (indexedDbDescriptor) Object.defineProperty(window, 'indexedDB', indexedDbDescriptor)
  else Reflect.deleteProperty(window, 'indexedDB')
  vi.restoreAllMocks()
})

describe('local report storage fallback and errors', () => {
  it('saves, reads, deletes, and clears reports when IndexedDB is unavailable', async () => {
    Object.defineProperty(window, 'indexedDB', { configurable: true, value: undefined })
    await saveReport(sampleReport)
    expect(await getReport(sampleReport.id)).toEqual(sampleReport)
    expect(await listReports()).toEqual([sampleReport])
    await deleteReport(sampleReport.id)
    expect(await listReports()).toEqual([])
    await saveReport(sampleReport)
    await clearReports()
    expect(await listReports()).toEqual([])
  })

  it('returns a visible warning rather than presenting a partial fallback as a complete list', async () => {
    Object.defineProperty(window, 'indexedDB', { configurable: true, value: { open: () => { throw new Error('database blocked') } } })
    const result = await loadReports()
    expect(result.reports).toEqual([])
    expect(result.warning).toMatch(/fallback reports only.*incomplete/i)
  })

  it('throws when neither local report store can be read', async () => {
    Object.defineProperty(window, 'indexedDB', { configurable: true, value: { open: () => { throw new Error('database blocked') } } })
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('storage denied') })
    await expect(listReports()).rejects.toThrow(/Saved reports could not be read/i)
  })
})
