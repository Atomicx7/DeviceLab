import { useEffect, useState, type FormEvent } from 'react'
import {
  Activity,
  ArrowRight,
  Camera,
  ChevronRight,
  Contrast,
  Fingerprint,
  Grid2X2,
  Grid3X3,
  Hand,
  Info,
  Mic,
  Move,
  MoveHorizontal,
  Palette,
  ScanLine,
  ShieldCheck,
  Smartphone,
  Volume2,
  type LucideIcon,
} from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { completeInspectionSession, createInspectionSession } from '../../core/inspectionSessions'
import { getReport } from '../../core/storage'
import { DISPLAY_TESTS } from '../display/patterns'
import { TOUCH_TESTS } from '../touch/TouchLab'
import type { ExerciseDefinition } from '../touch/TouchLab'
import type { InspectionReport } from '../../core/types'
import { DEVICE_CHECKS, type DeviceCheckId } from './deviceChecks'

const displayIcons = {
  colors: Palette,
  gray: Contrast,
  gradient: MoveHorizontal,
  contrast: Grid2X2,
  grid: Grid3X3,
  motion: ScanLine,
}

const displayCopy: Record<string, { title: string; description: string }> = {
  'solid-colors': { title: 'Solid colors', description: 'Look for visible spots or uneven color.' },
  grayscale: { title: 'Grayscale', description: 'Compare gray levels and brightness.' },
  gradient: { title: 'Color gradient', description: 'Look for visible color banding.' },
  checkerboard: { title: 'Contrast pattern', description: 'Inspect a high-contrast pattern.' },
  'pixel-grid': { title: 'Fine grid', description: 'Inspect fine lines and spacing.' },
  motion: { title: 'Motion test', description: 'Watch a moving bar for trailing.' },
}

const touchIcons: Record<ExerciseDefinition['id'], typeof Hand> = {
  drawing: Move,
  grid: Grid3X3,
  edges: ScanLine,
  multitouch: Fingerprint,
}

const touchCopy: Record<ExerciseDefinition['id'], { title: string; description: string }> = {
  drawing: { title: 'Drawing test', description: 'Draw continuous lines with a finger.' },
  grid: { title: 'Touch the grid', description: 'Touch each square on the grid.' },
  edges: { title: 'Edge test', description: 'Reach each side and corner.' },
  multitouch: { title: 'Multi-touch', description: 'Place two fingers on the screen at once.' },
}

const deviceIcons: Record<DeviceCheckId, typeof Volume2> = {
  speaker: Volume2,
  microphone: Mic,
  vibration: Smartphone,
  camera: Camera,
  sensors: Activity,
}

const deviceOrder: DeviceCheckId[] = ['speaker', 'microphone', 'camera', 'vibration', 'sensors']

const deviceCopy: Record<DeviceCheckId, { title: string; description: string }> = {
  speaker: { title: 'Speaker test', description: 'Play three brief test tones.' },
  microphone: { title: 'Microphone test', description: 'Check the live input level.' },
  camera: { title: 'Camera test', description: 'Preview the front or rear camera.' },
  vibration: { title: 'Vibration test', description: 'Send a brief vibration request.' },
  sensors: { title: 'Motion & sensors', description: 'Check motion and available readings.' },
}

function withReportId(path: string, reportId?: string | null, returnToPhone = false): string {
  if (!reportId) return path
  const [pathname, query = ''] = path.split('?')
  const params = new URLSearchParams(query)
  params.set('report', reportId)
  params.set('session', reportId)
  if (returnToPhone) params.set('return', 'phone')
  return `${pathname}?${params.toString()}`
}

function getFullCheckUrl(reportId: string | null, returnToPhone: boolean): string {
  if (!reportId) return '/tests/full'
  const params = new URLSearchParams({ report: reportId, step: '0' })
  if (returnToPhone) params.set('return', 'phone')
  return `/tests/full?${params.toString()}`
}

