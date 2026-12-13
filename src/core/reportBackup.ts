import type { DeviceSnapshot, InspectionReport, TestObservation, TestResult, TestStatus } from './types'

const BACKUP_FORMAT = 'testmydevice-report-backup'
const BACKUP_VERSION = 1
const MAX_BACKUP_BYTES = 10 * 1024 * 1024
const statuses: TestStatus[] = ['passed', 'attention', 'failed', 'inconclusive', 'unsupported', 'permission_denied', 'skipped', 'not_run']

export function createReportsBackup(reports: InspectionReport[], exportedAt = new Date().toISOString()): string {
  return JSON.stringify({
    format: BACKUP_FORMAT,
    schemaVersion: BACKUP_VERSION,
    exportedAt,
    reports,
  }, null, 2)
}

export function parseReportsBackup(text: string): InspectionReport[] {
  if (new TextEncoder().encode(text).byteLength > MAX_BACKUP_BYTES) {
    throw new Error('This backup is larger than 10 MB.')
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('This file is not valid JSON.')
  }

  if (!isRecord(parsed) || parsed.format !== BACKUP_FORMAT || parsed.schemaVersion !== BACKUP_VERSION || !Array.isArray(parsed.reports)) {
    throw new Error('This is not a supported TestMyDevice backup.')
  }
  if (!parsed.reports.every(isInspectionReport)) {
    throw new Error('The backup contains a report with an unsupported or incomplete format.')
  }
  return parsed.reports
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isDeviceSnapshot(value: unknown): value is DeviceSnapshot {
  if (!isRecord(value)) return false
  return typeof value.browser === 'string'
    && typeof value.platform === 'string'
    && typeof value.userAgent === 'string'
    && typeof value.language === 'string'
    && typeof value.screenWidth === 'number'
    && typeof value.screenHeight === 'number'
    && typeof value.viewportWidth === 'number'
    && typeof value.viewportHeight === 'number'
    && typeof value.pixelRatio === 'number'
    && typeof value.colorDepth === 'number'
    && typeof value.orientation === 'string'
    && typeof value.maxTouchPoints === 'number'
    && typeof value.hasPointerEvents === 'boolean'
    && typeof value.hasFullscreen === 'boolean'
    && typeof value.hasWakeLock === 'boolean'
    && typeof value.isSecureContext === 'boolean'
    && typeof value.colorGamut === 'string'
}

function isObservation(value: unknown): value is TestObservation {
  return isRecord(value)
    && (value.source === 'browser' || value.source === 'user')
    && (value.kind === undefined || value.kind === 'impression' || value.kind === 'action' || value.kind === 'note')
    && typeof value.text === 'string'
    && typeof value.recordedAt === 'string'
}

function isTestResult(value: unknown): value is TestResult {
  if (!isRecord(value)) return false
  const evidenceStatus = value.evidenceStatus
  return typeof value.testId === 'string'
    && typeof value.title === 'string'
    && (value.category === 'display' || value.category === 'touch' || value.category === 'device' || value.category === 'manual')
    && statuses.includes(value.status as TestStatus)
    && (evidenceStatus === undefined || evidenceStatus === 'complete' || evidenceStatus === 'incomplete' || evidenceStatus === 'not_applicable' || evidenceStatus === 'permission_denied' || evidenceStatus === 'skipped' || evidenceStatus === 'failed')
    && (value.evidenceSummary === undefined || typeof value.evidenceSummary === 'string')
    && typeof value.startedAt === 'string'
    && typeof value.completedAt === 'string'
    && Array.isArray(value.observations)
    && value.observations.every(isObservation)
    && Array.isArray(value.limitations)
    && value.limitations.every((item) => typeof item === 'string')
    && (value.measurements === undefined || isRecord(value.measurements))
}

function isInspectionReport(value: unknown): value is InspectionReport {
  if (!isRecord(value)) return false
  return typeof value.id === 'string'
    && value.id.length > 0
    && value.schemaVersion === 1
    && typeof value.createdAt === 'string'
    && isDeviceSnapshot(value.device)
    && Array.isArray(value.results)
    && value.results.every(isTestResult)
    && (value.label === undefined || typeof value.label === 'string')
    && (value.context === undefined || typeof value.context === 'string')
    && (value.sessionType === undefined || value.sessionType === 'inspection' || value.sessionType === 'full_check')
    && (value.sessionStatus === undefined || value.sessionStatus === 'in_progress' || value.sessionStatus === 'complete')
    && (value.inspectionProfile === undefined || value.inspectionProfile === 'pre_purchase_phone')
}
