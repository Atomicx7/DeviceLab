import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Clock3,
  Fingerprint,
  Info,
  Mic,
  Monitor,
  ShieldCheck,
  Smartphone,
  Volume2,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { createReport, createResult, STATUS_LABELS } from '../../core/report'
import { appendResultToReport, completeInspectionSession } from '../../core/inspectionSessions'
import { getReport, saveReport } from '../../core/storage'
import type { InspectionReport, TestCategory, TestResult } from '../../core/types'

interface SmartCheckStep {
  id: string
  testId: string
  title: string
  description: string
  duration: string
  category: TestCategory
  icon: LucideIcon
  limitation: string
  route: 'display' | 'touch' | 'device'
  deviceTestId?: string
}

export const SMART_CHECK_STEPS: SmartCheckStep[] = [
  {
    id: 'display',
    testId: 'display.guided',
    title: 'Display patterns',
    description: 'Look over color, gray levels, gradients, contrast, fine detail, and motion.',
    duration: 'About 3 min',
    category: 'display',
    icon: Monitor,
    limitation: 'The browser renders patterns; it cannot inspect the physical panel or identify dead pixels.',
    route: 'display',
  },
  {
    id: 'touch',
    testId: 'touch.grid',
    title: 'Touch coverage',
    description: 'Touch each square with a finger and see which touch events the browser receives.',
    duration: 'About 1 min',
    category: 'touch',
    icon: Fingerprint,
    limitation: 'This records received touch input, not response time or touchscreen-controller condition.',
    route: 'touch',
  },
  {
    id: 'speaker',
    testId: 'device.speaker',
    title: 'Speaker output',
    description: 'Play a short tone sequence, then record what you heard.',
    duration: 'About 1 min',
    category: 'device',
    icon: Volume2,
    limitation: 'Tone generation does not confirm which physical output played the sound.',
    route: 'device',
    deviceTestId: 'speaker',
  },
  {
    id: 'microphone',
    testId: 'device.microphone',
    title: 'Microphone input',
    description: 'Choose Start to request microphone access, then watch the live relative input level.',
    duration: 'About 1 min',
    category: 'device',
    icon: Mic,
    limitation: 'The microphone level is relative dBFS, not calibrated loudness or a quality measurement.',
    route: 'device',
    deviceTestId: 'microphone',
  },
  {
    id: 'vibration',
    testId: 'device.vibration',
    title: 'Vibration request',
    description: 'Choose a brief haptic pattern and record whether you felt it.',
    duration: 'Under 1 min',
    category: 'device',
    icon: Smartphone,
    limitation: 'Browser acceptance cannot confirm that the phone physically vibrated.',
    route: 'device',
    deviceTestId: 'vibration',
  },
  {
    id: 'camera',
    testId: 'device.camera',
    title: 'Camera preview',
    description: 'Choose Start to request a local preview; no photo or video is saved.',
    duration: 'About 1 min',
    category: 'device',
    icon: Camera,
    limitation: 'A preview does not certify image quality, autofocus, flash, or every camera lens.',
    route: 'device',
    deviceTestId: 'camera',
  },
  {
    id: 'sensors',
    testId: 'device.sensors',
    title: 'Available sensors',
    description: 'Choose Start to request readings exposed by this browser, then review what was returned.',
    duration: 'About 1 min',
    category: 'device',
    icon: Activity,
    limitation: 'Availability and calibration vary; sensor readings are not certified hardware measurements.',
    route: 'device',
    deviceTestId: 'sensors',
  },
]

function latestResult(report: InspectionReport, testId: string): TestResult | undefined {
  return [...report.results].reverse().find((result) => result.testId === testId)
}

function smartStepUrl(step: SmartCheckStep, index: number, report: InspectionReport, returnToPhone: boolean): string {
  const query = new URLSearchParams({
    flow: 'full',
    report: report.id,
    session: report.id,
    step: String(index),
  })
  if (returnToPhone) query.set('return', 'phone')
  if (step.route === 'display') {
    query.set('mode', 'guided')
    return `/tests/display/start?${query.toString()}`
  }
  if (step.route === 'touch') return `/tests/touch/grid?${query.toString()}`
  return `/tests/device/${step.deviceTestId}?${query.toString()}`
}

