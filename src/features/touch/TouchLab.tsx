import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleHelp,
  Expand,
  Fingerprint,
  Grid3X3,
  Hand,
  Move,
  Minimize,
  ScanLine,
  Timer,
  X,
} from 'lucide-react'
import { detectDevice } from '../../core/capabilities'
import { createReport, createResult } from '../../core/report'
import { getTest, registerTests } from '../../core/registry'
import { getReport, saveReport } from '../../core/storage'
import type { TestCategory, TestObservation } from '../../core/types'
import {
  EDGE_ZONE_IDS,
  EDGE_ZONE_LABELS,
  GRID_COLUMNS,
  GRID_ROWS,
  GRID_TOTAL,
  MIN_DRAWING_STROKES,
  edgeZonesAt,
  formatCellNumber,
  formatCssPoint,
  gridCellAt,
  gridCoverage,
  normalizedCoordinate,
  touchEvidenceIsComplete,
  touchResultStatus,
  type EdgeZoneId,
  type UserImpression,
} from './evidence'

export type TouchExerciseId = 'drawing' | 'grid' | 'edges' | 'multitouch'
type PointerInputType = 'mouse' | 'touch' | 'pen' | 'unknown'
type StrokeOutcome = 'active' | 'completed' | 'cancelled' | 'lost-capture' | 'session-ended'

export interface ExerciseDefinition {
  id: TouchExerciseId
  title: string
  eyebrow: string
  description: string
  duration: string
  icon: typeof Move
}

interface StagePoint {
  x: number
  y: number
  nx: number
  ny: number
}

interface PointerStroke {
  pointerId: number
  pointerType: PointerInputType
  start: StagePoint
  end: StagePoint | null
  points: StagePoint[]
  distanceCssPx: number
  outcome: StrokeOutcome
}

interface ActivePointer {
  pointerType: PointerInputType
  point: StagePoint
}

interface PointerCounts {
  down: number
  move: number
  up: number
  cancel: number
  lostCapture: number
}

export const TOUCH_TESTS: ExerciseDefinition[] = [
  { id: 'drawing', title: 'Draw a path', eyebrow: 'TRACE / 01', description: 'Draw three long lines with your finger.', duration: 'About 30 sec', icon: Move },
  { id: 'grid', title: 'Touch the grid', eyebrow: 'COVERAGE / 02', description: 'Touch all 20 squares with your finger.', duration: 'About 1 min', icon: Grid3X3 },
  { id: 'edges', title: 'Check the edges', eyebrow: 'PERIMETER / 03', description: 'Touch each side and corner of the screen.', duration: 'About 45 sec', icon: ScanLine },
  { id: 'multitouch', title: 'Use two fingers', eyebrow: 'SIMULTANEOUS / 04', description: 'Place two fingers on the screen at once.', duration: 'About 20 sec', icon: Fingerprint },
]

const TOUCH_COPY: Record<TouchExerciseId, { intro: string; task: string; limitation: string }> = {
  drawing: {
    intro: 'Draw three long lines with one finger. Lift between lines.',
    task: 'Keep your finger on the screen as you draw each line.',
    limitation: 'The trace shows touch points the browser received. It does not measure response time or confirm hardware condition.',
  },
  grid: {
    intro: 'Touch every square with your finger.',
    task: 'Touch all 20 squares, one at a time or in a sweep.',
    limitation: 'This records where the browser received touch input. It does not measure touch delay or certify the screen.',
  },
  edges: {
    intro: 'Trace the border with one finger, then touch each corner.',
    task: 'Reach all four sides and all four corners with your finger.',
    limitation: 'The targets sit inside the browser test area and may not match the exact edge of the glass.',
  },
  multitouch: {
    intro: 'Place two fingers down at once. Move them separately, then lift.',
    task: 'Keep both fingers on the screen together. A mouse, pen, or keyboard cannot complete this check.',
    limitation: 'This reports simultaneous touch events from the browser. It cannot tell the phone’s maximum hardware touch count.',
  },
}

const EMPTY_POINTER_COUNTS: PointerCounts = { down: 0, move: 0, up: 0, cancel: 0, lostCapture: 0 }

registerTests(TOUCH_TESTS.map((test) => ({
  id: `touch.${test.id}`,
  title: test.title,
  category: 'touch' as const,
  description: test.description,
  duration: test.duration,
  checkSupport: (device) => device.hasPointerEvents
    ? { level: 'supported' as const }
    : { level: 'unsupported' as const, reason: 'This browser does not report Pointer Events.' },
})))

function PageIntro({ title, kicker, description, aside }: { title: string; kicker: string; description: string; aside?: ReactNode }) {
  return <div className="page-intro"><div><div className="eyebrow">{kicker}</div><h1>{title}</h1><p>{description}</p></div>{aside && <div className="page-intro-aside">{aside}</div>}</div>
}

function zoneButtonLabel(zone: EdgeZoneId, pointerZones: Set<EdgeZoneId>, keyboardZones: Set<EdgeZoneId>): string {
  if (pointerZones.has(zone)) return `${EDGE_ZONE_LABELS[zone]}, touch input received`
  if (keyboardZones.has(zone)) return `${EDGE_ZONE_LABELS[zone]}, keyboard marked; touch input not received`
  return `${EDGE_ZONE_LABELS[zone]}, not reached`
}

export function TouchLabPage() {
  const navigate = useNavigate()
  return (
    <div className="page-stack touch-lab-page">
      <PageIntro
        kicker="TOUCHSCREEN / 4 TESTS"
        title="Touchscreen tests"
        description="Try a few simple checks with your finger. See which touches the browser receives."
        aside={<div className="touch-index-stamp"><span>LOCAL</span><strong>4 TESTS</strong><small>NO DIAGNOSIS</small></div>}
      />
      <div className="touch-exercise-list" aria-label="Touch exercises">
        {TOUCH_TESTS.map((test, index) => (
          <button className="touch-exercise-row" key={test.id} type="button" onClick={() => navigate(`/tests/touch/${test.id}`)}>
            <span className="touch-exercise-index">0{index + 1}</span>
            <span className="touch-exercise-content">
              <span className="eyebrow">{test.eyebrow}</span>
              <strong>{test.title}</strong>
              <span>{test.description}</span>
            </span>
            <span className="touch-exercise-duration"><Timer size={15} />{test.duration}</span>
            <span className="touch-exercise-launch"><span>Start</span><ArrowRight size={16} /></span>
          </button>
        ))}
      </div>
      <div className="touch-note"><CircleHelp size={18} /><p>These checks show the touches your browser receives. They can’t measure response time or diagnose hardware.</p></div>
    </div>
  )
}

