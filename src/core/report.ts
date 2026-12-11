import { detectDevice } from './capabilities'
import type { InspectionReport, TestCategory, TestObservation, TestResult, TestStatus } from './types'

export function createResult(input: {
  testId: string
  title: string
  category: TestCategory
  status: TestStatus
  startedAt: string
  observations: TestObservation[]
  measurements?: Record<string, number | string | boolean>
  limitations: string[]
}): TestResult {
  return {
    ...input,
    completedAt: new Date().toISOString(),
  }
}

export function reportTitle(report: Pick<InspectionReport, 'label' | 'results'>): string {
  return report.label?.trim() || (report.results.length === 1 ? report.results[0]?.title : undefined) || 'Test report'
}

export function createReport(results: TestResult[], label?: string): InspectionReport {
  const randomId = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

  return {
    id: randomId,
    schemaVersion: 1,
    createdAt: new Date().toISOString(),
    device: detectDevice(),
    results,
    ...(label?.trim() ? { label: label.trim() } : {}),
  }
}

export const STATUS_LABELS: Record<TestStatus, string> = {
  passed: 'Evidence complete · no issue noticed',
  attention: 'Worth a closer look',
  failed: 'Test condition not met',
  inconclusive: 'Inconclusive',
  unsupported: 'Not supported',
  not_run: 'Not run',
}

export function formatDate(date: string, includeTime = false): string {
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return 'Date unavailable'
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    ...(includeTime ? { timeStyle: 'short' as const } : {}),
  }).format(parsed)
}

export function shortReportId(id: string): string {
  return id.replaceAll('-', '').slice(0, 8).toUpperCase()
}
