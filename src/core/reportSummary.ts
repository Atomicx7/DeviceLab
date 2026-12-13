import type { InspectionReport, TestResult } from './types'
import { observationLabel, reportTitle, shortReportId, STATUS_LABELS } from './report'

const MEASUREMENT_LABELS: Record<string, string> = {
  toneFrequenciesHz: 'Tone frequencies (Hz)',
  toneCount: 'Generated tone count',
  toneDurationMs: 'Tone duration (ms)',
  captureDurationMs: 'Capture duration (ms)',
  peakInputDbfs: 'Peak microphone input (dBFS)',
  analysisFrames: 'Microphone analysis frames',
  vibrationApiAvailable: 'Vibration API available',
  patternAccepted: 'Vibration request accepted',
  patternMs: 'Vibration pattern timing (ms)',
  requestedFacingMode: 'Requested camera direction',
  reportedFacingMode: 'Browser-reported camera direction',
  videoTrackState: 'Video track state',
  videoWidth: 'Reported video width (px)',
  videoHeight: 'Reported video height (px)',
  reportedFrameRate: 'Reported frame rate (fps)',
  barometerAvailable: 'Barometer API available',
  magnetometerAvailable: 'Magnetometer API available',
  ambientLightAvailable: 'Ambient-light API available',
  motionEventsAvailable: 'Motion events available',
  motionSamples: 'Motion samples',
  stepLikeMovements: 'Step-like movement events',
  pressureHpa: 'Reported pressure (hPa)',
  relativeHeightEstimateM: 'Relative height estimate (m)',
  magneticMagnitudeMicrotesla: 'Magnetic field magnitude (µT)',
  illuminanceLux: 'Reported illuminance (lux)',
}

function formatMeasurement(value: number | string | boolean): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no'
  return String(value)
}

function formatMeasurementName(key: string): string {
  return MEASUREMENT_LABELS[key] ?? key.replace(/([A-Z])/g, ' $1').trim()
}

function formatResult(result: TestResult, index: number): string[] {
  const lines = [
    `${index + 1}. ${result.title} — ${STATUS_LABELS[result.status]}`,
    `   Category: ${result.category}`,
  ]

  if (result.category === 'manual') {
    lines.push(`   User-reported only: ${result.evidenceSummary || 'No browser measurement was made for this hands-on checklist item.'}`)
  } else if (result.evidenceStatus) {
    lines.push(`   Browser task evidence (${result.evidenceStatus.replaceAll('_', ' ')}): ${result.evidenceSummary || 'No additional summary.'}`)
  }
  for (const observation of result.observations) {
    lines.push(`   ${observationLabel(observation)}: ${observation.text}`)
  }
  if (result.measurements && Object.keys(result.measurements).length) {
    lines.push(`   Measurements: ${Object.entries(result.measurements).map(([key, value]) => `${formatMeasurementName(key)}=${formatMeasurement(value)}`).join('; ')}`)
  }
  for (const limitation of result.limitations) lines.push(`   Limitation: ${limitation}`)
  return lines
}

/** A compact, plain-text handoff. It contains no raw user-agent string or uploaded data. */
export function buildReportSummary(report: InspectionReport): string {
  const lines = [
    'TESTMYDEVICE — DEVICE CHECK REPORT',
    `Report: ${reportTitle(report)}`,
    `Reference: ${shortReportId(report.id)}`,
    `Created: ${new Date(report.createdAt).toISOString()}`,
    `Browser-reported device: ${report.device.platform} · ${report.device.browser}`,
    `Screen: ${report.device.screenWidth} × ${report.device.screenHeight} CSS px · pixel ratio ${report.device.pixelRatio.toFixed(2)}×`,
  ]

  if (report.label?.trim()) lines.push(`Device label: ${report.label.trim()}`)
  if (report.context?.trim()) lines.push(`Inspection context: ${report.context.trim()}`)
  if (report.sessionStatus === 'in_progress') lines.push('Session status: in progress; this report contains results saved so far.')

  lines.push('', `RESULTS (${report.results.length})`)
  if (report.results.length) {
    report.results.forEach((result, index) => lines.push(...formatResult(result, index)))
  } else {
    lines.push('No test results have been saved.')
  }

  lines.push(
    '',
    'IMPORTANT: These are browser observations and user impressions, not a hardware certification or diagnosis. Browser permissions, output routing, calibration, and physical condition can affect what was observable.',
  )
  return lines.join('\n')
}
