import { describe, expect, it } from 'vitest'
import {
  EDGE_ZONE_IDS,
  GRID_COLUMNS,
  GRID_ROWS,
  GRID_TOTAL,
  edgeZonesAt,
  formatCellNumber,
  gridCellAt,
  gridCoverage,
  sumPolylineDistance,
  touchEvidenceIsComplete,
  touchResultStatus,
} from './evidence'

describe('touch evidence helpers', () => {
  it('maps normalized points into all 20 grid cells, including clamped edges', () => {
    expect(gridCellAt(0, 0)).toBe(0)
    expect(gridCellAt(0.99, 0.99)).toBe(GRID_TOTAL - 1)
    expect(gridCellAt(2, -1)).toBe(3)
    expect(gridCellAt(0.5, 0.5)).toBe(10)
    expect(GRID_COLUMNS).toBe(4)
    expect(GRID_ROWS).toBe(5)
  })

  it('reports missing cells and separate row and column coverage', () => {
    const coverage = gridCoverage([0, 1, 4, 8, 12, 16, 16, 99])
    expect(coverage.touchedCount).toBe(6)
    expect(coverage.rowCounts).toEqual([2, 1, 1, 1, 1])
    expect(coverage.columnCounts).toEqual([5, 1, 0, 0])
    expect(coverage.untouchedCells).toHaveLength(14)
    expect(coverage.complete).toBe(false)
    expect(gridCoverage(Array.from({ length: GRID_TOTAL }, (_, index) => index)).complete).toBe(true)
    expect(formatCellNumber(0)).toBe('01')
  })

  it('recognizes each edge and corner independently from the normalized pointer position', () => {
    expect(edgeZonesAt(0.5, 0.02)).toContain('top')
    expect(edgeZonesAt(0.98, 0.5)).toContain('right')
    expect(edgeZonesAt(0.5, 0.98)).toContain('bottom')
    expect(edgeZonesAt(0.02, 0.5)).toContain('left')
    expect(edgeZonesAt(0.02, 0.02)).toEqual(['top', 'left', 'top-left'])
    expect(edgeZonesAt(0.98, 0.02)).toContain('top-right')
    expect(edgeZonesAt(0.02, 0.98)).toContain('bottom-left')
    expect(edgeZonesAt(0.98, 0.98)).toContain('bottom-right')
    expect(EDGE_ZONE_IDS).toHaveLength(8)
  })

  it('sums sampled polyline distance in the same CSS-pixel coordinate space', () => {
    expect(sumPolylineDistance([{ x: 0, y: 0 }, { x: 3, y: 4 }, { x: 6, y: 8 }])).toBe(10)
    expect(sumPolylineDistance([{ x: 12, y: 5 }])).toBe(0)
  })

  it('requires clear touch traces, full square coverage, all sides and corners, or two touch pointers at once', () => {
    expect(touchEvidenceIsComplete({ testId: 'drawing', completedStrokes: 2, sampledPoints: 20, distanceCssPx: 800 })).toBe(false)
    expect(touchEvidenceIsComplete({ testId: 'drawing', completedStrokes: 3, sampledPoints: 9, distanceCssPx: 300 })).toBe(true)
    expect(touchEvidenceIsComplete({ testId: 'grid', touchedCells: 19 })).toBe(false)
    expect(touchEvidenceIsComplete({ testId: 'grid', touchedCells: 20 })).toBe(true)
    expect(touchEvidenceIsComplete({ testId: 'edges', edgeZones: 7 })).toBe(false)
    expect(touchEvidenceIsComplete({ testId: 'edges', edgeZones: 8 })).toBe(true)
    expect(touchEvidenceIsComplete({ testId: 'multitouch', simultaneousTouchPointers: false })).toBe(false)
    expect(touchEvidenceIsComplete({ testId: 'multitouch', simultaneousTouchPointers: true })).toBe(true)
  })

  it('never turns an incomplete or unsure run into a pass solely because the user selected no issue', () => {
    expect(touchResultStatus('clear', false)).toBe('inconclusive')
    expect(touchResultStatus('clear', true)).toBe('passed')
    expect(touchResultStatus('unsure', true)).toBe('inconclusive')
    expect(touchResultStatus('issue', false)).toBe('attention')
  })
})
