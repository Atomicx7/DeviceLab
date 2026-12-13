import { createReport } from './report'
import { getReport, saveReport } from './storage'
import type { InspectionReport, TestResult } from './types'

export async function createInspectionSession(label: string, context: string, inspectionProfile?: InspectionReport['inspectionProfile']): Promise<InspectionReport> {
  const report = createReport([], label.trim() || 'Device inspection')
  const session: InspectionReport = {
    ...report,
    context: context.trim() || undefined,
    sessionType: 'inspection',
    sessionStatus: 'in_progress',
    ...(inspectionProfile ? { inspectionProfile } : {}),
  }
  await saveReport(session)
  return session
}

export async function appendResultToReport(reportId: string, result: TestResult): Promise<InspectionReport> {
  const report = await getReport(reportId)
  if (!report) throw new Error('The inspection report is not available in this browser.')
  const updated: InspectionReport = {
    ...report,
    results: [...report.results, result],
  }
  await saveReport(updated)
  return updated
}

export async function completeInspectionSession(reportId: string): Promise<InspectionReport> {
  const report = await getReport(reportId)
  if (!report) throw new Error('The inspection report is not available in this browser.')
  const updated: InspectionReport = { ...report, sessionStatus: 'complete' }
  await saveReport(updated)
  return updated
}