function TestRow({
  title,
  description,
  to,
  icon: Icon,
}: {
  title: string
  description: string
  to: string
  icon: LucideIcon
}) {
  return (
    <Link className="test-chooser-row" to={to}>
      <span className="test-chooser-row-icon" aria-hidden="true"><Icon size={18} /></span>
      <span className="test-chooser-row-copy"><strong>{title}</strong><small>{description}</small></span>
      <ChevronRight className="test-chooser-row-chevron" size={18} aria-hidden="true" />
    </Link>
  )
}

export function TestChooserPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const sessionId = searchParams.get('session')
  const isPhoneInspection = searchParams.get('inspection') === 'phone'
  const [sessionReport, setSessionReport] = useState<InspectionReport | null>(null)
  const [sessionLoading, setSessionLoading] = useState(false)
  const [label, setLabel] = useState('Device inspection')
  const [context, setContext] = useState('')
  const [starting, setStarting] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const [sessionError, setSessionError] = useState('')

  useEffect(() => {
    if (!isPhoneInspection) return
    const target = sessionId
      ? `/tests/inspection/phone?session=${encodeURIComponent(sessionId)}`
      : '/tests/inspection/phone'
    navigate(target, { replace: true })
  }, [isPhoneInspection, navigate, sessionId])

  useEffect(() => {
    if (!sessionId) {
      setSessionReport(null)
      setSessionError('')
      return
    }
    let active = true
    setSessionLoading(true)
    void getReport(sessionId)
      .then((report) => {
        if (!active) return
        if (!report || report.sessionType !== 'inspection') {
          setSessionError('This inspection session is not available in this browser.')
          setSessionReport(null)
          return
        }
        setSessionReport(report)
        setSessionError('')
      })
      .catch(() => {
        if (active) setSessionError('Saved inspection data could not be read. Check this browser’s local storage settings.')
      })
      .finally(() => { if (active) setSessionLoading(false) })
    return () => { active = false }
  }, [sessionId])

  const startSession = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setStarting(true)
    setSessionError('')
    try {
      const report = await createInspectionSession(label, context)
      navigate(`/tests?session=${encodeURIComponent(report.id)}`)
    } catch {
      setSessionError('The inspection could not be started in this browser. Check local storage settings and try again.')
    } finally {
      setStarting(false)
    }
  }

  const finishSession = async () => {
    if (!sessionReport) return
    setFinishing(true)
    setSessionError('')
    try {
      await completeInspectionSession(sessionReport.id)
      navigate(`/reports/${sessionReport.id}`)
    } catch {
      setSessionError('This inspection could not be marked complete. Your saved results are still available.')
    } finally {
      setFinishing(false)
    }
  }

  const returnToPhone = sessionReport?.inspectionProfile === 'pre_purchase_phone'
  const phoneInspectionUrl = sessionId ? `/tests/inspection/phone?session=${encodeURIComponent(sessionId)}` : '/tests/inspection/phone'
  const fullCheckUrl = getFullCheckUrl(sessionId, returnToPhone)

  return (
    <div className="page-stack test-chooser-page">
      <header className="test-chooser-heading">
        <h1>Device tests</h1>
        <p>Select a test to get started.</p>
      </header>

      {sessionId && (
        <section className="inspection-session-banner" aria-labelledby="inspection-session-title">
          <div className="inspection-session-heading">
            <span className="inspection-session-mark"><ShieldCheck size={18} /></span>
            <div><h2 id="inspection-session-title">{sessionReport?.label || 'Opening report…'}</h2><p>{sessionReport ? `${sessionReport.results.length} ${sessionReport.results.length === 1 ? 'result' : 'results'} saved` : 'Loading saved results…'}</p></div>
          </div>
          {sessionLoading && <div role="status">Opening this report…</div>}
          <div className="inspection-session-actions">
            {returnToPhone && <Link className="text-button" to={phoneInspectionUrl}>Phone inspection</Link>}
            <button className="button button-outline" type="button" onClick={() => void finishSession()} disabled={!sessionReport || finishing || sessionReport.results.length === 0}>{finishing ? 'Finishing…' : 'Finish report'} <ArrowRight size={15} /></button>
            {sessionReport && <Link className="text-button" to={`/reports/${sessionReport.id}`}>View saved report</Link>}
          </div>
          {sessionError && <div className="inline-error" role="alert"><Info size={15} />{sessionError}</div>}
        </section>
      )}

      <section className="test-full-check" aria-labelledby="test-full-check-title">
        <div className="test-full-check-main">
          <span className="test-full-check-icon" aria-hidden="true"><Activity size={21} /></span>
          <div className="test-full-check-copy"><h2 id="test-full-check-title">Full device check</h2><p>Run through the available tests and save your results in one report.</p></div>
        </div>
        <Link
          className="button button-primary test-full-check-action"
          to={fullCheckUrl}
          aria-disabled={Boolean(sessionId && (sessionLoading || !sessionReport))}
          onClick={(event) => { if (sessionId && (sessionLoading || !sessionReport)) event.preventDefault() }}
        >
          {sessionId && (sessionLoading || !sessionReport) ? 'Opening report…' : 'Start check'} <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </section>

      <section className="test-chooser-section" id="screen-tests" aria-labelledby="screen-tests-heading">
        <h2 className="test-chooser-section-title" id="screen-tests-heading">Display</h2>
        <div className="test-chooser-list">
          {DISPLAY_TESTS.map((test) => {
            const Icon = displayIcons[test.icon]
            const copy = displayCopy[test.id] ?? { title: test.title, description: test.description }
            const href = withReportId(`/tests/display/start?pattern=${test.id}`, sessionId, returnToPhone)
            return <TestRow key={test.id} title={copy.title} description={copy.description} to={href} icon={Icon} />
          })}
        </div>
      </section>

      <section className="test-chooser-section" id="touch-tests" aria-labelledby="touch-tests-heading">
        <h2 className="test-chooser-section-title" id="touch-tests-heading">Touchscreen</h2>
        <div className="test-chooser-list">
          {TOUCH_TESTS.map((test) => {
            const Icon = touchIcons[test.id]
            const copy = touchCopy[test.id]
            const href = withReportId(`/tests/touch/${test.id}`, sessionId, returnToPhone)
            return <TestRow key={test.id} title={copy.title} description={copy.description} to={href} icon={Icon} />
          })}
        </div>
      </section>

      <section className="test-chooser-section" id="device-tests" aria-labelledby="device-tests-heading">
        <h2 className="test-chooser-section-title" id="device-tests-heading">Audio, camera & sensors</h2>
        <div className="test-chooser-list">
          {deviceOrder.map((id) => {
            const test = DEVICE_CHECKS.find((candidate) => candidate.id === id)!
            const Icon = deviceIcons[test.id]
            const copy = deviceCopy[test.id]
            const href = withReportId(`/tests/device/${test.id}`, sessionId, returnToPhone)
            return <TestRow key={test.id} title={copy.title} description={copy.description} to={href} icon={Icon} />
          })}
        </div>
      </section>

      {!sessionId && (
        <details className="inspection-session-start">
          <summary><span><strong>Create a report for selected tests</strong><small>Save individual results together.</small></span><ChevronRight size={16} aria-hidden="true" /></summary>
          <form onSubmit={(event) => void startSession(event)}>
            <label className="field-label">Report name<input value={label} maxLength={60} onChange={(event) => setLabel(event.target.value)} placeholder="For example, device inspection" /></label>
            <label className="field-label">Optional context<textarea rows={2} maxLength={300} value={context} onChange={(event) => setContext(event.target.value)} placeholder="Add a note for this report" /></label>
            {sessionError && <div className="inline-error" role="alert"><Info size={15} />{sessionError}</div>}
            <button className="button button-primary" type="submit" disabled={starting}>{starting ? 'Starting…' : 'Start report'} <ArrowRight size={16} aria-hidden="true" /></button>
          </form>
        </details>
      )}

      <p className="test-chooser-note">Some tests depend on browser support. Visual and physical checks require your own inspection.</p>
    </div>
  )
}
