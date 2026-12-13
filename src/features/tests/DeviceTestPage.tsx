import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Activity, ArrowLeft, ArrowRight, Camera, Check, Info, Mic, ShieldCheck, Smartphone, Volume2 } from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { appendResultToReport } from '../../core/inspectionSessions'
import { createReport, createResult } from '../../core/report'
import { getReport, saveReport } from '../../core/storage'
import type { EvidenceStatus, TestObservation, TestStatus } from '../../core/types'
import { SensorDashboardPanel } from '../pocket/SensorDashboardPanel'
import { SoundMeterPanel } from '../pocket/SoundMeterPanel'
import { DEVICE_CHECKS, type DeviceCheckId } from './deviceChecks'
import type { DeviceTestCapture, DeviceTestCaptureHandler } from './deviceTestTypes'

interface ImpressionOption {
  value: 'clear' | 'issue' | 'unsure'
  label: string
}

const IMPRESSION_OPTIONS: ImpressionOption[] = [
  { value: 'clear', label: 'Worked as expected' },
  { value: 'issue', label: 'Something seemed off' },
  { value: 'unsure', label: 'Not sure' },
]

const CHECK_ICONS: Record<DeviceCheckId, typeof Volume2> = {
  speaker: Volume2,
  microphone: Mic,
  vibration: Smartphone,
  camera: Camera,
  sensors: Activity,
}

function noApiCapture(testId: DeviceCheckId, startedAt: string, message: string): DeviceTestCapture {
  return {
    startedAt,
    evidenceStatus: 'not_applicable',
    evidenceSummary: message,
    browserObservations: [message],
    measurements: { [`${testId}ApiAvailable`]: false },
  }
}

function interruptedCapture(startedAt: string, message: string, evidenceStatus: 'incomplete' | 'permission_denied' | 'not_applicable' | 'failed' = 'failed'): DeviceTestCapture {
  return {
    startedAt,
    evidenceStatus,
    evidenceSummary: message,
    browserObservations: [message],
  }
}