function ObservationPrompt({
  evidenceComplete,
  evidenceSummary,
  onSave,
  onCancel,
  saving,
}: {
  evidenceComplete: boolean
  evidenceSummary: string
  onSave: (choice: UserImpression, note: string) => void
  onCancel: () => void
  saving: boolean
}) {
  const [choice, setChoice] = useState<UserImpression | null>(null)
  const [note, setNote] = useState('')
  const previewStatus = choice ? touchResultStatus(choice, evidenceComplete) : null

  return <section className="touch-observation-box" aria-labelledby="touch-observation-title">
    <div className="touch-observation-heading">
      <span className="observation-mark"><Hand size={18} /></span>
      <div><div className="eyebrow">YOUR IMPRESSION / SEPARATE FROM BROWSER DATA</div><h2 id="touch-observation-title">How did that feel?</h2></div>
    </div>
    <p className="touch-observation-explainer">This is your note. It does not change the events the browser recorded.</p>
    <div className={`touch-evidence-verdict ${evidenceComplete ? 'is-complete' : 'is-incomplete'}`}>
      <span className="eyebrow">BROWSER EVIDENCE · {evidenceComplete ? 'TASK CRITERIA MET' : 'INCOMPLETE'}</span>
      <p>{evidenceSummary}</p>
      {!evidenceComplete && <small>If you report no issue, the saved result will still be inconclusive until the task’s evidence criteria are met.</small>}
    </div>
    <div className="observation-choices touch-observation-choices" role="group" aria-label="Your impression">
      <button type="button" aria-pressed={choice === 'clear'} className={`observation-choice ${choice === 'clear' ? 'is-selected' : ''}`} onClick={() => setChoice('clear')}><span className="choice-symbol choice-symbol-clear">✓</span><span>No issue noticed</span></button>
      <button type="button" aria-pressed={choice === 'issue'} className={`observation-choice ${choice === 'issue' ? 'is-selected' : ''}`} onClick={() => setChoice('issue')}><span className="choice-symbol choice-symbol-issue">!</span><span>Something felt off</span></button>
      <button type="button" aria-pressed={choice === 'unsure'} className={`observation-choice ${choice === 'unsure' ? 'is-selected' : ''}`} onClick={() => setChoice('unsure')}><span className="choice-symbol choice-symbol-unsure">?</span><span>Not sure</span></button>
    </div>
    {choice === 'issue' && <label className="field-label touch-note-label">Add a note <span className="optional-label">Optional</span><textarea rows={2} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} placeholder="What felt unusual?" /></label>}
    {previewStatus && <div className="touch-status-preview" role="status"><span className={`status-pill status-${previewStatus}`}><i />{previewStatus === 'passed' ? 'Your impression · no issue noticed' : previewStatus === 'attention' ? 'Your impression · concern noted' : 'Uncertain or incomplete'}</span><span>{previewStatus === 'inconclusive' ? 'Task evidence and your impression remain separate in the report.' : previewStatus === 'attention' ? 'Your concern is recorded separately from browser evidence.' : 'Your impression is recorded separately from task evidence.'}</span></div>}
    <div className="button-row touch-observation-actions"><button className="button button-primary" type="button" disabled={!choice || saving} onClick={() => choice && onSave(choice, note)}>{saving ? 'Saving locally…' : 'Save result'} <ArrowRight size={16} /></button><button className="button button-ghost" type="button" onClick={onCancel}>Keep testing</button></div>
  </section>
}

