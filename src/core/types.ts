export type ThemeMode = 'system' | 'light' | 'dark'

export type TestStatus =
  | 'passed'
  | 'attention'
  | 'failed'
  | 'inconclusive'
  | 'unsupported'
  | 'not_run'

export type ObservationSource = 'browser' | 'user'
export type TestCategory = 'display' | 'touch' | 'device'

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
  text: string
  recordedAt: string
}

export interface TestResult {
  testId: string
  title: string
  category: TestCategory
  status: TestStatus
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
}

export interface CapabilityResult {
  label: string
  value: string
  available: boolean
}
