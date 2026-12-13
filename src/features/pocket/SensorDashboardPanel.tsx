import { useEffect, useRef, useState } from 'react'
import { Activity, Info, Lightbulb, Magnet, Wind } from 'lucide-react'
import { clamp, luxCue, relativeAltitudeMeters, sparklinePoints } from './measurements'
import { getNativeSensorConstructor, hasMotionEvent, requestEventPermission, sensorErrorMessage, type NativeSensor } from './sensorApi'
import type { DeviceTestCapture } from '../tests/deviceTestTypes'

interface SensorDashboardPanelProps {
  onCaptureStart?: () => void
  onCaptureComplete?: (capture: DeviceTestCapture) => void
  onCaptureUnavailable?: (capture: DeviceTestCapture) => void
  reportMode?: boolean
}

type MetricKey = 'pressure' | 'magnetic' | 'light' | 'motion'
type MetricErrors = Partial<Record<MetricKey, string>>
type Vector3 = { x: number; y: number; z: number }

interface SensorLease {
  sensor: NativeSensor
  onReading: EventListener
  onError: EventListener
}

function Sparkline({ values }: { values: number[] }) {
  return <svg className="pocket-sparkline" viewBox="0 0 100 42" preserveAspectRatio="none" aria-hidden="true"><polyline points={sparklinePoints(values)} /></svg>
}

function SensorState({ supported, attempted, running, hasValue, error }: { supported: boolean; attempted: boolean; running: boolean; hasValue: boolean; error?: string }) {
  const label = error ? 'BLOCKED' : !supported ? 'UNSUPPORTED' : !attempted ? 'READY' : !running ? 'STOPPED' : hasValue ? 'LIVE' : 'WAITING'
  return <span className={`pocket-status ${error ? 'is-error' : running && hasValue ? 'is-live' : ''}`}>{label}</span>
}

function sensorAccessDenied(error: unknown): boolean {
  const name = error instanceof DOMException
    ? error.name
    : error instanceof Event
      ? (error as Event & { error?: DOMException }).error?.name ?? ''
      : ''
  return name === 'NotAllowedError' || name === 'SecurityError'
}

