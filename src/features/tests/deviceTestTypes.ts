import type { EvidenceStatus } from '../../core/types'

export interface DeviceTestCapture {
  startedAt: string
  evidenceStatus: EvidenceStatus
  evidenceSummary: string
  browserObservations: string[]
  measurements?: Record<string, number | string | boolean>
}

export type DeviceTestCaptureHandler = (capture: DeviceTestCapture | null, stopCapture?: () => void) => void