function SpeakerOutputControl({ onCapture }: { onCapture: DeviceTestCaptureHandler }) {
  const [phase, setPhase] = useState<'ready' | 'starting' | 'playing' | 'complete' | 'unavailable' | 'error'>('ready')
  const [notice, setNotice] = useState('')
  const contextRef = useRef<AudioContext | null>(null)
  const timerRef = useRef<number | null>(null)
  const generationRef = useRef(0)
  const mountedRef = useRef(false)

  function closeContext(context: AudioContext | null) {
    if (context && context.state !== 'closed') void context.close().catch(() => undefined)
  }

  function stopAudio(updateUi = false) {
    generationRef.current += 1
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    timerRef.current = null
    const context = contextRef.current
    contextRef.current = null
    closeContext(context)
    if (updateUi && mountedRef.current) {
      setPhase('ready')
      setNotice('Tone playback stopped before the sequence finished.')
      onCapture(null)
    }
  }

  useEffect(() => {
    mountedRef.current = true
    const stopWhenHidden = () => { if (document.hidden && contextRef.current) stopAudio(true) }
    document.addEventListener('visibilitychange', stopWhenHidden)
    window.addEventListener('pagehide', stopWhenHidden)
    return () => {
      mountedRef.current = false
      document.removeEventListener('visibilitychange', stopWhenHidden)
      window.removeEventListener('pagehide', stopWhenHidden)
      stopAudio(false)
    }
  }, [])

  async function playToneSequence() {
    const startedAt = new Date().toISOString()
    onCapture(null)
    setNotice('')
    setPhase('starting')
    if (!window.AudioContext) {
      const message = 'Web Audio output is not available in this browser; no speaker test tone was generated.'
      setPhase('unavailable')
      setNotice(message)
      onCapture(noApiCapture('speaker', startedAt, message))
      return
    }

    const attempt = ++generationRef.current
    let context: AudioContext | null = null
    try {
      context = new window.AudioContext()
      contextRef.current = context
      await context.resume()
      if (!mountedRef.current || generationRef.current !== attempt || document.hidden) {
        closeContext(context)
        if (contextRef.current === context) contextRef.current = null
        return
      }

      const frequencies = [220, 440, 880]
      frequencies.forEach((frequency, index) => {
        const startAt = context!.currentTime + 0.04 + index * 0.43
        const endAt = startAt + 0.29
        const oscillator = context!.createOscillator()
        const gain = context!.createGain()
        oscillator.type = 'sine'
        oscillator.frequency.setValueAtTime(frequency, startAt)
        gain.gain.setValueAtTime(0.0001, startAt)
        gain.gain.linearRampToValueAtTime(0.075, startAt + 0.025)
        gain.gain.exponentialRampToValueAtTime(0.0001, endAt)
        oscillator.connect(gain)
        gain.connect(context!.destination)
        oscillator.start(startAt)
        oscillator.stop(endAt + 0.02)
      })

      setPhase('playing')
      setNotice('Playing three brief tones. Keep the volume comfortable.')
      const capture: DeviceTestCapture = {
        startedAt,
        evidenceStatus: 'complete',
        evidenceSummary: 'The browser generated three brief sine-wave tones. This confirms software tone generation only; it does not confirm which physical output played them.',
        browserObservations: [
          'The Web Audio API scheduled short sine-wave tones at 220 Hz, 440 Hz, and 880 Hz.',
          'No microphone input was requested and no audio was recorded.',
        ],
        measurements: { toneFrequenciesHz: '220, 440, 880', toneCount: 3, toneDurationMs: 290 },
      }
      timerRef.current = window.setTimeout(() => {
        if (generationRef.current !== attempt) return
        timerRef.current = null
        contextRef.current = null
        closeContext(context)
        setPhase('complete')
        setNotice('Tone sequence generated. Record what you heard below.')
        onCapture(capture)
      }, 1650)
    } catch (error) {
      if (contextRef.current === context) contextRef.current = null
      closeContext(context)
      if (!mountedRef.current || generationRef.current !== attempt) return
      const message = error instanceof Error && error.message
        ? `The browser could not play the test tones: ${error.message}`
        : 'The browser could not play the test tones.'
      setPhase('error')
      setNotice(message)
      onCapture(interruptedCapture(startedAt, message))
    }
  }

  const isBusy = phase === 'starting' || phase === 'playing'
  return (
    <section className="device-control-panel" aria-labelledby="speaker-control-title">
      <div className="device-control-heading"><span className="device-control-icon"><Volume2 size={20} /></span><div><h2 id="speaker-control-title">Play a short tone sequence</h2><p>Three gentle tones, from lower to higher pitch. Nothing plays until you press the button.</p></div></div>
      <div className="device-control-actions">
        <button className="button button-primary" type="button" onClick={() => void playToneSequence()} disabled={isBusy}><Volume2 size={17} />{isBusy ? 'Playing tones…' : 'Play speaker test'}</button>
        {isBusy && <button className="button button-outline" type="button" onClick={() => stopAudio(true)}>Stop tones</button>}
      </div>
      {notice && <p className={`device-control-status ${phase === 'error' || phase === 'unavailable' ? 'is-error' : ''}`} role="status">{notice}</p>}
      <p className="device-control-caveat">Before playing, set volume to a comfortable level. To check the built-in speaker, disconnect headphones or Bluetooth if appropriate. The browser cannot confirm the active output route.</p>
    </section>
  )
}

