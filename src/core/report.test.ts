import { describe, expect, it } from 'vitest'
import { createResult, reportTitle, shortReportId, STATUS_LABELS } from './report'
import { DISPLAY_SLIDES, DISPLAY_TESTS, slidesForTest } from '../features/display/patterns'

describe('display pattern catalog', () => {
  it('keeps eleven individually named, deterministic patterns', () => {
    expect(DISPLAY_SLIDES).toHaveLength(11)
    expect(new Set(DISPLAY_SLIDES.map((slide) => slide.id)).size).toBe(11)
    expect(DISPLAY_TESTS).toHaveLength(6)
  })

  it('groups the solid color sequence in the intended order', () => {
    expect(slidesForTest('solid-colors').map((slide) => slide.id)).toEqual([
      'black', 'white', 'red', 'green', 'blue',
    ])
  })

  it('returns both gradient orientations and states the motion limitation', () => {
    expect(slidesForTest('gradient').map((slide) => slide.id)).toEqual(['gradient-horizontal', 'gradient-vertical'])
    expect(slidesForTest('gradient').map((slide) => slide.orientation)).toEqual(['horizontal', 'vertical'])
    expect(slidesForTest('pixel-grid')[0]?.limitation).toMatch(/CSS pixels/i)
    expect(slidesForTest('motion')[0]?.limitation).toMatch(/does not measure.*refresh rate|refresh rate.*does not measure/i)
  })
})

describe('normalized report results', () => {
  it('keeps status labels plain and distinct', () => {
    expect(STATUS_LABELS.passed).toBe('User impression · no issue noticed')
    expect(STATUS_LABELS.unsupported).toBe('Unsupported')
    expect(STATUS_LABELS.not_run).toBe('Not run')
  })

  it('records completion time without changing observation sources', () => {
    const result = createResult({
      testId: 'display.gradient',
      title: 'Gradient',
      category: 'display',
      status: 'inconclusive',
      startedAt: '2026-12-11T12:00:00.000Z',
      observations: [
        { source: 'browser', text: 'Gradient rendered.', recordedAt: '2026-12-11T12:00:10.000Z' },
        { source: 'user', text: 'Not sure.', recordedAt: '2026-12-11T12:00:11.000Z' },
      ],
      limitations: ['Visual inspection only.'],
    })

    expect(result.completedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    expect(result.observations.map((observation) => observation.source)).toEqual(['browser', 'user'])
    expect(result.status).toBe('inconclusive')
  })

  it('uses a specific result title for a single-test report', () => {
    const result = createResult({
      testId: 'touch.grid',
      title: 'Touch the grid',
      category: 'touch',
      status: 'passed',
      startedAt: '2026-12-11T12:00:00.000Z',
      observations: [],
      limitations: [],
    })

    expect(reportTitle({ results: [result] })).toBe('Touch the grid')
    expect(reportTitle({ label: '  Phone check  ', results: [result] })).toBe('Phone check')
    expect(reportTitle({ results: [result, result] })).toBe('Test report')
  })

  it('creates a compact, uppercase local report reference', () => {
    expect(shortReportId('a1b2c3d4-e5f6-7890-abcd-1234567890ef')).toBe('A1B2C3D4')
  })
})
