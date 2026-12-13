// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { createReport, createResult } from './report'
import { buildReportSummary } from './reportSummary'

const sampleResult = createResult({
  testId: 'device.speaker',
  title: 'Speaker output',
  category: 'device',
  status: 'attention',
  evidenceStatus: 'complete',
  evidenceSummary: 'The browser generated three short test tones.',
  startedAt: '2026-12-11T12:00:00.000Z',
  observations: [
    { source: 'browser', text: 'Tone frequencies: 220, 440, and 880 Hz.', recordedAt: '2026-12-11T12:00:01.000Z' },
    { source: 'user', text: 'I could not hear the tone.', recordedAt: '2026-12-11T12:00:02.000Z' },
  ],
  measurements: { peakInputDbfs: -12, accepted: true },
  limitations: ['The browser cannot confirm the physical output route.'],
})

const sampleReport = {
  ...createReport([sampleResult], 'Phone check'),
  id: 'a1b2c3d4-e5f6-7890-abcd-1234567890ef',
  createdAt: '2026-12-11T12:00:00.000Z',
  label: 'Used phone',
  context: 'Before purchase',
}

describe('shareable report summary', () => {
  it('includes useful test evidence, user impressions, measurements, and limitations', () => {
    const summary = buildReportSummary(sampleReport)
    expect(summary).toContain('Speaker output — User impression · concern noted')
    expect(summary).toContain('The browser generated three short test tones.')
    expect(summary).toContain('YOUR IMPRESSION: I could not hear the tone.')
    expect(summary).toContain('Peak microphone input (dBFS)=-12')
    expect(summary).toContain('The browser cannot confirm the physical output route.')
    expect(summary).toContain('Before purchase')
    expect(summary).toContain('not a hardware certification or diagnosis')
  })

  it('keeps hands-on checklist answers explicitly user-reported, not browser evidence', () => {
    const manual = createResult({
      testId: 'manual.phone.body-and-glass',
      title: 'Body, glass & frame',
      category: 'manual',
      status: 'skipped',
      evidenceStatus: 'skipped',
      evidenceSummary: 'No hands-on assessment was reported for this item; you chose to skip it.',
      startedAt: '2026-12-11T12:00:00.000Z',
      observations: [{ source: 'user', kind: 'action', text: 'User chose not to assess this item.', recordedAt: '2026-12-11T12:00:01.000Z' }],
      limitations: ['The browser did not inspect the physical phone.'],
    })
    const summary = buildReportSummary({ ...sampleReport, results: [manual] })
    expect(summary).toContain('Skipped by user')
    expect(summary).toContain('User-reported only: No hands-on assessment')
    expect(summary).toContain('USER ACTION: User chose not to assess this item.')
    expect(summary).not.toContain('Browser task evidence (skipped)')
  })

  it('does not include a raw user-agent string', () => {
    const report = { ...sampleReport, device: { ...sampleReport.device, userAgent: 'private raw user agent value' } }
    expect(buildReportSummary(report)).not.toContain('private raw user agent value')
  })
})