function reportCanRunSmartCheck(report: InspectionReport, returnToPhone: boolean): boolean {
  if (report.sessionStatus === 'complete') return false
  if (report.sessionType === 'full_check') return !returnToPhone
  if (report.sessionType !== 'inspection') return false
  return !returnToPhone || report.inspectionProfile === 'pre_purchase_phone'
}

export function FullCheckPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const reportId = searchParams.get('report')
  const returnToPhone = searchParams.get('return') === 'phone'
  const requestedStepValue = Number(searchParams.get('step'))
  const requestedStep = Number.isInteger(requestedStepValue) && requestedStepValue >= 0
    ? Math.min(requestedStepValue, SMART_CHECK_STEPS.length)
    : null
  const [report, setReport] = useState<InspectionReport | null>(null)
  const [loading, setLoading] = useState(Boolean(reportId))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!reportId) {
      setReport(null)
      setLoading(false)
      setError('')
      return
    }
    let active = true
    setLoading(true)
    setError('')
    void getReport(reportId)
      .then((saved) => {
        if (!active) return
        if (!saved || !reportCanRunSmartCheck(saved, returnToPhone)) {
          setReport(null)
          setError('This guided check could not be opened from local storage. Return to the start or open Reports to review saved results.')
          return
        }
        setReport(saved)
      })
      .catch(() => {
        if (active) {
          setReport(null)
          setError('This browser could not read the saved check. Your report has not been deleted; check local storage settings and retry.')
        }
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [reportId, returnToPhone])

  const firstIncompleteStep = useMemo(() => {
    if (!report) return 0
    return SMART_CHECK_STEPS.findIndex((step) => !latestResult(report, step.testId))
  }, [report])
  const stepIndex = requestedStep ?? (firstIncompleteStep < 0 ? SMART_CHECK_STEPS.length : firstIncompleteStep)
  const completedSteps = report
    ? SMART_CHECK_STEPS.filter((step) => Boolean(latestResult(report, step.testId))).length
    : 0
  const activeStep = SMART_CHECK_STEPS[stepIndex]
  const activeResult = report && activeStep ? latestResult(report, activeStep.testId) : undefined

  const startGuidedCheck = async () => {
    setBusy(true)
    setError('')
    try {
      const base = createReport([], 'Smart device health check')
      const nextReport: InspectionReport = { ...base, sessionType: 'full_check', sessionStatus: 'in_progress' }
      await saveReport(nextReport)
      navigate(`/tests/full?report=${encodeURIComponent(nextReport.id)}&step=0`)
    } catch {
      setError('The guided check could not be saved in this browser. Check local storage settings and try again.')
    } finally {
      setBusy(false)
    }
  }

  const updateStep = (index: number) => {
    if (!report) return
    const next = new URLSearchParams(searchParams)
    next.set('report', report.id)
    next.set('step', String(index))
    if (returnToPhone) next.set('return', 'phone')
    else next.delete('return')
    setSearchParams(next)
  }

  const skipStep = async (step: SmartCheckStep, index: number) => {
    if (!report || busy || latestResult(report, step.testId)) return
    setBusy(true)
    setError('')
    const recordedAt = new Date().toISOString()
    const result = createResult({
      testId: step.testId,
      title: step.title,
      category: step.category,
      status: 'skipped',
      evidenceStatus: 'skipped',
      evidenceSummary: 'No browser check was run for this step. You chose to skip it.',
      startedAt: recordedAt,
      observations: [
        { source: 'browser', text: 'No browser test was started for this step.', recordedAt },
        { source: 'user', kind: 'action', text: 'User chose to skip this check.', recordedAt },
      ],
      limitations: [step.limitation, 'A skipped step provides no evidence about the device.'],
    })
    try {
      const updated = await appendResultToReport(report.id, result)
      setReport(updated)
      updateStep(Math.min(index + 1, SMART_CHECK_STEPS.length))
    } catch {
      setError('The skipped step could not be recorded locally. Your other saved results are unchanged; try again.')
    } finally {
      setBusy(false)
    }
  }

  const finishCheck = async () => {
    if (!report || busy) return
    setBusy(true)
    setError('')
    try {
      if (returnToPhone) {
        navigate(`/tests/inspection/phone?session=${encodeURIComponent(report.id)}`)
        return
      }
      const completed = await completeInspectionSession(report.id)
      setReport(completed)
      navigate(`/reports/${encodeURIComponent(report.id)}`)
    } catch {
      setError('The check could not be marked complete. Its saved results remain available in Reports.')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <div className="report-loading" role="status">Opening your saved guided check…</div>

  if (!reportId) {
    return (
      <div className="page-stack full-check-page smart-check-page">
        <header className="simple-page-heading">
          <span className="home-kicker">GUIDED CHECK / ABOUT 8 MIN</span>
          <h1>Smart device health check</h1>
          <p>Follow browser-assisted checks for the display, touchscreen, speaker, microphone, vibration, camera, and available sensors.</p>
        </header>

        <div className="smart-check-start-actions">
          <button className="button button-primary button-large" type="button" onClick={() => void startGuidedCheck()} disabled={busy}>
            {busy ? 'Starting locally…' : 'Start guided check'} <ArrowRight size={18} />
          </button>
          <Link className="full-check-back" to="/tests">Choose individual tests</Link>
        </div>
        {error && <div className="inline-error" role="alert"><Info size={15} />{error}</div>}

        <ol className="full-check-steps smart-check-overview" aria-label="Smart device check steps" role="list">
          {SMART_CHECK_STEPS.map((step, index) => {
            const Icon = step.icon
            return <li key={step.id}>
              <span className="full-check-step-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              <span className="full-check-step-icon"><Icon size={20} /></span>
              <span className="full-check-step-copy"><strong>{step.title}</strong><small>{step.description}</small></span>
              <span className="full-check-step-time"><Clock3 size={14} /> {step.duration}</span>
            </li>
          })}
        </ol>

        <div className="full-check-privacy"><ShieldCheck size={18} /><p><strong>Nothing starts on this overview.</strong> Microphone, camera, vibration, and sensor actions remain optional and begin only when you choose Start on that step. Results are stored locally.</p></div>
        <p className="full-check-note"><Info size={14} /> Browser observations and your impressions are separate. This is not a hardware diagnosis or a combined health score.</p>
        <p className="smart-check-not-testable"><strong>Not available to a browser check:</strong> battery health, charging hardware, physical buttons, internal damage, exact model, physical pixel condition, and refresh rate. Use hands-on checks or manufacturer diagnostics for those.</p>
      </div>
    )
  }

  if (!report) {
    return <div className="page-stack full-check-page smart-check-page">
      <Link className="back-link" to={returnToPhone ? `/tests/inspection/phone?session=${encodeURIComponent(reportId)}` : '/'}><ArrowLeft size={15} />{returnToPhone ? 'Back to phone inspection' : 'Overview'}</Link>
      <section className="reports-storage-error" role="alert"><div className="eyebrow">LOCAL CHECK UNAVAILABLE</div><h1>Guided check could not be opened.</h1><p>{error}</p><button className="button button-outline" type="button" onClick={() => { setSearchParams({ report: reportId, ...(returnToPhone ? { return: 'phone' } : {}) }) }}>Try again</button></section>
    </div>
  }

  return (
    <div className="page-stack full-check-page smart-check-page">
      <Link className="back-link" to={returnToPhone ? `/tests/inspection/phone?session=${encodeURIComponent(report.id)}` : report.sessionType === 'inspection' ? `/tests?session=${encodeURIComponent(report.id)}` : '/tests'}><ArrowLeft size={15} />{returnToPhone ? 'Back to phone inspection' : report.sessionType === 'inspection' ? 'Back to inspection' : 'Exit guided check'}</Link>
      <header className="simple-page-heading">
        <span className="home-kicker">{returnToPhone ? 'PRE-PURCHASE / SMART CHECK' : 'GUIDED CHECK / 7 STEPS'}</span>
        <h1>{returnToPhone ? 'Smart checks for this phone' : 'Smart device health check'}</h1>
        <p>Each check uses only browser evidence and your own observations. Skip any step; skipped checks are recorded as skipped, not passed.</p>
      </header>

      <div className="smart-check-progress" aria-label="Guided check progress">
        <div><strong>{completedSteps}</strong> of {SMART_CHECK_STEPS.length} steps recorded</div>
        <div className="smart-check-progress-track" role="progressbar" aria-label="Smart check steps recorded" aria-valuemin={0} aria-valuemax={SMART_CHECK_STEPS.length} aria-valuenow={completedSteps}><span style={{ width: `${(completedSteps / SMART_CHECK_STEPS.length) * 100}%` }} /></div>
      </div>

      {error && <div className="inline-error" role="alert"><Info size={15} />{error}</div>}

      <ol className="full-check-steps smart-check-step-list" aria-label="Smart device check steps" role="list">
        {SMART_CHECK_STEPS.map((step, index) => {
          const Icon = step.icon
          const result = latestResult(report, step.testId)
          const isActive = index === stepIndex
          return <li key={step.id} className={isActive ? 'is-active' : result ? 'is-recorded' : ''}>
            <span className="full-check-step-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
            <span className="full-check-step-icon"><Icon size={20} /></span>
            <span className="full-check-step-copy"><strong>{step.title}</strong><small>{result ? STATUS_LABELS[result.status] : step.description}</small></span>
            <span className={`smart-check-step-status ${result ? `status-${result.status.replaceAll('_', '-')}` : 'is-pending'}`}>{result ? STATUS_LABELS[result.status] : 'Not run'}</span>
            {result && <span className="smart-check-result-summary">{result.evidenceSummary}</span>}
          </li>
        })}
      </ol>

      {activeStep ? (
        <section className="smart-check-current-step" aria-labelledby="smart-check-current-title">
          <span className="eyebrow">NEXT STEP / {String(stepIndex + 1).padStart(2, '0')} OF {SMART_CHECK_STEPS.length}</span>
          <h2 id="smart-check-current-title">{activeStep.title}</h2>
          <p>{activeStep.description}</p>
          <p className="smart-check-limitation"><Info size={15} />{activeStep.limitation}</p>
          {activeResult && <div className="smart-check-last-result"><span className="eyebrow">MOST RECENT RESULT · {STATUS_LABELS[activeResult.status]}</span><p>{activeResult.evidenceSummary || 'This step was recorded. No additional browser evidence summary is available.'}</p></div>}
          <div className="button-row smart-check-step-actions">
            <Link className="button button-primary button-large" to={smartStepUrl(activeStep, stepIndex, report, returnToPhone)}>{activeResult ? 'Run this check again' : 'Start this step'} <ArrowRight size={17} /></Link>
            {!activeResult && <button className="button button-outline" type="button" disabled={busy} onClick={() => void skipStep(activeStep, stepIndex)}>{busy ? 'Recording…' : 'Skip this step'}</button>}
            {activeResult && stepIndex < SMART_CHECK_STEPS.length - 1 && <button className="button button-outline" type="button" onClick={() => updateStep(stepIndex + 1)}>Continue to next step <ArrowRight size={16} /></button>}
          </div>
        </section>
      ) : (
        <section className="smart-check-finish-card" aria-labelledby="smart-check-finish-title">
          <span className="smart-check-finish-mark"><Check size={22} /></span>
          <div><span className="eyebrow">ALL STEPS RECORDED</span><h2 id="smart-check-finish-title">Review the local report</h2><p>Each step keeps its own browser evidence, user impression, unsupported state, permission denial, or skip. No overall device-health score is calculated.</p></div>
          <button className="button button-primary" type="button" disabled={busy} onClick={() => void finishCheck()}>{busy ? 'Finishing…' : returnToPhone ? 'Return to phone inspection' : 'Finish and review report'} <ArrowRight size={17} /></button>
        </section>
      )}

      <div className="full-check-privacy"><ShieldCheck size={18} /><p><strong>Local report.</strong> This check stores results in this browser only. Microphone, camera, vibration, and sensors start only after you press their specific controls.</p></div>
      <p className="smart-check-not-testable"><strong>Not reliably tested here:</strong> battery health, charging hardware, physical buttons, internal damage, exact model, physical pixel condition, and display refresh rate.</p>
    </div>
  )
}