function VibrationControl({ onCapture }: { onCapture: DeviceTestCaptureHandler }) {
  const [phase, setPhase] = useState<'ready' | 'sent' | 'unsupported' | 'blocked' | 'error'>('ready')
  const [notice, setNotice] = useState('')
  const timerRef = useRef<number | null>(null)
  const startedAtRef = useRef('')
  const mountedRef = useRef(false)

  function stopVibration(updateUi = false) {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    timerRef.current = null
    try { if (typeof navigator.vibrate === 'function') navigator.vibrate(0) } catch { /* The request may already have stopped. */ }
    if (updateUi && mountedRef.current) {
      setPhase('ready')
      setNotice('The vibration request was stopped.')
    }
  }

  useEffect(() => {
    mountedRef.current = true
    const stopWhenHidden = () => { if (document.hidden) stopVibration(true) }
    document.addEventListener('visibilitychange', stopWhenHidden)
    window.addEventListener('pagehide', stopWhenHidden)
    return () => {
      mountedRef.current = false
      document.removeEventListener('visibilitychange', stopWhenHidden)
      window.removeEventListener('pagehide', stopWhenHidden)
      stopVibration(false)
    }
  }, [])

  function requestPattern(label: string, pattern: number[]) {
    const startedAt = new Date().toISOString()
    startedAtRef.current = startedAt
    onCapture(null)
    setNotice('')
    if (typeof navigator.vibrate !== 'function') {
      const message = 'The Vibration API is not available in this browser; no vibration was requested.'
      setPhase('unsupported')
      setNotice(message)
      onCapture(noApiCapture('vibration', startedAt, message))
      return
    }

    try {
      const accepted = navigator.vibrate(pattern)
      if (!accepted) {
        const message = 'The browser did not accept the vibration request. This may be due to browser or operating-system policy.'
        setPhase('blocked')
        setNotice(message)
        onCapture(interruptedCapture(startedAt, message, 'incomplete'))
        return
      }
      const patternText = pattern.join(', ')
      const capture: DeviceTestCapture = {
        startedAt,
        evidenceStatus: 'complete',
        evidenceSummary: `The browser accepted a ${label.toLowerCase()} vibration pattern request (${patternText} ms timing values). It cannot confirm that the device physically vibrated.`,
        browserObservations: [
          `navigator.vibrate accepted the ${label.toLowerCase()} pattern: ${patternText} ms timing values.`,
          'The browser did not measure physical movement or vibration strength.',
        ],
        measurements: { vibrationApiAvailable: true, patternAccepted: true, patternMs: patternText },
      }
      setPhase('sent')
      setNotice('Pattern requested. Did you feel it?')
      onCapture(capture, () => stopVibration(false))
      timerRef.current = window.setTimeout(() => { if (mountedRef.current) setPhase('ready') }, pattern.reduce((sum, value) => sum + value, 0) + 40)
    } catch {
      const message = 'The browser could not start this vibration request.'
      setPhase('error')
      setNotice(message)
      onCapture(interruptedCapture(startedAt, message))
    }
  }

  return (
    <section className="device-control-panel" aria-labelledby="vibration-control-title">
      <div className="device-control-heading"><span className="device-control-icon"><Smartphone size={20} /></span><div><h2 id="vibration-control-title">Request a brief haptic pattern</h2><p>Hold the phone or place it on a firm surface, then try either pattern.</p></div></div>
      <div className="device-control-actions">
        <button className="button button-primary" type="button" onClick={() => requestPattern('Single pulse', [90])}><Smartphone size={17} />Single pulse</button>
        <button className="button button-outline" type="button" onClick={() => requestPattern('Three pulses', [70, 120, 70, 120, 70])}>Three pulses</button>
      </div>
      {notice && <p className={`device-control-status ${phase === 'error' || phase === 'unsupported' || phase === 'blocked' ? 'is-error' : ''}`} role="status">{notice}</p>}
      <p className="device-control-caveat">The app only sends a brief request after your tap. Browser acceptance is not proof that a vibration motor is present or working.</p>
    </section>
  )
}

function cameraErrorMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'Camera permission was denied or blocked. Check this site’s browser permission and try again.'
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') return 'No camera is available to this browser.'
  if (name === 'NotReadableError' || name === 'TrackStartError') return 'The camera is busy or could not be opened.'
  if (error instanceof Error && error.message) return error.message
  return 'The camera preview could not be started.'
}

function cameraCaptureStatus(error: unknown): 'incomplete' | 'permission_denied' | 'not_applicable' | 'failed' {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'permission_denied'
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') return 'not_applicable'
  if (name === 'AbortError') return 'incomplete'
  return 'failed'
}

