import type { TestStatus } from '../../core/types'

export const GRID_COLUMNS = 4
export const GRID_ROWS = 5
export const GRID_TOTAL = GRID_COLUMNS * GRID_ROWS

export const EDGE_ZONE_IDS = [
  'top',
  'right',
  'bottom',
  'left',
  'top-left',
  'top-right',
  'bottom-left',
  'bottom-right',
] as const

export type EdgeZoneId = (typeof EDGE_ZONE_IDS)[number]
export type UserImpression = 'clear' | 'issue' | 'unsure'

export const EDGE_ZONE_LABELS: Record<EdgeZoneId, string> = {
  top: 'Top edge',
  right: 'Right edge',
  bottom: 'Bottom edge',
  left: 'Left edge',
  'top-left': 'Top-left corner',
  'top-right': 'Top-right corner',
  'bottom-left': 'Bottom-left corner',
  'bottom-right': 'Bottom-right corner',
}

export const MIN_DRAWING_STROKES = 3
export const MIN_DRAWING_POINTS = 9
export const MIN_DRAWING_DISTANCE_CSS_PX = 300

export function normalizedCoordinate(value: number): number {
  return Math.max(0, Math.min(1, value))
}

export function gridCellAt(x: number, y: number): number {
  const column = Math.min(GRID_COLUMNS - 1, Math.floor(normalizedCoordinate(x) * GRID_COLUMNS))
  const row = Math.min(GRID_ROWS - 1, Math.floor(normalizedCoordinate(y) * GRID_ROWS))
  return row * GRID_COLUMNS + column
}

export function gridCoverage(cells: Iterable<number>) {
  const touched = new Set([...cells].filter((cell) => Number.isInteger(cell) && cell >= 0 && cell < GRID_TOTAL))
  const rowCounts = Array.from({ length: GRID_ROWS }, (_, row) =>
    Array.from({ length: GRID_COLUMNS }, (_, column) => row * GRID_COLUMNS + column).filter((cell) => touched.has(cell)).length,
  )
  const columnCounts = Array.from({ length: GRID_COLUMNS }, (_, column) =>
    Array.from({ length: GRID_ROWS }, (_, row) => row * GRID_COLUMNS + column).filter((cell) => touched.has(cell)).length,
  )
  const untouchedCells = Array.from({ length: GRID_TOTAL }, (_, index) => index).filter((cell) => !touched.has(cell))

  return {
    touchedCount: touched.size,
    untouchedCells,
    rowCounts,
    columnCounts,
    complete: touched.size === GRID_TOTAL,
  }
}

export function edgeZonesAt(x: number, y: number): EdgeZoneId[] {
  const px = normalizedCoordinate(x)
  const py = normalizedCoordinate(y)
  const zones: EdgeZoneId[] = []
  const edgeBand = 0.1
  const cornerBand = 0.13

  if (py <= edgeBand) zones.push('top')
  if (px >= 1 - edgeBand) zones.push('right')
  if (py >= 1 - edgeBand) zones.push('bottom')
  if (px <= edgeBand) zones.push('left')
  if (px <= cornerBand && py <= cornerBand) zones.push('top-left')
  if (px >= 1 - cornerBand && py <= cornerBand) zones.push('top-right')
  if (px <= cornerBand && py >= 1 - cornerBand) zones.push('bottom-left')
  if (px >= 1 - cornerBand && py >= 1 - cornerBand) zones.push('bottom-right')

  return zones
}

export function touchEvidenceIsComplete(input: {
  testId: 'drawing' | 'grid' | 'edges' | 'multitouch'
  touchedCells?: number
  edgeZones?: number
  completedStrokes?: number
  sampledPoints?: number
  distanceCssPx?: number
  simultaneousTouchPointers?: boolean
}): boolean {
  switch (input.testId) {
    case 'drawing':
      return (input.completedStrokes ?? 0) >= MIN_DRAWING_STROKES
        && (input.sampledPoints ?? 0) >= MIN_DRAWING_POINTS
        && (input.distanceCssPx ?? 0) >= MIN_DRAWING_DISTANCE_CSS_PX
    case 'grid':
      return (input.touchedCells ?? 0) >= GRID_TOTAL
    case 'edges':
      return (input.edgeZones ?? 0) >= EDGE_ZONE_IDS.length
    case 'multitouch':
      return input.simultaneousTouchPointers === true
  }
}

export function touchResultStatus(impression: UserImpression, evidenceComplete: boolean): TestStatus {
  if (impression === 'issue') return 'attention'
  if (impression === 'unsure' || !evidenceComplete) return 'inconclusive'
  return 'passed'
}

export function sumPolylineDistance(points: ReadonlyArray<{ x: number; y: number }>): number {
  let distance = 0
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1]
    const current = points[index]
    if (!previous || !current) continue
    distance += Math.hypot(current.x - previous.x, current.y - previous.y)
  }
  return distance
}

export function formatCellNumber(index: number): string {
  return String(index + 1).padStart(2, '0')
}

export function formatCssPoint(point: { x: number; y: number }): string {
  return `x ${Math.round(point.x)}, y ${Math.round(point.y)} CSS px`
}