function StrokePath({ stroke }: { stroke: PointerStroke }) {
  if (!stroke.points.length) return null
  const path = stroke.points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.nx * 1000} ${point.ny * 1000}`).join(' ')
  const first = stroke.points[0]!
  const last = stroke.points[stroke.points.length - 1]!
  return <g className={`stroke-trace stroke-${stroke.outcome}`}>
    <path d={path} />
    <circle className="stroke-start-mark" cx={first.nx * 1000} cy={first.ny * 1000} r="9" />
    <circle className="stroke-end-mark" cx={last.nx * 1000} cy={last.ny * 1000} r="6" />
  </g>
}

export function TouchTestPage() {
  const { testId = 'drawing' } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const isFullCheck = searchParams.get('flow') === 'full'
  const fullCheckReportId = searchParams.get('report')
  const inspectionSessionId = searchParams.get('session')
  const returnToPhone = searchParams.get('return') === 'phone'
  const stepValue = Number(searchParams.get('step'))
  const guidedStep = Number.isInteger(stepValue) && stepValue >= 0 ? stepValue : 1
  const test = TOUCH_TESTS.find((item) => item.id === testId)
  const validTestId = test?.id
  const copy = validTestId ? TOUCH_COPY[validTestId] : undefined
  const support = validTestId ? getTest(`touch.${validTestId}`)?.checkSupport(detectDevice()) : undefined
  const stageRef = useRef<HTMLDivElement>(null)
  const coverageGridRef = useRef<HTMLDivElement>(null)
  const sessionRef = useRef<HTMLDivElement>(null)
  const activePointers = useRef(new Map<number, ActivePointer>())
  const sessionStart = useRef(new Date().toISOString())
  const wasFullscreen = useRef(false)
  const [started, setStarted] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [fullscreenNotice, setFullscreenNotice] = useState('')
  const [strokes, setStrokes] = useState<PointerStroke[]>([])
  const [pointerEventCount, setPointerEventCount] = useState(0)
  const [pointerCounts, setPointerCounts] = useState<PointerCounts>(EMPTY_POINTER_COUNTS)
  const [pointerTypes, setPointerTypes] = useState<Set<string>>(new Set())
  const [inputTypes, setInputTypes] = useState<Set<string>>(new Set())
  const [captureFailures, setCaptureFailures] = useState(0)
  const [movesWithoutActiveStroke, setMovesWithoutActiveStroke] = useState(0)
  const [keyboardActivations, setKeyboardActivations] = useState(0)
  const [pointerCells, setPointerCells] = useState<Set<number>>(new Set())
  const [keyboardCells, setKeyboardCells] = useState<Set<number>>(new Set())
  const [pointerEdgeZones, setPointerEdgeZones] = useState<Set<EdgeZoneId>>(new Set())
  const [keyboardEdgeZones, setKeyboardEdgeZones] = useState<Set<EdgeZoneId>>(new Set())
  const [maxConcurrentPointers, setMaxConcurrentPointers] = useState(0)
  const [maxConcurrentTouchPointers, setMaxConcurrentTouchPointers] = useState(0)
  const [pointerIdsObserved, setPointerIdsObserved] = useState<Set<number>>(new Set())
  const [simultaneousPointerIds, setSimultaneousPointerIds] = useState<number[]>([])
  const [simultaneousTouchPointerIds, setSimultaneousTouchPointerIds] = useState<number[]>([])
  const [showObservation, setShowObservation] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    if (!test) navigate('/tests/touch', { replace: true })
  }, [navigate, test])

  useEffect(() => {
    const onFullscreenChange = () => {
      const active = document.fullscreenElement === sessionRef.current
      setIsFullscreen(active)
      if (!active && wasFullscreen.current) {
        setFullscreenNotice('Native fullscreen ended. Your exercise stays on its own screen; use Enter fullscreen to retry or finish the exercise.')
      }
      wasFullscreen.current = active
    }
    document.addEventListener('fullscreenchange', onFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange)
  }, [])

  useEffect(() => () => {
    activePointers.current.clear()
    const fullscreenElement = document.fullscreenElement
    if (fullscreenElement instanceof HTMLElement && fullscreenElement.classList.contains('touch-session-page') && document.exitFullscreen) {
      void document.exitFullscreen().catch(() => undefined)
    }
  }, [])

  useEffect(() => {
    document.body.classList.toggle('touch-mode', started)
    return () => document.body.classList.remove('touch-mode')
  }, [started])

  const resetEvidence = () => {
    activePointers.current.clear()
    setStrokes([])
    setPointerEventCount(0)
    setPointerCounts(EMPTY_POINTER_COUNTS)
    setPointerTypes(new Set())
    setInputTypes(new Set())
    setCaptureFailures(0)
    setMovesWithoutActiveStroke(0)
    setKeyboardActivations(0)
    setPointerCells(new Set())
    setKeyboardCells(new Set())
    setPointerEdgeZones(new Set())
    setKeyboardEdgeZones(new Set())
    setMaxConcurrentPointers(0)
    setMaxConcurrentTouchPointers(0)
    setActivePointerPoints([])
    setPointerIdsObserved(new Set())
    setSimultaneousPointerIds([])
    setSimultaneousTouchPointerIds([])
  }

  const requestExerciseFullscreen = async () => {
    const session = sessionRef.current
    if (!session?.requestFullscreen) {
      setIsFullscreen(false)
      setFullscreenNotice('Native fullscreen is unavailable. Your exercise stays on its own screen; use the fullscreen control to retry or finish.')
      return false
    }
    try {
      await session.requestFullscreen()
      setIsFullscreen(true)
      wasFullscreen.current = true
      setFullscreenNotice('')
      return true
    } catch {
      setIsFullscreen(false)
      setFullscreenNotice('Native fullscreen was denied. Your exercise stays on its own screen; you can retry from the fullscreen control.')
      return false
    }
  }

  const leaveExerciseFullscreen = async (showInlineNotice = true) => {
    if (!document.fullscreenElement || !document.exitFullscreen) {
      setIsFullscreen(false)
      wasFullscreen.current = false
      return
    }
    try {
      await document.exitFullscreen()
      setIsFullscreen(false)
      wasFullscreen.current = false
      if (showInlineNotice) setFullscreenNotice('Native fullscreen ended. Your exercise stays on its own screen; use Enter fullscreen to retry or finish.')
    } catch {
      setFullscreenNotice('The browser could not leave fullscreen. Use Escape or the browser’s fullscreen control to return to the exercise.')
    }
  }

  const toggleExerciseFullscreen = () => {
    if (isFullscreen) void leaveExerciseFullscreen()
    else void requestExerciseFullscreen()
  }

  const start = () => {
    sessionStart.current = new Date().toISOString()
    resetEvidence()
    setSaveError('')
    setShowObservation(false)
    setStarted(true)
    setFullscreenNotice('')
    void requestExerciseFullscreen()
  }

  const pointFromClient = (surface: HTMLDivElement, clientX: number, clientY: number): StagePoint => {
    const rect = surface.getBoundingClientRect()
    const width = Math.max(1, rect.width)
    const height = Math.max(1, rect.height)
    const x = Math.max(0, Math.min(width, clientX - rect.left))
    const y = Math.max(0, Math.min(height, clientY - rect.top))
    return { x, y, nx: normalizedCoordinate(x / width), ny: normalizedCoordinate(y / height) }
  }

  const getPoint = (event: ReactPointerEvent<HTMLDivElement>): StagePoint => pointFromClient(stageRef.current ?? event.currentTarget, event.clientX, event.clientY)

  const getCoalescedPoints = (event: ReactPointerEvent<HTMLDivElement>): StagePoint[] => {
    const nativeEvent = event.nativeEvent
    let samples: PointerEvent[] = []
    try {
      samples = typeof nativeEvent.getCoalescedEvents === 'function' ? nativeEvent.getCoalescedEvents() : []
    } catch {
      // Coalesced-event access is optional; the dispatched pointer event remains the fallback.
    }
    const points: StagePoint[] = []
    const surface = stageRef.current ?? event.currentTarget
    for (const sample of [...samples, nativeEvent]) {
      const point = pointFromClient(surface, sample.clientX, sample.clientY)
      const previous = points[points.length - 1]
      if (!previous || previous.x !== point.x || previous.y !== point.y) points.push(point)
    }
    return points
  }

  const recordPointerEvent = (event: ReactPointerEvent<HTMLDivElement>, kind: keyof PointerCounts) => {
    const pointerType = (event.pointerType || 'unknown') as PointerInputType
    setPointerEventCount((value) => value + 1)
    setPointerCounts((previous) => ({ ...previous, [kind]: previous[kind] + 1 }))
    setPointerTypes((previous) => new Set(previous).add(pointerType))
    setInputTypes((previous) => new Set(previous).add(pointerType))
    return pointerType
  }

  const markGridAt = (point: StagePoint) => {
    const stageRect = stageRef.current?.getBoundingClientRect()
    const gridRect = coverageGridRef.current?.getBoundingClientRect()
    if (!stageRect || !gridRect || gridRect.width <= 0 || gridRect.height <= 0) return
    const x = (point.x - (gridRect.left - stageRect.left)) / gridRect.width
    const y = (point.y - (gridRect.top - stageRect.top)) / gridRect.height
    if (x < 0 || x > 1 || y < 0 || y > 1) return
    setPointerCells((previous) => new Set(previous).add(gridCellAt(x, y)))
  }

  const markEdgesAt = (point: StagePoint) => {
    const zones = edgeZonesAt(point.nx, point.ny)
    if (!zones.length) return
    setPointerEdgeZones((previous) => new Set([...previous, ...zones]))
  }

  const updateMultiPointerEvidence = (nextActive: Map<number, ActivePointer>) => {
    const count = nextActive.size
    const touchIds = [...nextActive.entries()].filter(([, active]) => active.pointerType === 'touch').map(([id]) => id)
    setMaxConcurrentPointers((value) => Math.max(value, count))
    setMaxConcurrentTouchPointers((value) => Math.max(value, touchIds.length))
    if (count >= 2) setSimultaneousPointerIds((value) => value.length ? value : [...nextActive.keys()].slice(0, 2))
    if (touchIds.length >= 2) setSimultaneousTouchPointerIds((value) => value.length ? value : touchIds.slice(0, 2))
  }

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!started || !validTestId) return
    const target = event.target
    const beganOnControl = target instanceof Element && Boolean(target.closest('button, a, input, select, textarea, [role="button"]'))
    if (!beganOnControl) event.preventDefault()
    const pointerType = recordPointerEvent(event, 'down')
    const point = getPoint(event)
    const pointerId = event.pointerId
    if (!beganOnControl) {
      try {
        event.currentTarget.setPointerCapture(pointerId)
      } catch {
        setCaptureFailures((value) => value + 1)
      }
    }

    activePointers.current.set(pointerId, { pointerType, point })
    setPointerIdsObserved((previous) => new Set(previous).add(pointerId))
    setPointersState(activePointers.current)

    if (validTestId === 'drawing') {
      const stroke: PointerStroke = { pointerId, pointerType, start: point, end: null, points: [point], distanceCssPx: 0, outcome: 'active' }
      setStrokes((previous) => [...previous, stroke])
    }
    if (pointerType === 'touch' && validTestId === 'grid') markGridAt(point)
    if (pointerType === 'touch' && validTestId === 'edges') markEdgesAt(point)
    if (validTestId === 'multitouch') updateMultiPointerEvidence(activePointers.current)
  }

  const setPointersState = (pointers: Map<number, ActivePointer>) => {
    if (validTestId !== 'multitouch') return
    setActivePointerPoints([...pointers.entries()].map(([pointerId, value]) => ({ pointerId, pointerType: value.pointerType, x: value.point.nx, y: value.point.ny })))
  }

  const [activePointerPoints, setActivePointerPoints] = useState<Array<{ pointerId: number; pointerType: string; x: number; y: number }>>([])

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!started || !validTestId) return
    const active = activePointers.current.get(event.pointerId)
    if (!active) {
      if (validTestId === 'drawing') {
        recordPointerEvent(event, 'move')
        setMovesWithoutActiveStroke((value) => value + 1)
      }
      return
    }
    event.preventDefault()
    const pointerType = recordPointerEvent(event, 'move')
    const points = getCoalescedPoints(event)
    const point = points[points.length - 1] ?? getPoint(event)
    activePointers.current.set(event.pointerId, { pointerType, point })
    if (validTestId === 'drawing') {
      setStrokes((previous) => previous.map((stroke) => {
        if (stroke.pointerId !== event.pointerId || stroke.outcome !== 'active') return stroke
        let last = stroke.points[stroke.points.length - 1]
        let distance = 0
        const appended: StagePoint[] = []
        for (const sample of points) {
          if (last && last.x === sample.x && last.y === sample.y) continue
          if (last) distance += Math.hypot(sample.x - last.x, sample.y - last.y)
          appended.push(sample)
          last = sample
        }
        return { ...stroke, points: [...stroke.points, ...appended], distanceCssPx: stroke.distanceCssPx + distance }
      }))
    }
    if (active.pointerType === 'touch' && validTestId === 'grid') points.forEach(markGridAt)
    if (active.pointerType === 'touch' && validTestId === 'edges') points.forEach(markEdgesAt)
    if (validTestId === 'multitouch') setPointersState(activePointers.current)
  }

  const finishPointer = (event: ReactPointerEvent<HTMLDivElement>, kind: 'up' | 'cancel' | 'lostCapture') => {
    const active = activePointers.current.get(event.pointerId)
    if (!active) return
    recordPointerEvent(event, kind)
    const point = getPoint(event)
    if (active.pointerType === 'touch' && validTestId === 'grid') markGridAt(point)
    if (active.pointerType === 'touch' && validTestId === 'edges') markEdgesAt(point)
    if (validTestId === 'drawing') {
      setStrokes((previous) => previous.map((stroke) => {
        if (stroke.pointerId !== event.pointerId || stroke.outcome !== 'active') return stroke
        const last = stroke.points[stroke.points.length - 1]
        const delta = last ? Math.hypot(point.x - last.x, point.y - last.y) : 0
        const outcome: StrokeOutcome = kind === 'up' ? 'completed' : kind === 'cancel' ? 'cancelled' : 'lost-capture'
        return { ...stroke, end: point, points: [...stroke.points, point], distanceCssPx: stroke.distanceCssPx + delta, pointerType: active.pointerType, outcome }
      }))
    }
    activePointers.current.delete(event.pointerId)
    setPointersState(activePointers.current)
    if (validTestId === 'multitouch') updateMultiPointerEvidence(activePointers.current)
  }

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => finishPointer(event, 'up')
  const onPointerCancel = (event: ReactPointerEvent<HTMLDivElement>) => finishPointer(event, 'cancel')
  const onLostPointerCapture = (event: ReactPointerEvent<HTMLDivElement>) => finishPointer(event, 'lostCapture')

  useEffect(() => {
    if (!started) return
    const stopForInterruption = () => {
      if (document.visibilityState !== 'hidden') return
      const activeIds = new Set(activePointers.current.keys())
      if (validTestId === 'drawing' && activeIds.size) {
        setStrokes((previous) => previous.map((stroke) => activeIds.has(stroke.pointerId) && stroke.outcome === 'active'
          ? { ...stroke, outcome: 'session-ended' }
          : stroke))
      }
      activePointers.current.clear()
      setActivePointerPoints([])
      setStarted(false)
      setShowObservation(true)
      setFullscreenNotice('The exercise was paused when this page was hidden. Evidence received so far remains available; retry or save it after returning.')
    }
    document.addEventListener('visibilitychange', stopForInterruption)
    window.addEventListener('pagehide', stopForInterruption)
    return () => {
      document.removeEventListener('visibilitychange', stopForInterruption)
      window.removeEventListener('pagehide', stopForInterruption)
    }
  }, [started, validTestId])

  const markGridFromKeyboard = (event: ReactMouseEvent<HTMLButtonElement>, cell: number) => {
    if (!started || event.detail !== 0) return
    setKeyboardActivations((value) => value + 1)
    setInputTypes((previous) => new Set(previous).add('keyboard'))
    setKeyboardCells((previous) => new Set(previous).add(cell))
  }

  const markEdgeFromKeyboard = (event: ReactMouseEvent<HTMLButtonElement>, zone: EdgeZoneId) => {
    if (!started || event.detail !== 0) return
    setKeyboardActivations((value) => value + 1)
    setInputTypes((previous) => new Set(previous).add('keyboard'))
    setKeyboardEdgeZones((previous) => new Set(previous).add(zone))
  }

  const finish = () => {
    if (activePointers.current.size) {
      const activeIds = new Set(activePointers.current.keys())
      if (validTestId === 'drawing') {
        setStrokes((previous) => previous.map((stroke) => activeIds.has(stroke.pointerId) && stroke.outcome === 'active' ? { ...stroke, outcome: 'session-ended' } : stroke))
      }
      activePointers.current.clear()
      setPointersState(activePointers.current)
    }
    setStarted(false)
    setShowObservation(true)
  }

  const pointerCellsCoverage = useMemo(() => gridCoverage(pointerCells), [pointerCells])
  const touchStrokes = strokes.filter((stroke) => stroke.pointerType === 'touch')
  const completedStrokes = touchStrokes.filter((stroke) => stroke.outcome === 'completed')
  const otherCompletedStrokes = strokes.filter((stroke) => stroke.pointerType !== 'touch' && stroke.outcome === 'completed')
  const completedStrokePointCount = completedStrokes.reduce((total, stroke) => total + stroke.points.length, 0)
  const completedStrokeDistance = completedStrokes.reduce((total, stroke) => total + stroke.distanceCssPx, 0)
  const touchSampledPoints = touchStrokes.reduce((total, stroke) => total + stroke.points.length, 0)
  const touchStrokeDistance = touchStrokes.reduce((total, stroke) => total + stroke.distanceCssPx, 0)
  const totalSampledPoints = strokes.reduce((total, stroke) => total + stroke.points.length, 0)
  const totalStrokeDistance = strokes.reduce((total, stroke) => total + stroke.distanceCssPx, 0)
  const drawingComplete = touchEvidenceIsComplete({ testId: 'drawing', completedStrokes: completedStrokes.length, sampledPoints: completedStrokePointCount, distanceCssPx: completedStrokeDistance })
  const gridComplete = touchEvidenceIsComplete({ testId: 'grid', touchedCells: pointerCellsCoverage.touchedCount })
  const edgesComplete = touchEvidenceIsComplete({ testId: 'edges', edgeZones: pointerEdgeZones.size })
  const multiComplete = touchEvidenceIsComplete({ testId: 'multitouch', simultaneousTouchPointers: simultaneousTouchPointerIds.length >= 2 })
  const evidenceComplete = validTestId === 'drawing' ? drawingComplete
    : validTestId === 'grid' ? gridComplete
      : validTestId === 'edges' ? edgesComplete
        : multiComplete
  const nonTouchTypes = [...pointerTypes].filter((type) => type !== 'touch').map((type) => type === 'unknown' ? 'other input' : type).join(' or ')
  const inputTypeLabel = pointerTypes.has('touch') ? 'Touch input received'
    : nonTouchTypes ? `Use touch input, not ${nonTouchTypes}`
      : 'Use a finger on the screen'
  const edgeMisses = EDGE_ZONE_IDS.filter((zone) => !pointerEdgeZones.has(zone))
  const cellNumberList = (cells: Iterable<number>) => [...cells].sort((a, b) => a - b).map(formatCellNumber)
  const drawingEvidenceSummary = `${completedStrokes.length} touch lines completed. ${drawingComplete ? 'The browser received a clear trace.' : 'Draw three longer lines with your finger to complete the check.'}`
  const evidenceSummary = validTestId === 'drawing' ? drawingEvidenceSummary
    : validTestId === 'grid' ? `${pointerCellsCoverage.touchedCount} of ${GRID_TOTAL} squares received touch input. ${pointerCellsCoverage.untouchedCells.length ? `Still to reach: ${cellNumberList(pointerCellsCoverage.untouchedCells).join(', ')}.` : 'All squares received touch input.'}`
      : validTestId === 'edges' ? `${pointerEdgeZones.size} of ${EDGE_ZONE_IDS.length} areas received touch input. ${edgeMisses.length ? `Still to reach: ${edgeMisses.map((zone) => EDGE_ZONE_LABELS[zone]).join(', ')}.` : 'Every side and corner received touch input.'}`
        : `${maxConcurrentTouchPointers} touch points observed at once. ${multiComplete ? 'Two touch points were seen together.' : 'Keep both fingers down together to complete the check.'}`

  const buildBrowserObservations = (): TestObservation[] => {
    const recordedAt = new Date().toISOString()
    const types = [...inputTypes].join(', ') || 'none'
    const pointerTypeSummary = [...pointerTypes].join(', ') || 'none'
    const common = `Pointer events received: ${pointerEventCount} (${pointerCounts.down} down, ${pointerCounts.move} move, ${pointerCounts.up} up, ${pointerCounts.cancel} cancel, ${pointerCounts.lostCapture} unexpected lost capture). Pointer types: ${pointerTypeSummary}. Input types including keyboard: ${types}. Pointer capture requests not accepted: ${captureFailures}.`
    const observations: TestObservation[] = [{ source: 'browser', text: common, recordedAt }]

    if (validTestId === 'drawing') {
      observations.push({ source: 'browser', text: `Stroke summary: ${strokes.length} total strokes; ${completedStrokes.length} completed touch strokes; ${otherCompletedStrokes.length} completed mouse, pen, or other strokes; ${strokes.filter((stroke) => stroke.outcome === 'cancelled').length} cancelled; ${strokes.filter((stroke) => stroke.outcome === 'lost-capture').length} ended after lost pointer capture; ${strokes.filter((stroke) => stroke.outcome === 'session-ended').length} still active when the session ended. Touch traces: ${touchSampledPoints} samples and ${Math.round(touchStrokeDistance)} CSS px; all input: ${totalSampledPoints} samples and ${Math.round(totalStrokeDistance)} CSS px; ${movesWithoutActiveStroke} pointer moves received without an active stroke.`, recordedAt })
      if (!strokes.length) observations.push({ source: 'browser', text: 'No pointerdown was received on the drawing surface; no stroke start or end is available.', recordedAt })
      strokes.slice(0, 30).forEach((stroke, index) => {
        const start = formatCssPoint(stroke.start)
        const end = stroke.end ? formatCssPoint(stroke.end) : 'no end point received'
        observations.push({ source: 'browser', text: `Stroke ${index + 1}: pointer #${stroke.pointerId} (${stroke.pointerType}); started at ${start}; ${stroke.end ? `ended at ${end}` : end}; ${stroke.points.length} sampled points; ${Math.round(stroke.distanceCssPx)} CSS px sampled distance; ${stroke.outcome}.`, recordedAt })
      })
    }
    if (validTestId === 'grid') {
      const rows = pointerCellsCoverage.rowCounts.map((count, index) => `row ${String(index + 1).padStart(2, '0')} ${count}/${GRID_COLUMNS}`).join('; ')
      const columns = pointerCellsCoverage.columnCounts.map((count, index) => `column ${String(index + 1).padStart(2, '0')} ${count}/${GRID_ROWS}`).join('; ')
      observations.push({ source: 'browser', text: `Touch coverage: ${pointerCellsCoverage.touchedCount}/${GRID_TOTAL} squares. Squares without touch input: ${pointerCellsCoverage.untouchedCells.length ? cellNumberList(pointerCellsCoverage.untouchedCells).join(', ') : 'none'}.`, recordedAt })
      observations.push({ source: 'browser', text: `Coverage by row: ${rows}. Coverage by column: ${columns}. Keyboard-activated cells (not counted as pointer coverage): ${keyboardCells.size ? cellNumberList(keyboardCells).join(', ') : 'none'}; keyboard activations: ${keyboardActivations}.`, recordedAt })
    }
    if (validTestId === 'edges') {
      const zoneList = EDGE_ZONE_IDS.map((zone) => `${EDGE_ZONE_LABELS[zone]}: ${pointerEdgeZones.has(zone) ? 'observed' : 'not observed'}`).join('; ')
      observations.push({ source: 'browser', text: `Touch input by area: ${zoneList}.`, recordedAt })
      observations.push({ source: 'browser', text: `Areas not reached by touch input: ${edgeMisses.length ? edgeMisses.map((zone) => EDGE_ZONE_LABELS[zone]).join(', ') : 'none'}. Keyboard-marked areas, kept separate: ${keyboardEdgeZones.size ? [...keyboardEdgeZones].map((zone) => EDGE_ZONE_LABELS[zone]).join(', ') : 'none'}.`, recordedAt })
    }
    if (validTestId === 'multitouch') {
      const pointerPair = simultaneousPointerIds.length ? simultaneousPointerIds.map((id) => `#${id}`).join(' + ') : 'none observed'
      const touchPair = simultaneousTouchPointerIds.length ? simultaneousTouchPointerIds.map((id) => `#${id}`).join(' + ') : 'none observed'
      observations.push({ source: 'browser', text: `Maximum simultaneous pointers: ${maxConcurrentPointers}; maximum simultaneous touch pointers: ${maxConcurrentTouchPointers}. Two or more touch pointer IDs were observed together: ${multiComplete ? 'yes' : 'no'}.`, recordedAt })
      observations.push({ source: 'browser', text: `First concurrent pointer IDs: ${pointerPair}. First concurrent touch pointer IDs: ${touchPair}. Pointer IDs seen during this run: ${pointerIdsObserved.size ? [...pointerIdsObserved].map((id) => `#${id}`).join(', ') : 'none'}.`, recordedAt })
    }
    return observations
  }

  const saveObservation = async (choice: UserImpression, note: string) => {
    if (!validTestId || !test || !copy) return
    setSaving(true)
    setSaveError('')
    const status = touchResultStatus(choice, evidenceComplete)
    const userText = choice === 'clear'
      ? 'User impression: no issue noticed.'
      : choice === 'issue'
        ? `User impression: something felt off.${note.trim() ? ` Note: ${note.trim()}` : ''}`
        : 'User impression: not sure whether anything felt unusual.'
    const observations = [...buildBrowserObservations(), { source: 'user' as const, kind: 'impression' as const, text: userText, recordedAt: new Date().toISOString() }]
    const coverage = pointerCellsCoverage
    const result = createResult({
      testId: `touch.${validTestId}`,
      title: test.title,
      category: 'touch' as TestCategory,
      status,
      evidenceStatus: evidenceComplete ? 'complete' : 'incomplete',
      evidenceSummary,
      startedAt: sessionStart.current,
      observations,
      measurements: {
        pointerEvents: pointerEventCount,
        pointerDowns: pointerCounts.down,
        pointerMoves: pointerCounts.move,
        pointerUps: pointerCounts.up,
        pointerCancellations: pointerCounts.cancel,
        unexpectedLostCaptures: pointerCounts.lostCapture,
        pointerTypesObserved: [...pointerTypes].join(', ') || 'none',
        inputTypesIncludingKeyboard: [...inputTypes].join(', ') || 'none',
        captureRequestFailures: captureFailures,
        ...(validTestId === 'drawing' ? {
          strokesStarted: strokes.length,
          completedStrokes: completedStrokes.length,
          sampledPoints: totalSampledPoints,
          sampledDistanceCssPx: Math.round(totalStrokeDistance),
          movesWithoutActiveStroke,
        } : {}),
        ...(validTestId === 'grid' ? {
          pointerCellsTouched: coverage.touchedCount,
          pointerCellsUntouched: coverage.untouchedCells.map(formatCellNumber).join(', ') || 'none',
          rowsFullyCovered: coverage.rowCounts.filter((count) => count === GRID_COLUMNS).length,
          columnsFullyCovered: coverage.columnCounts.filter((count) => count === GRID_ROWS).length,
          keyboardCellsMarked: keyboardCells.size,
        } : {}),
        ...(validTestId === 'edges' ? {
          topEdgeObserved: pointerEdgeZones.has('top'),
          rightEdgeObserved: pointerEdgeZones.has('right'),
          bottomEdgeObserved: pointerEdgeZones.has('bottom'),
          leftEdgeObserved: pointerEdgeZones.has('left'),
          topLeftCornerObserved: pointerEdgeZones.has('top-left'),
          topRightCornerObserved: pointerEdgeZones.has('top-right'),
          bottomLeftCornerObserved: pointerEdgeZones.has('bottom-left'),
          bottomRightCornerObserved: pointerEdgeZones.has('bottom-right'),
          pointerZonesObserved: pointerEdgeZones.size,
          keyboardZonesMarked: keyboardEdgeZones.size,
        } : {}),
        ...(validTestId === 'multitouch' ? {
          maxSimultaneousPointers: maxConcurrentPointers,
          maxSimultaneousTouchPointers: maxConcurrentTouchPointers,
          simultaneousPointerIdsObserved: simultaneousPointerIds.length >= 2,
          simultaneousTouchPointerIdsObserved: simultaneousTouchPointerIds.length >= 2,
          firstConcurrentPointerIds: simultaneousPointerIds.map((id) => `#${id}`).join(' + ') || 'none',
          firstConcurrentTouchPointerIds: simultaneousTouchPointerIds.map((id) => `#${id}`).join(' + ') || 'none',
          pointerIdsObserved: [...pointerIdsObserved].map((id) => `#${id}`).join(', ') || 'none',
        } : {}),
      },
      limitations: [copy.limitation, 'This report stores browser observations and your impression separately. It is not a hardware certification or a diagnosis.'],
    })

    try {
      let report = fullCheckReportId ? await getReport(fullCheckReportId) : undefined
      if (fullCheckReportId && !report) throw new Error('The inspection report could not be found.')
      if (report) {
        report = { ...report, results: [...report.results, result] }
      } else {
        report = createReport([result], isFullCheck ? 'Smart device health check' : undefined)
      }
      if (isFullCheck && !report.sessionType) {
        report = { ...report, sessionType: 'full_check', sessionStatus: 'in_progress' }
      }
      await saveReport(report)
      await leaveExerciseFullscreen(false)
      if (isFullCheck) {
        const next = new URLSearchParams({ report: report.id, step: String(guidedStep + 1) })
        if (returnToPhone) next.set('return', 'phone')
        navigate(`/tests/full?${next.toString()}`)
        return
      }
      if (report.sessionType === 'inspection' || inspectionSessionId) {
        navigate(returnToPhone
          ? `/tests/inspection/phone?session=${encodeURIComponent(report.id)}`
          : `/tests?session=${encodeURIComponent(report.id)}`)
        return
      }
      navigate(`/reports/${report.id}`)
    } catch {
      setSaving(false)
      setSaveError('This browser could not save the report. Your evidence is still on screen; retry or continue the exercise.')
    }
  }

  const recordUnsupportedStep = async () => {
    if (!isFullCheck || !test || !validTestId || support?.level !== 'unsupported') return
    const recordedAt = new Date().toISOString()
    const message = support.reason ?? 'Pointer Events are unavailable in this browser.'
    const result = createResult({
      testId: `touch.${validTestId}`,
      title: test.title,
      category: 'touch',
      status: 'unsupported',
      evidenceStatus: 'not_applicable',
      evidenceSummary: message,
      startedAt: sessionStart.current,
      observations: [{ source: 'browser', text: message, recordedAt }],
      limitations: [copy?.limitation ?? 'This browser did not expose the Pointer Events needed for this exercise.'],
    })
    setSaving(true)
    setSaveError('')
    try {
      let report = fullCheckReportId ? await getReport(fullCheckReportId) : undefined
      if (fullCheckReportId && !report) throw new Error('The saved guided check could not be found.')
      if (report) report = { ...report, results: [...report.results, result] }
      else report = createReport([result], 'Smart device health check')
      if (!report.sessionType) report = { ...report, sessionType: 'full_check', sessionStatus: 'in_progress' }
      await saveReport(report)
      const next = new URLSearchParams({ report: report.id, step: String(guidedStep + 1) })
      if (returnToPhone) next.set('return', 'phone')
      navigate(`/tests/full?${next.toString()}`)
    } catch {
      setSaveError('The unsupported state could not be saved in this browser. Your guided check remains available; try again.')
    } finally {
      setSaving(false)
    }
  }

  const gridCells = useMemo(() => Array.from({ length: GRID_TOTAL }, (_, index) => index), [])
  const pointerPointView = [...activePointerPoints]
  const stageContent = validTestId === 'drawing' ? 'Draw with a finger'
    : validTestId === 'grid' ? 'Touch every square'
      : validTestId === 'edges' ? 'Trace the border'
        : 'Hold two fingers'
  const guidedBackUrl = isFullCheck && (fullCheckReportId || inspectionSessionId)
    ? `/tests/full?report=${encodeURIComponent(fullCheckReportId || inspectionSessionId!)}&step=${guidedStep}${returnToPhone ? '&return=phone' : ''}`
    : isFullCheck ? '/tests/full'
      : returnToPhone && (fullCheckReportId || inspectionSessionId)
        ? `/tests/inspection/phone?session=${encodeURIComponent(fullCheckReportId || inspectionSessionId!)}`
        : inspectionSessionId ? `/tests?session=${encodeURIComponent(inspectionSessionId)}`
          : '/tests/touch'
  const guidedBackLabel = isFullCheck ? 'Back to guided check' : returnToPhone ? 'Back to phone inspection' : inspectionSessionId ? 'Back to inspection' : 'Back to Touchscreen tests'

  if (!test || !copy || !validTestId) return null

  return (
    <div
      className={`page-stack touch-session-page ${started ? 'is-running' : ''}`}
      ref={sessionRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onLostPointerCapture={onLostPointerCapture}
    >
      <button className="back-link" type="button" onClick={() => { activePointers.current.clear(); setStarted(false); void leaveExerciseFullscreen(false).finally(() => navigate(guidedBackUrl)) }}><ArrowLeft size={15} /> {guidedBackLabel}</button>
      <div className="touch-session-header">
        <div><div className="eyebrow">{isFullCheck ? `SMART CHECK / STEP ${guidedStep + 1} OF 7` : `TOUCH CHECK / ${TOUCH_TESTS.findIndex((item) => item.id === validTestId) + 1} OF 4`}</div><h1>{test.title}</h1><p>{isFullCheck ? 'Touch every square with your finger. Only touch events received by the browser count.' : copy.intro}</p></div>
        <div className="session-time-chip"><Timer size={14} /> {test.duration}</div>
      </div>

      {!started && !showObservation ? (
        <section className="touch-preflight-card" aria-labelledby="touch-preflight-title">
          <div className="touch-preflight-heading"><span className="touch-preflight-index">{isFullCheck ? `SMART CHECK · STEP ${guidedStep + 1} OF 7` : `TEST ${String(TOUCH_TESTS.findIndex((item) => item.id === validTestId) + 1)} OF 4`}</span><h2 id="touch-preflight-title">{isFullCheck ? 'Touch screen' : 'Ready to start?'}</h2></div>
          <p>{copy.task}</p>
          {support?.level === 'unsupported' && isFullCheck
            ? <button className="button button-primary button-large touch-preflight-start" type="button" onClick={() => void recordUnsupportedStep()} disabled={saving}>Record unsupported result <ArrowRight size={18} /></button>
            : <button className="button button-primary button-large touch-preflight-start" type="button" onClick={start} disabled={support?.level === 'unsupported'}>{support?.level === 'unsupported' ? 'Unavailable in this browser' : isFullCheck ? 'Start touch step' : 'Start touch test'} {!support || support.level !== 'unsupported' ? <ArrowRight size={18} /> : null}</button>}
          <div className="touch-preflight-meta"><span><span className={`status-dot ${support?.level === 'supported' ? 'status-dot-live' : 'status-dot-neutral'}`} />{support?.level === 'supported' ? 'Use a finger on the screen' : support?.reason ?? 'Touch input is unavailable'}</span><span>Results stay on this device</span></div>
          <div className="touch-preflight-limit"><CircleHelp size={16} /><span>Only input delivered to the page is counted across the viewport, including over floating controls. OS gesture areas and browser overlays cannot be tested, and this cannot measure hardware latency or diagnose damage.</span></div>
        </section>
      ) : (
        <>
          <div className="touch-run-toolbar">
            <div className="touch-run-state"><span className={`status-dot ${started ? 'status-dot-live' : 'status-dot-neutral'}`} /><span>{started ? 'TOUCH CHECK / ACTIVE' : 'TOUCH CHECK / PAUSED'}</span></div>
            <div className="touch-run-metrics">
              {validTestId === 'drawing' && <span><b>{completedStrokes.length}</b> / {MIN_DRAWING_STROKES} TOUCH LINES</span>}
              {validTestId === 'grid' && <span><b>{pointerCellsCoverage.touchedCount}</b> / {GRID_TOTAL} SQUARES</span>}
              {validTestId === 'edges' && <span><b>{pointerEdgeZones.size}</b> / 8 AREAS</span>}
              {validTestId === 'multitouch' && <span><b>{maxConcurrentTouchPointers}</b> MAX TOUCH POINTS</span>}
            </div>
            <div className={`touch-run-actions ${started ? 'is-active' : 'is-finished'}`}>
              <button className="button button-outline touch-fullscreen-toggle" type="button" onClick={toggleExerciseFullscreen} aria-label={isFullscreen ? 'Leave fullscreen' : 'Enter fullscreen'}>{isFullscreen ? <Minimize size={16} /> : <Expand size={16} />}{isFullscreen ? 'Leave fullscreen' : 'Enter fullscreen'}</button>
              {started ? <button className="button button-dark" type="button" onClick={finish}>Finish <Check size={17} /></button> : <div className="touch-finished-actions"><button className="button button-outline" type="button" onClick={start}>Retry</button>{!showObservation && <button className="button button-dark" type="button" onClick={() => setShowObservation(true)}>Save result <ArrowRight size={17} /></button>}</div>}
            </div>
          </div>
          {fullscreenNotice && <div className="touch-fullscreen-notice" role="status"><Expand size={15} /><span>{fullscreenNotice}</span></div>}

          <div
            ref={stageRef}
            className={`touch-test-surface touch-surface-${validTestId} ${started ? 'is-capturing' : 'is-paused'}`}
            role="group"
            aria-label={`${test.title} touch input test surface`}
          >
            <div className="touch-surface-toplabel"><span>{started ? stageContent : 'Exercise paused'}</span><span>{inputTypeLabel}</span></div>
            {validTestId === 'grid' && <div ref={coverageGridRef} className="coverage-grid" role="group" aria-label="20-square touch coverage grid" style={{ gridTemplateColumns: `repeat(${GRID_COLUMNS}, 1fr)`, gridTemplateRows: `repeat(${GRID_ROWS}, 1fr)` }}>{gridCells.map((cell) => {
              const isPointer = pointerCells.has(cell)
              const isKeyboard = keyboardCells.has(cell)
              return <button key={cell} type="button" data-cell={cell} aria-label={`Square ${formatCellNumber(cell)}, ${isPointer ? 'touch input received' : isKeyboard ? 'keyboard activated; touch input not received' : 'untouched'}`} aria-pressed={isPointer || isKeyboard} disabled={!started} onClick={(event) => markGridFromKeyboard(event, cell)} className={`coverage-cell ${isPointer ? 'is-touched' : ''} ${!isPointer && isKeyboard ? 'is-keyboard' : ''}`}><span>{formatCellNumber(cell)}</span>{isPointer ? <Check size={13} /> : isKeyboard ? <span className="keyboard-cell-mark" aria-hidden="true">K</span> : null}</button>
            })}</div>}
            {validTestId === 'drawing' && <svg className="touch-drawing-svg" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">{strokes.map((stroke, index) => <StrokePath key={`${stroke.pointerId}-${index}`} stroke={stroke} />)}</svg>}
            {validTestId === 'edges' && <div className="edge-guide" aria-label="Edge and corner target markers">{EDGE_ZONE_IDS.map((zone) => <button key={zone} type="button" data-zone={zone} disabled={!started} aria-pressed={pointerEdgeZones.has(zone) || keyboardEdgeZones.has(zone)} aria-label={zoneButtonLabel(zone, pointerEdgeZones, keyboardEdgeZones)} onClick={(event) => markEdgeFromKeyboard(event, zone)} className={`edge-target edge-target-${zone} ${pointerEdgeZones.has(zone) ? 'is-hit' : ''} ${!pointerEdgeZones.has(zone) && keyboardEdgeZones.has(zone) ? 'is-keyboard' : ''}`}><span>{zone === 'top-left' ? '↖' : zone === 'top-right' ? '↗' : zone === 'bottom-left' ? '↙' : zone === 'bottom-right' ? '↘' : zone.toUpperCase()}</span></button>)}<div className="edge-guide-center"><span>TRACE / 08 ZONES</span><strong>{pointerEdgeZones.size} / 8</strong><small>Touch each side and corner</small></div></div>}
            {validTestId === 'multitouch' && <div className="multitouch-hint"><span className="multi-readout"><strong>{activePointerPoints.length}</strong><i>ACTIVE</i></span><span>Place two or more fingers at once.<br />Hold them down; move separately.</span><small>{simultaneousTouchPointerIds.length >= 2 ? 'Two touch points seen together' : 'Waiting for two touch points'}</small></div>}
            {pointerPointView.map((point) => <div key={point.pointerId} className="active-touch-point" style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%` }}><span>#{point.pointerId}</span></div>)}
            {!started && <div className="surface-paused-overlay"><span>Run paused · retry or save the evidence</span></div>}
          </div>

          {validTestId === 'grid' && <div className="grid-coverage-readout" aria-live="polite">
            <div className="coverage-axis"><span className="eyebrow">ROWS / 5</span>{pointerCellsCoverage.rowCounts.map((count, index) => <span key={`r${index}`}><b>{String(index + 1).padStart(2, '0')}</b>{count}/{GRID_COLUMNS}</span>)}</div>
            <div className="coverage-axis"><span className="eyebrow">COLUMNS / 4</span>{pointerCellsCoverage.columnCounts.map((count, index) => <span key={`c${index}`}><b>{String(index + 1).padStart(2, '0')}</b>{count}/{GRID_ROWS}</span>)}</div>
            <div className="coverage-unreached"><span className="eyebrow">SQUARES LEFT</span><strong>{pointerCellsCoverage.untouchedCells.length ? cellNumberList(pointerCellsCoverage.untouchedCells).join(' · ') : 'NONE'}</strong></div>
          </div>}
          {validTestId === 'edges' && <div className="edge-coverage-list" aria-label="Touch edge and corner outcomes">{EDGE_ZONE_IDS.map((zone) => <span key={zone} className={pointerEdgeZones.has(zone) ? 'is-hit' : keyboardEdgeZones.has(zone) ? 'is-keyboard' : ''}><i />{EDGE_ZONE_LABELS[zone]}<b>{pointerEdgeZones.has(zone) ? 'TOUCH' : keyboardEdgeZones.has(zone) ? 'KEYBOARD' : 'NOT SEEN'}</b></span>)}</div>}
          {validTestId === 'drawing' && <div className="drawing-evidence-readout" aria-live="polite">
            <div className="drawing-evidence-stats"><span><b>{completedStrokes.length}</b> OF {MIN_DRAWING_STROKES} TOUCH LINES</span><span><b>{touchSampledPoints}</b> TOUCH POINTS</span></div>
            <div className="stroke-log"><div className="eyebrow">YOUR LINES</div>{strokes.length ? strokes.slice(-6).map((stroke, index) => <div key={`${stroke.pointerId}-${index}`}><span>{stroke.pointerType === 'touch' ? 'Touch input' : `${stroke.pointerType} input`} · line {index + 1}</span><span>{stroke.points.length} points</span><b>{stroke.outcome === 'completed' ? 'Done' : stroke.outcome === 'active' ? 'In progress' : 'Stopped'}</b></div>) : <p>Draw three long lines with your finger.</p>}</div>
            <div className="drawing-event-notes">Mouse and pen input are shown, but do not count as touch input.</div>
          </div>}
          {validTestId === 'multitouch' && <div className="multi-evidence-readout" aria-live="polite">
            <span><b>{maxConcurrentTouchPointers}</b> touch points at once</span>
            <strong className={multiComplete ? 'is-complete' : ''}>{multiComplete ? 'Two touch points received together' : 'No two-touch input seen yet'}</strong>
          </div>}
          <div className="touch-evidence-footer"><span className={`evidence-state ${evidenceComplete ? 'is-complete' : ''}`}><i />{evidenceComplete ? 'Task criteria met' : 'Evidence incomplete'}</span><span>{copy.limitation}</span></div>
        </>
      )}

      {showObservation && <ObservationPrompt evidenceComplete={evidenceComplete} evidenceSummary={evidenceSummary} onSave={saveObservation} onCancel={() => { setShowObservation(false); setStarted(true) }} saving={saving} />}
      {saveError && <div className="inline-error" role="alert"><X size={15} />{saveError}</div>}
    </div>
  )
}