function CameraPreviewControl({ onCapture }: { onCapture: DeviceTestCaptureHandler }) {
  const [facing, setFacing] = useState<'environment' | 'user'>('environment')
  const [phase, setPhase] = useState<'ready' | 'starting' | 'running' | 'unsupported' | 'error'>('ready')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const pendingStreamRef = useRef<MediaStream | null>(null)
  const generationRef = useRef(0)
  const mountedRef = useRef(false)

  function stopCamera(updateUi = false) {
    generationRef.current += 1
    const pending = pendingStreamRef.current
    pendingStreamRef.current = null
    pending?.getTracks().forEach((track) => track.stop())
    const stream = streamRef.current
    streamRef.current = null
    stream?.getTracks().forEach((track) => track.stop())
    if (videoRef.current) {
      videoRef.current.pause()
      videoRef.current.srcObject = null
    }
    if (updateUi && mountedRef.current) {
      setPhase('ready')
      setNotice('Camera preview stopped. No image or video was saved.')
    }
  }

  useEffect(() => {
    mountedRef.current = true
    const stopWhenHidden = () => { if (document.hidden) stopCamera(true) }
    document.addEventListener('visibilitychange', stopWhenHidden)
    window.addEventListener('pagehide', stopWhenHidden)
    return () => {
      mountedRef.current = false
      document.removeEventListener('visibilitychange', stopWhenHidden)
      window.removeEventListener('pagehide', stopWhenHidden)
      stopCamera(false)
    }
  }, [])

  async function startCamera() {
    const startedAt = new Date().toISOString()
    onCapture(null)
    stopCamera(false)
    setError('')
    setNotice('')
    setPhase('starting')
    if (!window.isSecureContext) {
      const message = 'Camera access requires a secure page (HTTPS or localhost).'
      setPhase('error')
      setError(message)
      onCapture(interruptedCapture(startedAt, message))
      return
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      const message = 'Camera preview is not available in this browser.'
      setPhase('unsupported')
      setError(message)
      onCapture(noApiCapture('camera', startedAt, message))
      return
    }

    const attempt = ++generationRef.current
    let stream: MediaStream | null = null
    const isCurrent = () => mountedRef.current && generationRef.current === attempt && !document.hidden
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: facing } } })
      pendingStreamRef.current = stream
      if (!isCurrent()) {
        stream.getTracks().forEach((track) => track.stop())
        if (pendingStreamRef.current === stream) pendingStreamRef.current = null
        return
      }

      const track = stream.getVideoTracks()[0]
      if (!track) throw new Error('The browser returned no video track.')
      streamRef.current = stream
      pendingStreamRef.current = null
      const video = videoRef.current
      if (!video) throw new Error('The camera preview surface is not available.')
      video.srcObject = stream
      await video.play()
      if (!isCurrent()) {
        stopCamera(false)
        return
      }

      const settings = track.getSettings()
      const reportedFacing = settings.facingMode || 'not reported'
      const dimensions = settings.width && settings.height ? `${settings.width} × ${settings.height}` : 'not reported'
      const measurements: Record<string, number | string | boolean> = {
        requestedFacingMode: facing,
        reportedFacingMode: reportedFacing,
        videoTrackState: track.readyState,
      }
      if (typeof settings.width === 'number') measurements.videoWidth = settings.width
      if (typeof settings.height === 'number') measurements.videoHeight = settings.height
      if (typeof settings.frameRate === 'number') measurements.reportedFrameRate = Math.round(settings.frameRate * 10) / 10
      setPhase('running')
      setNotice('Live preview started. Inspect it, then record your impression below.')
      onCapture({
        startedAt,
        evidenceStatus: 'complete',
        evidenceSummary: `The browser opened a video-only stream with a live preview (${dimensions} reported). The requested camera direction was ${facing}; reported facing mode: ${reportedFacing}. No image or video was saved.`,
        browserObservations: [
          `Browser returned an active video track; reported dimensions: ${dimensions}; reported facing mode: ${reportedFacing}.`,
          'Preview was rendered locally in this tab. No image or video was recorded or saved.',
        ],
        measurements,
      }, () => stopCamera(false))
    } catch (caught) {
      stream?.getTracks().forEach((track) => track.stop())
      if (pendingStreamRef.current === stream) pendingStreamRef.current = null
      if (streamRef.current === stream) streamRef.current = null
      if (!mountedRef.current || generationRef.current !== attempt) return
      const message = cameraErrorMessage(caught)
      setPhase('error')
      setError(message)
      onCapture(interruptedCapture(startedAt, message, cameraCaptureStatus(caught)))
    }
  }

  return (
    <section className="device-control-panel camera-control-panel" aria-labelledby="camera-control-title">
      <div className="device-control-heading"><span className="device-control-icon"><Camera size={20} /></span><div><h2 id="camera-control-title">Open a local camera preview</h2><p>Choose a preferred direction. The browser may use another available camera if needed.</p></div></div>
      <div className="camera-facing-options" role="group" aria-label="Preferred camera direction">
        <button className="button button-outline" type="button" aria-pressed={facing === 'environment'} disabled={phase === 'starting' || phase === 'running'} onClick={() => setFacing('environment')}>Rear-facing</button>
        <button className="button button-outline" type="button" aria-pressed={facing === 'user'} disabled={phase === 'starting' || phase === 'running'} onClick={() => setFacing('user')}>Front-facing</button>
      </div>
      <div className="device-control-actions">
        {phase === 'running'
          ? <button className="button button-outline" type="button" onClick={() => stopCamera(true)}>Stop preview</button>
          : <button className="button button-primary" type="button" disabled={phase === 'starting'} onClick={() => void startCamera()}><Camera size={17} />{phase === 'starting' ? 'Opening camera…' : 'Start camera preview'}</button>}
      </div>
      {(phase === 'starting' || phase === 'running') && <video ref={videoRef} className={`device-camera-preview ${phase === 'starting' ? 'is-opening' : ''}`} autoPlay muted playsInline aria-label="Live camera preview" />}
      {error && <p className="device-control-status is-error" role="alert">{error}</p>}
      {notice && <p className="device-control-status" role="status">{notice}</p>}
      <p className="device-control-caveat">Camera access is requested only after you press Start. The video stream stays in this page and stops when you leave or hide it; no photo or video is saved.</p>
    </section>
  )
}