function sensorValue(sensor: NativeSensor, field: 'pressure' | 'illuminance' | 'x' | 'y' | 'z'): number | null {
  const value = sensor[field]
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function appendHistory(previous: number[], value: number): number[] {
  return [...previous.slice(-47), value]
}

function signed(value: number, digits = 1): string {
  return `${value > 0 ? '+' : ''}${value.toFixed(digits)}`
}

export function SensorDashboardPanel({ onCaptureStart, onCaptureComplete, onCaptureUnavailable, reportMode = false }: SensorDashboardPanelProps = {}) {
  const pressureSupported = Boolean(getNativeSensorConstructor('PressureSensor'))
  const magneticSupported = Boolean(getNativeSensorConstructor('Magnetometer'))
  const lightSupported = Boolean(getNativeSensorConstructor('AmbientLightSensor'))
  const motionSupported = hasMotionEvent('DeviceMotionEvent')

  const [running, setRunning] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const [errors, setErrors] = useState<MetricErrors>({})
  const [notice, setNotice] = useState('')
  const [pressure, setPressure] = useState<number | null>(null)
  const [pressureHistory, setPressureHistory] = useState<number[]>([])
  const [pressureBaseline, setPressureBaseline] = useState<number | null>(null)
  const [magnetic, setMagnetic] = useState<Vector3 | null>(null)
  const [magneticHistory, setMagneticHistory] = useState<number[]>([])
  const [magneticBaseline, setMagneticBaseline] = useState<Vector3 | null>(null)
  const [light, setLight] = useState<number | null>(null)
  const [lightHistory, setLightHistory] = useState<number[]>([])
  const [steps, setSteps] = useState(0)
  const [motionActive, setMotionActive] = useState(false)
  const [motionStarted, setMotionStarted] = useState(false)
  const [cadence, setCadence] = useState<number | null>(null)
  const [cadenceHistory, setCadenceHistory] = useState<number[]>([])
  const sensorLeasesRef = useRef<SensorLease[]>([])
  const stopSensorsRef = useRef<((hidden?: boolean) => void) | null>(null)
  const motionListenerRef = useRef<((event: DeviceMotionEvent) => void) | null>(null)
  const mountedRef = useRef(false)
  const runningRef = useRef(false)
  const lastStepAtRef = useRef(0)
  const motionBaselineRef = useRef<number | null>(null)
  const stepTimesRef = useRef<number[]>([])
  const sessionStartedAtRef = useRef(0)
  const sessionWallStartedAtRef = useRef('')
  const motionSampleCountRef = useRef(0)
  const permissionDeniedRef = useRef(false)
  const sensorStartFailureRef = useRef(false)

  function reportSensorError(key: MetricKey, message: string) {
    if (mountedRef.current) setErrors((current) => ({ ...current, [key]: message }))
  }

  function startNativeSensor(name: string, key: Exclude<MetricKey, 'motion'>, onReading: (sensor: NativeSensor) => void): boolean {
    const SensorConstructor = getNativeSensorConstructor(name)
    if (!SensorConstructor) return false
    try {
      const sensor = new SensorConstructor({ frequency: 8 })
      const readingListener: EventListener = () => onReading(sensor)
      const errorListener: EventListener = (event) => {
        if (sensorAccessDenied(event)) permissionDeniedRef.current = true
        else sensorStartFailureRef.current = true
        reportSensorError(key, sensorErrorMessage(event))
        try { sensor.stop() } catch { /* The sensor may already be stopped. */ }
      }
      sensor.addEventListener('reading', readingListener)
      sensor.addEventListener('error', errorListener)
      sensor.start()
      sensorLeasesRef.current.push({ sensor, onReading: readingListener, onError: errorListener })
      return true
    } catch (error) {
      if (sensorAccessDenied(error)) permissionDeniedRef.current = true
      else sensorStartFailureRef.current = true
      const message = sensorAccessDenied(error)
        ? 'Permission or browser policy blocked this sensor.'
        : error instanceof Error && error.message
          ? error.message
          : 'This sensor could not be started.'
      reportSensorError(key, message)
      return false
    }
  }

  function releaseSensors() {
    runningRef.current = false
    for (const lease of sensorLeasesRef.current) {
      lease.sensor.removeEventListener('reading', lease.onReading)
      lease.sensor.removeEventListener('error', lease.onError)
      try { lease.sensor.stop() } catch { /* Continue releasing the other sensors. */ }
    }
    sensorLeasesRef.current = []
    if (motionListenerRef.current) window.removeEventListener('devicemotion', motionListenerRef.current)
    motionListenerRef.current = null
    if (mountedRef.current) setMotionActive(false)
  }

  function stopSensors(hidden = false) {
    const completedAt = new Date().toISOString()
    const startedAt = sessionWallStartedAtRef.current || completedAt
    const durationMs = Math.max(0, Math.round(performance.now() - sessionStartedAtRef.current))
    const sensorNames = [
      pressureSupported && 'barometer',
      magneticSupported && 'magnetometer',
      lightSupported && 'ambient-light sensor',
      motionSupported && 'motion events',
    ].filter(Boolean)
    const hasReading = pressure !== null || magnetic !== null || light !== null || motionSampleCountRef.current > 0
    const emptyEvidenceStatus = permissionDeniedRef.current ? 'permission_denied' as const : sensorStartFailureRef.current ? 'failed' as const : 'incomplete' as const
    const browserObservations = [`Browser APIs exposed: ${sensorNames.join(', ') || 'none'}.`]
    const measurements: Record<string, number | string | boolean> = {
      barometerAvailable: pressureSupported,
      magnetometerAvailable: magneticSupported,
      ambientLightAvailable: lightSupported,
      motionEventsAvailable: motionSupported,
      motionSamples: motionSampleCountRef.current,
      stepLikeMovements: steps,
      captureDurationMs: durationMs,
    }
    if (pressure !== null) {
      const relativeHeight = pressureBaseline === null ? null : relativeAltitudeMeters(pressureBaseline, pressure)
      browserObservations.push(`Browser-reported air pressure: ${pressure.toFixed(1)} hPa; relative change from the first reading: ${relativeHeight === null ? 'not available' : `${relativeHeight.toFixed(1)} m estimate`}.`)
      measurements.pressureHpa = Math.round(pressure * 10) / 10
      if (relativeHeight !== null) measurements.relativeHeightEstimateM = Math.round(relativeHeight * 10) / 10
    }
    if (magnetic) {
      const magnitude = Math.hypot(magnetic.x, magnetic.y, magnetic.z)
      browserObservations.push(`Browser-reported magnetic field magnitude: ${magnitude.toFixed(1)} µT; values are relative to device axes.`)
      measurements.magneticMagnitudeMicrotesla = Math.round(magnitude * 10) / 10
    }
    if (light !== null) {
      browserObservations.push(`Browser-reported ambient illuminance: ${light.toFixed(0)} lux.`)
      measurements.illuminanceLux = Math.round(light)
    }
    if (motionStarted) browserObservations.push(`Motion-event listener was accepted; ${motionSampleCountRef.current} usable motion samples and ${steps} step-like movement events were observed.`)
    for (const message of Object.values(errors)) if (message) browserObservations.push(`Sensor access note: ${message}`)
    if (permissionDeniedRef.current) browserObservations.push('Permission or browser policy denied access to one or more requested sensors.')
    if (!hasReading) browserObservations.push('No sensor readings were received during this run.')

    releaseSensors()
    setRunning(false)
    setNotice(hidden ? 'Sensors stopped when the page was hidden.' : 'Sensors stopped.')
    if (reportMode) {
      const evidenceStatus = hidden ? 'incomplete' as const : hasReading ? 'complete' as const : emptyEvidenceStatus
      const evidenceSummary = hidden
        ? 'Sensor capture was interrupted when the page was hidden or left. Any values below are partial and no complete check was performed.'
        : hasReading
          ? `Sensor values were received from ${sensorNames.join(', ') || 'available sensor APIs'} during a ${durationMs} ms session. These are browser readings, not calibrated diagnostics.${permissionDeniedRef.current ? ' Access to one or more other sensors was denied; only the listed readings were received.' : ''}`
          : permissionDeniedRef.current
            ? 'Sensor access was denied or blocked by browser policy; no usable sensor reading was received.'
            : sensorStartFailureRef.current
              ? 'One or more sensor APIs failed to start and no usable sensor reading was received.'
              : 'Sensor access was attempted, but the browser returned no usable reading during this run.'
      const capture: DeviceTestCapture = {
        startedAt,
        evidenceStatus,
        evidenceSummary,
        browserObservations: [...browserObservations, ...(hidden ? ['All active sensor listeners were stopped when the page was hidden or left.'] : [])],
        measurements,
      }
      if (hidden) onCaptureUnavailable?.(capture)
      else onCaptureComplete?.(capture)
    }
  }
  stopSensorsRef.current = stopSensors

  useEffect(() => {
    mountedRef.current = true
    const stopWhenHidden = () => {
      if (!document.hidden || !runningRef.current) return
      stopSensorsRef.current?.(true)
    }
    const stopOnPageHide = () => {
      if (!runningRef.current) return
      stopSensorsRef.current?.(true)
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

  useEffect(() => {
    if (!running || !motionActive) return
    const timer = window.setInterval(() => {
      const now = performance.now()
      const windowStart = Math.max(sessionStartedAtRef.current, now - 10_000)
      const recentSteps = stepTimesRef.current.filter((time) => time >= windowStart)
      const durationMs = Math.max(1000, Math.min(10_000, now - sessionStartedAtRef.current))
      const nextCadence = recentSteps.length >= 2 ? (recentSteps.length * 60_000) / durationMs : 0
      setCadence(nextCadence)
      setCadenceHistory((history) => appendHistory(history, nextCadence))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [running, motionActive])

  function startSensors() {
    if (runningRef.current) {
      stopSensors()
      return
    }
    if (!window.isSecureContext) {
      const message = 'Sensor access generally requires HTTPS or localhost.'
      setErrors({ motion: message })
      if (reportMode) {
        const startedAt = new Date().toISOString()
        onCaptureUnavailable?.({ startedAt, evidenceStatus: 'incomplete', evidenceSummary: message, browserObservations: [message] })
      }
      return
    }

    onCaptureStart?.()
    setErrors({})
    setNotice('')
    setAttempted(true)
    setPressure(null)
    setPressureHistory([])
    setPressureBaseline(null)
    setMagnetic(null)
    setMagneticHistory([])
    setMagneticBaseline(null)
    setLight(null)
    setLightHistory([])
    setSteps(0)
    setMotionActive(false)
    setMotionStarted(false)
    setCadence(null)
    setCadenceHistory([])
    stepTimesRef.current = []
    lastStepAtRef.current = 0
    motionBaselineRef.current = null
    motionSampleCountRef.current = 0
    permissionDeniedRef.current = false
    sensorStartFailureRef.current = false
    sessionStartedAtRef.current = performance.now()
    sessionWallStartedAtRef.current = new Date().toISOString()
    runningRef.current = true
    setRunning(true)

    const motionPermission = motionSupported ? requestEventPermission('DeviceMotionEvent') : Promise.resolve(false)

    startNativeSensor('PressureSensor', 'pressure', (sensor) => {
      const value = sensorValue(sensor, 'pressure')
      if (value === null) return
      setPressure(value)
      setPressureHistory((history) => appendHistory(history, value))
      setPressureBaseline((baseline) => baseline ?? value)
    })

    startNativeSensor('Magnetometer', 'magnetic', (sensor) => {
      const x = sensorValue(sensor, 'x')
      const y = sensorValue(sensor, 'y')
      const z = sensorValue(sensor, 'z')
      if (x === null || y === null || z === null) return
      const vector = { x, y, z }
      const magnitude = Math.hypot(x, y, z)
      setMagnetic(vector)
      setMagneticHistory((history) => appendHistory(history, magnitude))
      setMagneticBaseline((baseline) => baseline ?? vector)
    })

    startNativeSensor('AmbientLightSensor', 'light', (sensor) => {
      const value = sensorValue(sensor, 'illuminance')
      if (value === null) return
      setLight(value)
      setLightHistory((history) => appendHistory(history, value))
    })

    void motionPermission.then((granted) => {
      if (!motionSupported || !mountedRef.current || !runningRef.current) return
      if (!granted) {
        permissionDeniedRef.current = true
        reportSensorError('motion', 'Motion permission was denied or is unavailable. Check browser settings and try again.')
        return
      }
      const listener = (event: DeviceMotionEvent) => {
        const acceleration = event.acceleration
        const fallback = event.accelerationIncludingGravity
        const sample = acceleration && acceleration.x !== null && acceleration.y !== null && acceleration.z !== null
          ? acceleration
          : fallback
        if (!sample || sample.x === null || sample.y === null || sample.z === null) return
        motionSampleCountRef.current += 1
        const magnitude = Math.hypot(sample.x, sample.y, sample.z)
        const baseline = motionBaselineRef.current
        motionBaselineRef.current = baseline === null ? magnitude : baseline + (magnitude - baseline) * 0.08
        const motionPeak = Math.abs(magnitude - (motionBaselineRef.current ?? magnitude))
        const now = performance.now()
        if (motionPeak > 1.35 && now - lastStepAtRef.current > 320) {
          lastStepAtRef.current = now
          stepTimesRef.current.push(now)
          stepTimesRef.current = stepTimesRef.current.filter((time) => now - time <= 10_000)
          setSteps((count) => count + 1)
        }
      }
      motionListenerRef.current = listener
      window.addEventListener('devicemotion', listener)
      setMotionStarted(true)
      setMotionActive(true)
    })
  }

  const relativeHeight = pressure !== null && pressureBaseline !== null
    ? relativeAltitudeMeters(pressureBaseline, pressure)
    : null
  const magneticMagnitude = magnetic ? Math.hypot(magnetic.x, magnetic.y, magnetic.z) : null
  const magneticDifference = magnetic && magneticBaseline
    ? Math.hypot(magnetic.x - magneticBaseline.x, magnetic.y - magneticBaseline.y, magnetic.z - magneticBaseline.z)
    : null
  const magneticX = magnetic && magneticBaseline ? clamp((magnetic.x - magneticBaseline.x) / 45, -1, 1) : 0
  const magneticY = magnetic && magneticBaseline ? clamp((magnetic.y - magneticBaseline.y) / 45, -1, 1) : 0
  const supportsAnySensor = pressureSupported || magneticSupported || lightSupported || motionSupported

  useEffect(() => {
    if (!reportMode || supportsAnySensor) return
    const startedAt = new Date().toISOString()
    onCaptureUnavailable?.({
      startedAt,
      evidenceStatus: 'not_applicable',
      evidenceSummary: 'This browser did not expose any of the supported motion, pressure, magnetic-field, or ambient-light APIs.',
      browserObservations: ['No supported sensor API was exposed by this browser. No sensor was started.'],
      measurements: { barometerAvailable: false, magnetometerAvailable: false, ambientLightAvailable: false, motionEventsAvailable: false },
    })
  }, [onCaptureUnavailable, reportMode, supportsAnySensor])

  return (
    <section className="pocket-panel sensor-panel" aria-labelledby="sensor-panel-title">
      <div className="pocket-panel-heading">
        <div>
          <span className="eyebrow">02 / LIVE READINGS</span>
          <h2 id="sensor-panel-title">Sensor readings</h2>
          <p>{reportMode ? 'Start live sensors, move the device gently, then stop to review the browser readings.' : 'Live readings shared by your phone.'}</p>
        </div>
        <div className="pocket-panel-action">
          <button className={`button ${running ? 'button-outline' : 'button-primary'}`} type="button" onClick={startSensors} disabled={!running && !supportsAnySensor}>
            <Activity size={16} />{running ? (reportMode ? ' Stop & review sensors' : ' Stop sensors') : (reportMode ? ' Start sensor check' : ' Start live sensors')}
          </button>
          {running && <span className="pocket-status is-live">LIVE</span>}
        </div>
      </div>

      {notice && <p className="pocket-inline-note" role="status">{notice}</p>}
      {!supportsAnySensor && <p className="pocket-inline-note"><Info size={15} /> No sensor readings are available in this browser.</p>}

      <div className="sensor-reading-grid">
        <article className="pocket-metric-card sensor-reading-card">
          <div className="sensor-card-heading"><div className="pocket-card-kicker"><Wind size={16} /> BAROMETER</div><SensorState supported={pressureSupported} attempted={attempted} running={running} hasValue={pressure !== null} error={errors.pressure} /></div>
          <strong className="sensor-primary-value">{pressure === null ? '—' : `${pressure.toFixed(1)} hPa`}</strong>
          <span className="sensor-value-caption">Browser-reported air pressure</span>
          <Sparkline values={pressureHistory} />
          <div className="sensor-secondary-value"><span>Relative height estimate</span><strong>{relativeHeight === null ? 'Set by first reading' : `${signed(relativeHeight)} m`}</strong></div>
          <button className="pocket-mini-button" type="button" disabled={pressure === null} onClick={() => pressure !== null && setPressureBaseline(pressure)}>Set pressure reference</button>
          <p className="sensor-caveat">Rough relative change only; weather and airflow also affect pressure.</p>
          {errors.pressure && <p className="sensor-error" role="alert">{errors.pressure}</p>}
        </article>

        <article className="pocket-metric-card sensor-reading-card magnetic-reading-card">
          <div className="sensor-card-heading"><div className="pocket-card-kicker"><Magnet size={16} /> MAGNETIC FIELD</div><SensorState supported={magneticSupported} attempted={attempted} running={running} hasValue={magnetic !== null} error={errors.magnetic} /></div>
          <div className={`magnetic-field-visual ${running && magnetic ? 'is-live' : ''}`} role="img" aria-label={magneticDifference === null ? 'Playful magnetic field sweep waiting for a reading' : `Visual cue for a ${magneticDifference.toFixed(1)} microtesla change in sensor axes; not object location`}>
            <span className="magnetic-field-ring magnetic-field-ring-one" /><span className="magnetic-field-ring magnetic-field-ring-two" />
            <span className="magnetic-field-cross magnetic-field-cross-x" /><span className="magnetic-field-cross magnetic-field-cross-y" />
            <i style={{ left: `${50 + magneticX * 34}%`, top: `${50 + magneticY * 34}%` }} />
            <b>FIELD SHIFT</b>
          </div>
          <strong className="sensor-primary-value">{magneticMagnitude === null ? '—' : `${magneticMagnitude.toFixed(1)} µT`}</strong>
          <span className="sensor-value-caption">Magnetic field reading · device axes</span>
          <Sparkline values={magneticHistory} />
          <div className="sensor-secondary-value"><span>Change from first reading</span><strong>{magneticDifference === null ? 'Waiting for data' : `${magneticDifference.toFixed(1)} µT`}</strong></div>
          <button className="pocket-mini-button" type="button" disabled={magnetic === null} onClick={() => magnetic && setMagneticBaseline(magnetic)}>Reset field baseline</button>
          <p className="sensor-caveat">This reading shows field changes. It cannot reliably detect metal or locate objects. Phone angle, magnets, and speakers can affect it. Do not use it to check utilities or guide drilling.</p>
          {errors.magnetic && <p className="sensor-error" role="alert">{errors.magnetic}</p>}
        </article>

        <article className="pocket-metric-card sensor-reading-card">
          <div className="sensor-card-heading"><div className="pocket-card-kicker"><Lightbulb size={16} /> AMBIENT LIGHT</div><SensorState supported={lightSupported} attempted={attempted} running={running} hasValue={light !== null} error={errors.light} /></div>
          <strong className="sensor-primary-value">{light === null ? '—' : `${light.toFixed(0)} lux`}</strong>
          <span className="sensor-value-caption">{light === null ? 'Browser-reported illuminance' : luxCue(light)}</span>
          <Sparkline values={lightHistory} />
          <div className="sensor-secondary-value"><span>Session maximum</span><strong>{lightHistory.length ? `${Math.max(...lightHistory).toFixed(0)} lux` : '—'}</strong></div>
          <p className="sensor-caveat">Availability and calibration vary by device.</p>
          {errors.light && <p className="sensor-error" role="alert">{errors.light}</p>}
        </article>

        <article className="pocket-metric-card sensor-reading-card">
          <div className="sensor-card-heading"><div className="pocket-card-kicker"><Activity size={16} /> STEP CADENCE</div><SensorState supported={motionSupported} attempted={attempted} running={running} hasValue={motionActive} error={errors.motion} /></div>
          <strong className="sensor-primary-value">{cadence === null || steps < 2 ? '—' : `${Math.round(cadence)} / min`}</strong>
          <span className="sensor-value-caption">Estimated steps per minute</span>
          <Sparkline values={cadenceHistory} />
          <div className="sensor-secondary-value"><span>Steps observed this session</span><strong>{motionStarted ? steps : '—'}</strong></div>
          <p className="sensor-caveat">Rough motion estimate, not a health measure or step count.</p>
          {errors.motion && <p className="sensor-error" role="alert">{errors.motion}</p>}
        </article>
      </div>

    </section>
  )
}
