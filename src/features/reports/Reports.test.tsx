// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { createReport, createResult } from '../../core/report'
import { createReportsBackup } from '../../core/reportBackup'
import { saveReport } from '../../core/storage'
import { ReportDetailPage, ReportsPage } from './Reports'

let indexedDbDescriptor: PropertyDescriptor | undefined

beforeEach(() => {
  indexedDbDescriptor = Object.getOwnPropertyDescriptor(window, 'indexedDB')
  Object.defineProperty(window, 'indexedDB', { configurable: true, value: undefined })
  window.localStorage.clear()
})

afterEach(() => {
  cleanup()
  if (indexedDbDescriptor) Object.defineProperty(window, 'indexedDB', indexedDbDescriptor)
  else Reflect.deleteProperty(window, 'indexedDB')
})

describe('Reports backup, restore, and handoff controls', () => {
  it('imports a versioned backup, merges reports, and skips duplicate IDs', async () => {
    const existing = createReport([], 'Existing inspection')
    const imported = createReport([], 'Restored inspection')
    await saveReport(existing)

    render(<MemoryRouter><ReportsPage /></MemoryRouter>)
    expect(await screen.findByText('Existing inspection')).toBeTruthy()

    const backup = createReportsBackup([existing, imported])
    const file = new File([backup], 'inspection-backup.json', { type: 'application/json' })
    Object.defineProperty(file, 'text', { configurable: true, value: async () => backup })
    fireEvent.change(screen.getByLabelText('Choose a TestMyDevice JSON backup'), { target: { files: [file] } })

    expect(await screen.findByText(/Imported 1 report; skipped 1 duplicate ID/i)).toBeTruthy()
    expect(await screen.findByText('Restored inspection')).toBeTruthy()
    expect(screen.getByText('Existing inspection')).toBeTruthy()
  })

  it('keeps backup export available with an explicit partial-storage warning', async () => {
    const report = createReport([], 'Available inspection')
    Object.defineProperty(window, 'indexedDB', {
      configurable: true,
      value: { open: vi.fn(() => { throw new Error('database blocked') }) },
    })
    await saveReport(report)

    render(<MemoryRouter><ReportsPage /></MemoryRouter>)
    expect(await screen.findByText('Available inspection')).toBeTruthy()
    expect((await screen.findByRole('alert')).textContent).toMatch(/fallback reports only.*incomplete/i)
    expect(screen.getByText(/Only reports currently available below can be exported/i)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Export available reports as JSON' }).hasAttribute('disabled')).toBe(false)
    expect(screen.getByRole('button', { name: 'Import backup' }).hasAttribute('disabled')).toBe(true)
  })

  it('copies an AI/support-friendly summary without sending the report', async () => {
    const result = createResult({
      testId: 'device.speaker',
      title: 'Speaker output',
      category: 'device',
      status: 'attention',
      evidenceStatus: 'complete',
      evidenceSummary: 'Browser tones were generated.',
      startedAt: '2026-12-11T12:00:00.000Z',
      observations: [
        { source: 'browser', text: 'Tone frequencies: 220, 440, and 880 Hz.', recordedAt: '2026-12-11T12:00:01.000Z' },
        { source: 'user', text: 'I could not hear them.', recordedAt: '2026-12-11T12:00:02.000Z' },
      ],
      limitations: ['The output route is not known.'],
    })
    const report = createReport([result], 'Speaker check')
    const clipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })

    try {
      await saveReport(report)
      render(<MemoryRouter initialEntries={[`/reports/${report.id}`]}><Routes><Route path="/reports/:reportId" element={<ReportDetailPage />} /></Routes></MemoryRouter>)
      expect(await screen.findByRole('heading', { level: 1, name: 'Speaker check' })).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: 'Copy summary' }))
      expect((await screen.findByRole('status')).textContent).toMatch(/Copied.*nothing was sent automatically/i)
      expect(writeText).toHaveBeenCalledTimes(1)
      expect(writeText.mock.calls[0]?.[0]).toContain('Speaker output — User impression · concern noted')
      expect(writeText.mock.calls[0]?.[0]).toContain('YOUR IMPRESSION: I could not hear them.')
    } finally {
      if (clipboardDescriptor) Object.defineProperty(navigator, 'clipboard', clipboardDescriptor)
      else Reflect.deleteProperty(navigator, 'clipboard')
    }
  })
})