function testControl(testId: DeviceCheckId, onCapture: DeviceTestCaptureHandler) {
  if (testId === 'speaker') return <SpeakerOutputControl onCapture={onCapture} />
  if (testId === 'microphone') return <SoundMeterPanel checkMode onCaptureStart={() => onCapture(null)} onCaptureComplete={onCapture} onCaptureUnavailable={onCapture} />
  if (testId === 'vibration') return <VibrationControl onCapture={onCapture} />
  if (testId === 'camera') return <CameraPreviewControl onCapture={onCapture} />
  return <SensorDashboardPanel reportMode onCaptureStart={() => onCapture(null)} onCaptureComplete={onCapture} onCaptureUnavailable={onCapture} />
}

function userObservation(choice: ImpressionOption['value'] | null, note: string, evidenceStatus: EvidenceStatus, recordedAt: string): TestObservation | null {
  if (evidenceStatus === 'complete' && choice) {
    const label = IMPRESSION_OPTIONS.find((option) => option.value === choice)?.label ?? 'Not sure'
    return { source: 'user', kind: 'impression', text: `User impression: ${label.toLowerCase()}.${note.trim() ? ` Note: ${note.trim()}` : ''}`, recordedAt }
  }
  return note.trim()
    ? { source: 'user', kind: 'note', text: `User note: ${note.trim()}`, recordedAt }
    : null
}

