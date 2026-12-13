export type ThemeMode = 'system' | 'light' | 'dark'

export type TestStatus =
  | 'passed'
  | 'attention'
  | 'failed'
  | 'inconclusive'
  | 'unsupported'
  | 'permission_denied'
  | 'skipped'
  /** Retained for older reports; new user-initiated omissions use `skipped`. */
  | 'not_run'

export type ObservationSource = 'browser' | 'user'
export type ObservationKind = 'impression' | 'action' | 'note'
export type TestCategory = 'display' | 'touch' | 'device' | 'manual'

export interface DeviceSnapshot {
  browser: string
  platform: string
  userAgent: string
  language: string
  screenWidth: number
  screenHeight: number
  viewportWidth: number
  viewportHeight: number
  pixelRatio: number
  colorDepth: number
  orientation: string
  maxTouchPoints: number
  hasPointerEvents: boolean
  hasFullscreen: boolean
  hasWakeLock: boolean
  isSecureContext: boolean
  colorGamut: string
}

export interface TestObservation {
  source: ObservationSource
  /** Older user observations omit this field and are treated as impressions. */
  kind?: ObservationKind
  text: string
  recordedAt: string
}

export type EvidenceStatus =
  | 'complete'
  | 'incomplete'
  | 'not_applicable'
  | 'permission_denied'
  | 'skipped'
  | 'failed'
export type InspectionSessionType = 'inspection' | 'full_check'
export type InspectionSessionStatus = 'in_progress' | 'complete'

export interface TestResult {
  testId: string
  title: string
  category: TestCategory
  /** A plain-language outcome, never a hardware verdict. User impressions remain source-labeled observations. */
  status: TestStatus
  /** Browser-observed task completion, kept separate from the user's impression. */
  evidenceStatus?: EvidenceStatus
  evidenceSummary?: string
  startedAt: string
  completedAt: string
  observations: TestObservation[]
  measurements?: Record<string, number | string | boolean>
  limitations: string[]
}

export interface InspectionReport {
  id: string
  schemaVersion: 1
  createdAt: string
  device: DeviceSnapshot
  results: TestResult[]
  label?: string
  context?: string
  sessionType?: InspectionSessionType
  sessionStatus?: InspectionSessionStatus
  inspectionProfile?: 'pre_purchase_phone'
}

export interface CapabilityResult {
  label: string
  value: string
  available: boolean
}
