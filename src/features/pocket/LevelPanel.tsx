import { useEffect, useRef, useState } from 'react'
import { Compass, Info, Magnet, RotateCcw } from 'lucide-react'
import { clamp, sparklinePoints, wrappedAngleDifference } from './measurements'
import { compassHeadingFromEvent, getNativeSensorConstructor, hasMotionEvent, requestEventPermission, sensorErrorMessage, type NativeSensor } from './sensorApi'

type Vector3 = { x: number; y: number; z: number }
type TiltReading = { beta: number; gamma: number }

interface SensorLease {
  sensor: NativeSensor
  onReading: EventListener
  onError: EventListener
}

function fieldValue(sensor: NativeSensor, axis: 'x' | 'y' | 'z'): number | null {
  const value = sensor[axis]
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function sensorErrorState(message: string): 'BLOCKED' | 'NO DATA' | 'ERROR' {
  if (/permission|policy|denied|blocked|secure|https/i.test(message)) return 'BLOCKED'
  if (/no (?:tilt|orientation|magnetic[- ]field|compass) reading|no data/i.test(message)) return 'NO DATA'
  return 'ERROR'
}

export function LevelPanel() {
  const orientationSupported = hasMotionEvent('DeviceOrientationEvent')
  const magnetometerSupported = Boolean(getNativeSensorConstructor('Magnetometer'))
  const anySupported = orientationSupported || magnetometerSupported
  const [running, setRunning] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const [tilt, setTilt] = useState<TiltReading | null>(null)
  const [reference, setReference] = useState<TiltReading | null>(null)
  const [field, setField] = useState<Vector3 | null>(null)
  const [fieldBaseline, setFieldBaseline] = useState<Vector3 | null>(null)
  const [fieldHistory, setFieldHistory] = useState<number[]>([])
  const [compassHeading, setCompassHeading] = useState<number | null>(null)
  const [compassBaseline, setCompassBaseline] = useState<number | null>(null)
  const [compassHistory, setCompassHistory] = useState<number[]>([])
  const [orientationError, setOrientationError] = useState('')
  const [magneticError, setMagneticError] = useState('')
  const [notice, setNotice] = useState('')
  const sensorLeasesRef = useRef<SensorLease[]>([])
  const orientationListenerRef = useRef<((event: DeviceOrientationEvent) => void) | null>(null)
  const startupTimeoutRef = useRef<number | null>(null)
  const readingsRef = useRef({ tilt: false, field: false, compass: false })
  const orientationErrorRef = useRef('')
  const magneticErrorRef = useRef('')
  const mountedRef = useRef(false)
  const runningRef = useRef(false)

  function updateOrientationError(message: string) {
    orientationErrorRef.current = message
    if (mountedRef.current) setOrientationError(message)
  }

  function updateMagneticError(message: string) {
    magneticErrorRef.current = message
    if (mountedRef.current) setMagneticError(message)
  }

  function releaseSensors() {
    runningRef.current = false
    for (const lease of sensorLeasesRef.current) {
      lease.sensor.removeEventListener('reading', lease.onReading)
      lease.sensor.removeEventListener('error', lease.onError)
      try { lease.sensor.stop() } catch { /* Continue releasing the other sensors. */ }
    }
    sensorLeasesRef.current = []
    if (startupTimeoutRef.current !== null) window.clearTimeout(startupTimeoutRef.current)
    startupTimeoutRef.current = null
    if (orientationListenerRef.current) {
      window.removeEventListener('deviceorientation', orientationListenerRef.current)
      window.removeEventListener('deviceorientationabsolute', orientationListenerRef.current)
    }
    orientationListenerRef.current = null
  }

  function stopTools(hidden = false) {
    releaseSensors()
    setRunning(false)
    setNotice(hidden ? 'Sensors stopped when the page was hidden.' : 'Sensors stopped.')
  }

  useEffect(() => {
    mountedRef.current = true
    const stopWhenHidden = () => {
      if (!document.hidden || !runningRef.current) return
      releaseSensors()
      setRunning(false)
      setNotice('Sensors stopped when the page was hidden.')
    }
    const stopOnPageHide = () => {
      if (!runningRef.current) return
      releaseSensors()
      setRunning(false)
      setNotice('Sensors stopped when you left the page.')
    }
    document.addEventListener('visibilitychange', stopWhenHidden)
    window.addEventListener('pagehide', stopOnPageHide)
    return () => {
      mountedRef.current = false
      document.removeEventListener('visibilitychange', stopWhenHidden)
      window.removeEventListener('pagehide', stopOnPageHide)
      releaseSensors()
    }
  }, [])

  function startMagnetometer() {
    const MagnetometerConstructor = getNativeSensorConstructor('Magnetometer')
    if (!MagnetometerConstructor) return
    try {
      const sensor = new MagnetometerConstructor({ frequency: 10 })
      const readingListener: EventListener = () => {
        const x = fieldValue(sensor, 'x')
        const y = fieldValue(sensor, 'y')
        const z = fieldValue(sensor, 'z')
        if (x === null || y === null || z === null) return
        const next = { x, y, z }
        readingsRef.current.field = true
        updateMagneticError('')
        setField(next)
        setFieldHistory((history) => [...history.slice(-47), Math.hypot(x, y, z)])
        setFieldBaseline((baseline) => baseline ?? next)
      }
      const errorListener: EventListener = (event) => {
        const message = sensorErrorMessage(event)
        updateMagneticError(message)
        try { sensor.stop() } catch { /* The sensor may already be stopped. */ }
      }
      sensor.addEventListener('reading', readingListener)
      sensor.addEventListener('error', errorListener)
      sensor.start()
      sensorLeasesRef.current.push({ sensor, onReading: readingListener, onError: errorListener })
    } catch (error) {
      const message = error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'SecurityError')
        ? 'Permission or browser policy blocked the magnetometer.'
        : error instanceof Error && error.message
          ? error.message
          : 'The magnetometer could not be started.'
      updateMagneticError(message)
    }
  }

  function startTools() {
    if (runningRef.current) {
      stopTools()
      return
    }
    if (!window.isSecureContext) {
      const message = 'Tilt and sensor access generally require HTTPS or localhost.'
      updateOrientationError(message)
      updateMagneticError(message)
      return
    }

    orientationErrorRef.current = ''
    magneticErrorRef.current = ''
    setOrientationError('')
    setMagneticError('')
    setNotice('')
    setTilt(null)
    setReference(null)
    setField(null)
    setFieldBaseline(null)
    setFieldHistory([])
    setCompassHeading(null)
    setCompassBaseline(null)
    setCompassHistory([])
    readingsRef.current = { tilt: false, field: false, compass: false }
    setAttempted(true)
    runningRef.current = true
    setRunning(true)

    const orientationPermission = orientationSupported
      ? requestEventPermission('DeviceOrientationEvent', true)
      : Promise.resolve(false)
    startMagnetometer()

    void orientationPermission.then((granted) => {
      if (!orientationSupported || !mountedRef.current || !runningRef.current) return
      if (!granted) {
        updateOrientationError('Tilt permission was denied or is unavailable. Check browser settings and try again.')
        if (!magnetometerSupported) updateMagneticError('Compass permission was denied or is unavailable. Check browser settings and try again.')
        return
      }
      const listener = (event: DeviceOrientationEvent) => {
        if (event.beta !== null && event.gamma !== null) {
          readingsRef.current.tilt = true
          updateOrientationError('')
          setTilt({ beta: event.beta, gamma: event.gamma })
        }
        if (!magnetometerSupported) {
          const heading = compassHeadingFromEvent(event)
          if (heading !== null) {
            readingsRef.current.compass = true
            updateMagneticError('')
            setCompassHeading(heading)
            setCompassHistory((history) => [...history.slice(-47), heading])
            setCompassBaseline((baseline) => baseline ?? heading)
          }
        }
      }
      orientationListenerRef.current = listener
      window.addEventListener('deviceorientation', listener)
      window.addEventListener('deviceorientationabsolute', listener)
    })

    startupTimeoutRef.current = window.setTimeout(() => {
      startupTimeoutRef.current = null
      if (!runningRef.current) return
      if (orientationSupported && !readingsRef.current.tilt && !orientationErrorRef.current) {
        updateOrientationError('No tilt reading arrived. Check browser or device sensor access.')
      }
      if (magnetometerSupported && !readingsRef.current.field && !magneticErrorRef.current) {
        updateMagneticError('No magnetic-field reading arrived. Check browser or device sensor access.')
      } else if (!magnetometerSupported && orientationSupported && !readingsRef.current.compass && !magneticErrorRef.current) {
        updateMagneticError('No compass reading arrived. This browser may provide tilt without an absolute heading.')
      }
    }, 7000)
  }

  const pitch = tilt ? wrappedAngleDifference(tilt.beta, reference?.beta ?? 0) : null
  const roll = tilt ? wrappedAngleDifference(tilt.gamma, reference?.gamma ?? 0) : null
  const fieldMagnitude = field ? Math.hypot(field.x, field.y, field.z) : null
  const fieldDelta = field && fieldBaseline
    ? Math.hypot(field.x - fieldBaseline.x, field.y - fieldBaseline.y, field.z - fieldBaseline.z)
    : null
  const compassDelta = compassHeading !== null && compassBaseline !== null
    ? Math.abs(wrappedAngleDifference(compassHeading, compassBaseline))
    : null
  const fieldX = field && fieldBaseline ? clamp((field.x - fieldBaseline.x) / 40, -1, 1) : 0
  const fieldY = field && fieldBaseline ? clamp((field.y - fieldBaseline.y) / 40, -1, 1) : 0

  return (
    <section className="pocket-panel level-panel" aria-labelledby="level-panel-title">
      <div className="pocket-panel-heading">
        <div>
          <span className="eyebrow">03 / FIELD EXPLORER</span>
          <h2 id="level-panel-title">Tilt + field explorer</h2>
          <p>Relative tilt plus direct field or compass readings exposed by your browser.</p>
        </div>
        <div className="pocket-panel-action">
          <button className={`button ${running ? 'button-outline' : 'button-primary'}`} type="button" onClick={startTools} disabled={!running && !anySupported}>
            {running ? <RotateCcw size={16} /> : <Magnet size={16} />}{running ? ' Stop field readings' : ' Start field explorer'}
          </button>
          {running && <span className="pocket-status is-live">LIVE</span>}
        </div>
      </div>

      {notice && <p className="pocket-inline-note" role="status">{notice}</p>}
      {!anySupported && <p className="pocket-inline-note"><Info size={15} /> Tilt, compass, and magnetometer APIs aren’t available in this browser.</p>}
      {!magnetometerSupported && orientationSupported && <p className="pocket-inline-note sensor-availability-note" role="note"><Info size={15} /><span>Direct magnetic-field strength is not exposed here. The fallback card can show only an orientation-based compass heading, if this browser supplies one.</span></p>}

      <div className="level-grid">
        <article className="pocket-metric-card level-card">
          <div className="sensor-card-heading"><div className="pocket-card-kicker"><Compass size={16} /> TILT SNAPSHOT</div><span className={`pocket-status ${orientationError ? 'is-error' : running && tilt ? 'is-live' : ''}`}>{orientationError ? sensorErrorState(orientationError) : !orientationSupported ? 'UNSUPPORTED' : !attempted ? 'READY' : !running ? 'STOPPED' : tilt ? 'LIVE' : 'WAITING'}</span></div>
          <p className="tilt-card-intro">Set a reference to compare tilt.</p>
          <div className="level-angle-readout"><span>Pitch<strong>{pitch === null ? '—' : `${pitch.toFixed(1)}°`}</strong></span><span>Roll<strong>{roll === null ? '—' : `${roll.toFixed(1)}°`}</strong></span></div>
          <button className="pocket-mini-button" type="button" disabled={!tilt} onClick={() => tilt && setReference(tilt)}>Set tilt reference</button>
          <p className="sensor-caveat">This reading is relative. It is not a precision level.</p>
          {orientationError && <p className="sensor-error" role="alert">{orientationError}</p>}
        </article>

        {magnetometerSupported && <article className="pocket-metric-card level-card magnetic-level-card">
          <div className="sensor-card-heading"><div className="pocket-card-kicker"><Magnet size={16} /> MAGNETIC FIELD</div><span className={`pocket-status ${magneticError ? 'is-error' : running && field ? 'is-live' : ''}`}>{magneticError ? sensorErrorState(magneticError) : !attempted ? 'READY' : !running ? 'STOPPED' : field ? 'LIVE' : 'WAITING'}</span></div>
          <div className={`field-radar ${running && field ? 'is-sweeping' : ''}`} role="img" aria-label={fieldDelta === null ? 'Field explorer waiting for a magnetic-field reading' : `Radar-style cue for a ${fieldDelta.toFixed(1)} microtesla field change; it does not show object location`}>
            <span className="field-radar-ring field-radar-ring-one" /><span className="field-radar-ring field-radar-ring-two" /><span className="field-radar-axis field-radar-axis-x" /><span className="field-radar-axis field-radar-axis-y" />
            <span className="field-radar-sweep" />
            <i style={{ left: `${50 + fieldX * 36}%`, top: `${50 + fieldY * 36}%` }} />
            <b>FIELD SHIFT</b>
          </div>
          <div className="field-readout"><strong>{fieldMagnitude === null ? '—' : `${fieldMagnitude.toFixed(1)} µT`}</strong><span>Field strength on phone axes</span></div>
          <div className="sensor-secondary-value"><span>Change from first reading</span><strong>{fieldDelta === null ? 'Waiting for data' : `${fieldDelta.toFixed(1)} µT`}</strong></div>
          <svg className="pocket-sparkline field-sparkline" viewBox="0 0 100 42" preserveAspectRatio="none" aria-hidden="true"><polyline points={sparklinePoints(fieldHistory)} /></svg>
          <button className="pocket-mini-button" type="button" disabled={!field} onClick={() => field && setFieldBaseline(field)}>Reset field baseline</button>
          <p className="sensor-caveat">This reading shows field changes. It does not detect or locate metal. Phone angle and nearby magnets can affect it. Do not use it to check for utilities or choose where to drill.</p>
          {magneticError && <p className="sensor-error" role="alert">{magneticError}</p>}
        </article>}

        {!magnetometerSupported && orientationSupported && <article className="pocket-metric-card level-card compass-reading-card">
          <div className="sensor-card-heading"><div className="pocket-card-kicker"><Compass size={16} /> COMPASS HEADING</div><span className={`pocket-status ${magneticError ? 'is-error' : running && compassHeading !== null ? 'is-live' : ''}`}>{magneticError ? sensorErrorState(magneticError) : !attempted ? 'READY' : !running ? 'STOPPED' : compassHeading !== null ? 'LIVE' : 'WAITING'}</span></div>
          <div className="compass-heading-visual" role="img" aria-label={compassHeading === null ? 'Waiting for browser compass heading' : `Compass heading ${compassHeading.toFixed(0)} degrees`}><Compass size={112} strokeWidth={1.25} style={{ transform: `rotate(${compassHeading ?? 0}deg)` }} /><span>{compassHeading === null ? 'WAITING' : `${compassHeading.toFixed(0)}°`}</span></div>
          <div className="field-readout"><strong>{compassHeading === null ? '—' : `${compassHeading.toFixed(0)}°`}</strong><span>Orientation-based heading</span></div>
          <div className="sensor-secondary-value"><span>Change from first heading</span><strong>{compassDelta === null ? 'Waiting for data' : `${compassDelta.toFixed(1)}°`}</strong></div>
          <svg className="pocket-sparkline field-sparkline" viewBox="0 0 100 42" preserveAspectRatio="none" aria-hidden="true"><polyline points={sparklinePoints(compassHistory)} /></svg>
          <button className="pocket-mini-button" type="button" disabled={compassHeading === null} onClick={() => compassHeading !== null && setCompassBaseline(compassHeading)}>Reset heading reference</button>
          <p className="sensor-caveat">Compass fallback only: this is not magnetic field strength and cannot locate metal. Some browsers provide tilt but no absolute compass heading.</p>
          {magneticError && <p className="sensor-error" role="alert">{magneticError}</p>}
        </article>}
      </div>

    </section>
  )
}