export function DeviceTestPage() {
  const { deviceTestId = '' } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const sessionId = searchParams.get('session') || searchParams.get('report')
  const guidedFlow = searchParams.get('flow') === 'full'
  const returnToPhone = searchParams.get('return') === 'phone'
  const stepParam = Number(searchParams.get('step'))
  const guidedStep = Number.isInteger(stepParam) && stepParam >= 0 ? stepParam : 0
  const test = DEVICE_CHECKS.find((item) => item.id === deviceTestId)
  const [capture, setCapture] = useState<DeviceTestCapture | null>(null)
  const [choice, setChoice] = useState<ImpressionOption['value'] | null>(null)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const cleanupCaptureRef = useRef<(() => void) | null>(null)

  const handleCapture = useCallback((nextCapture: DeviceTestCapture | null, stopCapture?: () => void) => {
    if (!nextCapture) {
      cleanupCaptureRef.current?.()
      cleanupCaptureRef.current = null
    } else {
      cleanupCaptureRef.current = stopCapture ?? null
    }
    setCapture(nextCapture)
    setChoice(null)
    setNote('')
    setSaveError('')
  }, [])

  useEffect(() => {
    if (!test) navigate('/tests', { replace: true })
  }, [navigate, test])

  useEffect(() => () => { cleanupCaptureRef.current?.() }, [])

  const previousDeviceTestIdRef = useRef(deviceTestId)
  useLayoutEffect(() => {
    if (previousDeviceTestIdRef.current === deviceTestId) return
    previousDeviceTestIdRef.current = deviceTestId
    handleCapture(null)
  }, [deviceTestId, handleCapture])

  if (!test) return null
  const selectedTest = test
  const testId = selectedTest.id
  const backUrl = guidedFlow && sessionId
    ? `/tests/full?report=${encodeURIComponent(sessionId)}&step=${guidedStep}${returnToPhone ? '&return=phone' : ''}`
    : returnToPhone && sessionId
      ? `/tests/inspection/phone?session=${encodeURIComponent(sessionId)}`
      : sessionId
        ? `/tests?session=${encodeURIComponent(sessionId)}#device-tests`
        : '/tests#device-tests'
  const resultStatus: TestStatus = !capture
    ? 'inconclusive'
    : capture.evidenceStatus === 'not_applicable'
      ? 'unsupported'
      : capture.evidenceStatus === 'permission_denied'
        ? 'permission_denied'
        : capture.evidenceStatus === 'skipped'
          ? 'skipped'
          : capture.evidenceStatus === 'failed'
            ? 'failed'
            : capture.evidenceStatus === 'incomplete'
              ? 'inconclusive'
              : choice === 'clear'
                ? 'passed'
                : choice === 'issue'
                  ? 'attention'
                  : 'inconclusive'

  async function saveResult() {
    if (!capture || saving || (capture.evidenceStatus === 'complete' && !choice)) return
    const recordedAt = new Date().toISOString()
    const impression = userObservation(choice, note, capture.evidenceStatus, recordedAt)
    const observations: TestObservation[] = [
      ...capture.browserObservations.map((text) => ({ source: 'browser' as const, text, recordedAt })),
      ...(impression ? [impression] : []),
    ]
    const result = createResult({
      testId: selectedTest.resultId,
      title: selectedTest.title,
      category: 'device',
      status: resultStatus,
      evidenceStatus: capture.evidenceStatus,
      evidenceSummary: capture.evidenceSummary,
      startedAt: capture.startedAt,
      observations,
      measurements: capture.measurements,
      limitations: [...selectedTest.limitations, 'This report records browser observations and your impression; it is not a hardware certification or diagnosis.'],
    })

    setSaving(true)
    setSaveError('')
    try {
      if (sessionId) {
        const session = await getReport(sessionId)
        if (!session || (session.sessionType !== 'inspection' && session.sessionType !== 'full_check') || session.sessionStatus === 'complete') {
          throw new Error('This in-progress local report is not available in this browser.')
        }
        await appendResultToReport(sessionId, result)
        cleanupCaptureRef.current?.()
        if (guidedFlow) {
          const next = new URLSearchParams({ report: sessionId, step: String(guidedStep + 1) })
          if (returnToPhone) next.set('return', 'phone')
          navigate(`/tests/full?${next.toString()}`)
        } else if (returnToPhone) {
          navigate(`/tests/inspection/phone?session=${encodeURIComponent(sessionId)}`)
        } else {
          navigate(`/tests?session=${encodeURIComponent(sessionId)}`)
        }
      } else {
        const report = createReport([result])
        await saveReport(report)
        cleanupCaptureRef.current?.()
        navigate(`/reports/${report.id}`)
      }
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'The result could not be saved in this browser. Try again.')
    } finally {
      setSaving(false)
    }
  }

  const supportsEvidence = capture?.evidenceStatus === 'complete'
  const unavailableLabel = capture?.evidenceStatus === 'not_applicable' ? 'UNSUPPORTED'
    : capture?.evidenceStatus === 'permission_denied' ? 'PERMISSION DENIED'
      : capture?.evidenceStatus === 'failed' ? 'FAILED TO RUN'
        : capture?.evidenceStatus === 'skipped' ? 'SKIPPED'
          : 'NOT COMPLETED'
  const saveResultLabel = capture?.evidenceStatus === 'not_applicable' ? 'Save unsupported result'
    : capture?.evidenceStatus === 'permission_denied' ? 'Save permission-denied result'
      : capture?.evidenceStatus === 'failed' ? 'Save failed-to-run result'
        : capture?.evidenceStatus === 'skipped' ? 'Save skipped result'
          : 'Save incomplete result'

  return (
    <div className="page-stack device-test-page">
      <Link className="back-link" to={backUrl}><ArrowLeft size={15} />{guidedFlow ? 'Back to guided check' : sessionId ? 'Back to inspection' : 'All tests'}</Link>
      <header className="device-test-header">
        <span className="home-kicker">{guidedFlow ? `SMART CHECK / STEP ${guidedStep + 1} OF 7` : `DEVICE CHECK / ${selectedTest.title.toUpperCase()}`}</span>
        <h1>{selectedTest.title}</h1>
        <p>{selectedTest.description}</p>
      </header>
      <div className="device-test-instructions">
        <span className="device-test-instructions-icon"><ShieldCheck size={18} /></span>
        <p>{testId === 'speaker'
          ? 'Set volume to a comfortable level. Disconnect headphones or Bluetooth only if you intend to check the built-in speaker; the browser cannot confirm the active output route.'
          : testId === 'microphone'
            ? 'The browser will ask for microphone access only after Start. Speak normally and watch the live level; audio is analyzed locally and never recorded.'
            : testId === 'vibration'
              ? 'Vibration works only on some browser/device combinations. Use a brief pattern and note what you physically feel; the browser cannot verify movement.'
              : testId === 'camera'
                ? 'Camera permission is requested only after Start. The preview stays in this page; no images or video are captured or saved.'
                : 'Start sensors only when ready. Gently move or tilt the device; sensor access and calibration vary by browser and model.'}</p>
      </div>

      {testControl(testId, handleCapture)}

      {capture && (
        <section className="device-result-form" aria-labelledby="device-result-heading">
          <div className="device-result-form-heading"><span className="eyebrow">RECORD THIS CHECK</span><h2 id="device-result-heading">{supportsEvidence ? 'What did you notice?' : 'This check did not complete'}</h2></div>
          <div className={`device-capture-evidence ${supportsEvidence ? '' : 'is-limited'}`}>
            {supportsEvidence ? <Check size={17} /> : <Info size={17} />}
            <div><span className="eyebrow">BROWSER OBSERVATION · {supportsEvidence ? 'ACTION COMPLETED' : unavailableLabel}</span><p>{capture.evidenceSummary}</p></div>
          </div>
          {supportsEvidence ? (
            <div className="device-impression-options" role="group" aria-label="Your impression of the test">
              {IMPRESSION_OPTIONS.map((option) => <button key={option.value} className={`button ${choice === option.value ? 'button-primary' : 'button-outline'}`} type="button" aria-pressed={choice === option.value} onClick={() => setChoice(option.value)}>{option.label}</button>)}
            </div>
          ) : <p className="device-not-tested-note">No hardware condition was established. You can save this access or support limitation as an inconclusive/unsupported result.</p>}
          <label className="field-label device-test-note">Optional note<textarea rows={2} maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} placeholder="For example, only the left side sounded clear" /></label>
          {saveError && <div className="inline-error" role="alert"><Info size={15} />{saveError}</div>}
          <div className="device-result-actions">
            <button className="button button-primary" type="button" onClick={() => void saveResult()} disabled={saving || (capture.evidenceStatus === 'complete' && !choice)}>{saving ? 'Saving result…' : capture.evidenceStatus === 'complete' ? 'Save result' : saveResultLabel} <ArrowRight size={16} /></button>
            <span className="device-result-status">{capture.evidenceStatus === 'complete' ? 'Your impression stays separate from browser evidence.' : `Result status: ${resultStatus.replaceAll('_', ' ')}. No hardware verdict is implied.`}</span>
          </div>
        </section>
      )}

      <section className="device-test-switcher" aria-label="Other device checks">
        <div><span className="eyebrow">MORE TESTS</span><strong>Choose another check</strong></div>
        <div className="device-test-switcher-links">{DEVICE_CHECKS.filter((item) => item.id !== testId).map((item) => {
          const OtherIcon = CHECK_ICONS[item.id]
          const query = new URLSearchParams()
          if (sessionId) query.set('session', sessionId)
          if (returnToPhone) query.set('return', 'phone')
          const suffix = query.toString() ? `?${query.toString()}` : ''
          return <Link key={item.id} to={`/tests/device/${item.id}${suffix}`}><OtherIcon size={15} />{item.title}<ArrowRight size={14} /></Link>
        })}</div>
      </section>

      <p className="device-test-disclaimer">These checks can request browser APIs or record your impressions; they do not certify hardware condition. See <Link to="/support">Help & support</Link> for troubleshooting and report-sharing guidance.</p>
    </div>
  )
}
