import { useEffect, useRef, useState } from 'react'
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  AudioLines,
  Clock3,
  Gamepad2,
  Magnet,
  RotateCcw,
  Sparkles,
  Star,
  WandSparkles,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { DinoDashGame } from './DinoDashGame'
import { getNativeSensorConstructor, hasMotionEvent, requestEventPermission, sensorErrorMessage, type NativeSensor } from '../pocket/sensorApi'

const TARGET_SECONDS = 20
const METAL_DETECTOR_SECONDS = 30
const MAGNETOMETER_CALIBRATION_SAMPLES = 5
const MAGNETOMETER_MIN_THRESHOLD = 4
const MAGNETOMETER_MAX_THRESHOLD = 10
const COMPASS_SIGNAL_THRESHOLD_DEGREES = 8
const SENSOR_START_TIMEOUT_MS = 7000
const GRID_CELLS = Array.from({ length: 9 }, (_, index) => index)
const MEMORY_TILES = [
  { name: 'Lime', className: 'memory-tile-lime' },
  { name: 'Orange', className: 'memory-tile-orange' },
  { name: 'Violet', className: 'memory-tile-violet' },
  { name: 'Sky', className: 'memory-tile-sky' },
]

type TapPhase = 'ready' | 'playing' | 'paused' | 'done'
type MemoryPhase = 'ready' | 'showing' | 'input' | 'paused' | 'won' | 'over'
type MetalDetectorPhase = 'ready' | 'starting' | 'playing' | 'done' | 'error'
type GameId = 'metal-detector' | 'star-catch' | 'pattern-memory' | 'dino-dash'
type FieldVector = { x: number; y: number; z: number }

interface MagnetometerLease {
  sensor: NativeSensor
  onReading: EventListener
  onError: EventListener
}

type MetalDetectorMode = 'magnetometer' | 'compass'

function normalizeHeading(heading: number): number {
  return ((heading % 360) + 360) % 360
}

function compassHeadingFromEvent(event: Event): number | null {
  const orientation = event as DeviceOrientationEvent & { webkitCompassHeading?: number }
  if (typeof orientation.webkitCompassHeading === 'number' && Number.isFinite(orientation.webkitCompassHeading)) {
    return normalizeHeading(orientation.webkitCompassHeading)
  }
  if (orientation.absolute && typeof orientation.alpha === 'number' && Number.isFinite(orientation.alpha)) {
    return normalizeHeading(orientation.alpha)
  }
  return null
}

function headingDifference(current: number, baseline: number): number {
  const signedDifference = ((current - baseline + 540) % 360) - 180
  return Math.abs(signedDifference)
}

function averageField(samples: FieldVector[]): FieldVector {
  const total = samples.reduce((sum, sample) => ({ x: sum.x + sample.x, y: sum.y + sample.y, z: sum.z + sample.z }), { x: 0, y: 0, z: 0 })
  return { x: total.x / samples.length, y: total.y / samples.length, z: total.z / samples.length }
}

function fieldNoiseThreshold(samples: FieldVector[], baseline: FieldVector): number {
  const averageDeviation = samples.reduce((sum, sample) => sum + Math.hypot(sample.x - baseline.x, sample.y - baseline.y, sample.z - baseline.z), 0) / samples.length
  return Math.max(MAGNETOMETER_MIN_THRESHOLD, Math.min(MAGNETOMETER_MAX_THRESHOLD, averageDeviation * 3))
}

function nextCell(current: number): number {
  const offset = 1 + Math.floor(Math.random() * (GRID_CELLS.length - 1))
  return (current + offset) % GRID_CELLS.length
}

function fieldAxis(sensor: NativeSensor, axis: 'x' | 'y' | 'z'): number | null {
  const value = sensor[axis]
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function magnetometerStartError(error: unknown): string {
  if (error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'SecurityError')) return 'Magnetometer access was blocked. Check browser permissions and try again.'
  if (error instanceof Error && error.message) return error.message
  return 'The magnetometer could not be started.'
}

function MetalDetectorGame({ onBack }: { onBack: () => void }) {
  const magnetometerAvailable = Boolean(getNativeSensorConstructor('Magnetometer'))
  const compassAvailable = hasMotionEvent('DeviceOrientationEvent')
  const sensorAvailable = magnetometerAvailable || compassAvailable
  const initialMode: MetalDetectorMode | null = magnetometerAvailable ? 'magnetometer' : compassAvailable ? 'compass' : null
  const [phase, setPhase] = useState<MetalDetectorPhase>('ready')
  const [mode, setMode] = useState<MetalDetectorMode | null>(initialMode)
  const [timeLeft, setTimeLeft] = useState(METAL_DETECTOR_SECONDS)
  const [pings, setPings] = useState(0)
  const [signalChange, setSignalChange] = useState(0)
  const [peakChange, setPeakChange] = useState(0)
  const [message, setMessage] = useState(() => magnetometerAvailable
    ? 'Hold your phone still, then move a small magnet near it.'
    : compassAvailable
      ? 'Compass mode is available. Keep the phone level and still.'
      : 'This browser does not expose a sensor reading for the game.')
  const [error, setError] = useState('')
  const leaseRef = useRef<MagnetometerLease | null>(null)
  const compassListenerRef = useRef<EventListener | null>(null)
  const fieldBaselineRef = useRef<FieldVector | null>(null)
  const compassBaselineRef = useRef<number | null>(null)
  const calibrationSamplesRef = useRef<FieldVector[]>([])
  const signalThresholdRef = useRef(MAGNETOMETER_MIN_THRESHOLD)
  const startupTimeoutRef = useRef<number | undefined>(undefined)
  const wasHotRef = useRef(false)
  const lastPingAtRef = useRef(0)
  const runningRef = useRef(false)
  const mountedRef = useRef(false)

  function clearStartupTimeout() {
    if (startupTimeoutRef.current !== undefined) window.clearTimeout(startupTimeoutRef.current)
    startupTimeoutRef.current = undefined
  }

  function stopSensor() {
    runningRef.current = false
    clearStartupTimeout()
    const lease = leaseRef.current
    leaseRef.current = null
    if (lease) {
      lease.sensor.removeEventListener('reading', lease.onReading)
      lease.sensor.removeEventListener('error', lease.onError)
      try { lease.sensor.stop() } catch { /* The sensor may already be stopped. */ }
    }
    if (compassListenerRef.current) {
      window.removeEventListener('deviceorientation', compassListenerRef.current)
      window.removeEventListener('deviceorientationabsolute', compassListenerRef.current)
      compassListenerRef.current = null
    }
  }

  function failToStart(messageText: string) {
    stopSensor()
    setError(messageText)
    setPhase('error')
    setMessage("The check couldn't start. See the message below, then try again.")
  }

  function waitForFirstReading(sensorMode: MetalDetectorMode) {
    clearStartupTimeout()
    startupTimeoutRef.current = window.setTimeout(() => {
      if (!runningRef.current) return
      const hasBaseline = sensorMode === 'magnetometer'
        ? fieldBaselineRef.current !== null
        : compassBaselineRef.current !== null
      if (hasBaseline) return
      failToStart(sensorMode === 'magnetometer'
        ? 'The magnetic sensor did not provide enough readings to calibrate. Check sensor access and try again.'
        : 'No compass heading was received. Allow orientation access and hold the phone level.')
    }, SENSOR_START_TIMEOUT_MS)
  }

  function recordSignalChange(change: number, threshold: number, sensorMode: MetalDetectorMode) {
    setSignalChange(change)
    setPeakChange((peak) => Math.max(peak, change))
    if (change < threshold * 0.55) wasHotRef.current = false
    else if (change >= threshold && !wasHotRef.current) {
      wasHotRef.current = true
      const now = performance.now()
      if (now - lastPingAtRef.current >= 900) {
        lastPingAtRef.current = now
        setPings((count) => count + 1)
        setMessage(sensorMode === 'compass'
          ? 'Compass heading changed. Keep the phone still as you move the magnet.'
          : 'Magnetic field changed. Keep moving the magnet.')
      }
    }
  }

  function startMagnetometer() {
    const Magnetometer = getNativeSensorConstructor('Magnetometer')
    if (!Magnetometer) {
      failToStart('The magnetic sensor is no longer available in this browser.')
      return
    }

    try {
      const sensor = new Magnetometer({ frequency: 10 })
      const onReading: EventListener = () => {
        if (!runningRef.current) return
        const x = fieldAxis(sensor, 'x')
        const y = fieldAxis(sensor, 'y')
        const z = fieldAxis(sensor, 'z')
        if (x === null || y === null || z === null) return
        const sample = { x, y, z }

        if (!fieldBaselineRef.current) {
          calibrationSamplesRef.current.push(sample)
          const samples = calibrationSamplesRef.current
          setMessage(`Hold still while the sensor settles (${samples.length}/${MAGNETOMETER_CALIBRATION_SAMPLES}).`)
          if (samples.length < MAGNETOMETER_CALIBRATION_SAMPLES) return
          const baseline = averageField(samples)
          fieldBaselineRef.current = baseline
          signalThresholdRef.current = fieldNoiseThreshold(samples, baseline)
          clearStartupTimeout()
          setSignalChange(0)
          setPhase('playing')
          setMessage('Ready. Move the magnet slowly near the phone.')
          return
        }

        const baseline = fieldBaselineRef.current
        const change = Math.hypot(sample.x - baseline.x, sample.y - baseline.y, sample.z - baseline.z)
        recordSignalChange(change, signalThresholdRef.current, 'magnetometer')
      }
      const onError: EventListener = (event) => {
        if (!mountedRef.current) return
        failToStart(sensorErrorMessage(event))
      }
      const lease = { sensor, onReading, onError }
      leaseRef.current = lease
      sensor.addEventListener('reading', onReading)
      sensor.addEventListener('error', onError)
      sensor.start()
      if (runningRef.current) waitForFirstReading('magnetometer')
    } catch (caught) {
      failToStart(magnetometerStartError(caught))
    }
  }

  async function startCompassMode() {
    setMode('compass')
    setMessage('Allow compass access if asked. Keep the phone level and still.')
    const granted = await requestEventPermission('DeviceOrientationEvent', true)
    if (!mountedRef.current || !runningRef.current) return
    if (!granted) {
      failToStart('Compass access was blocked. Allow motion and orientation access in browser settings.')
      return
    }

    const onReading: EventListener = (event) => {
      if (!runningRef.current) return
      const heading = compassHeadingFromEvent(event)
      if (heading === null) return
      if (compassBaselineRef.current === null) {
        compassBaselineRef.current = heading
        clearStartupTimeout()
        setSignalChange(0)
        setPhase('playing')
        setMessage('Ready. Keep the phone still and move the magnet near it.')
        return
      }
      const change = headingDifference(heading, compassBaselineRef.current)
      recordSignalChange(change, COMPASS_SIGNAL_THRESHOLD_DEGREES, 'compass')
    }
    compassListenerRef.current = onReading
    window.addEventListener('deviceorientation', onReading)
    window.addEventListener('deviceorientationabsolute', onReading)
    waitForFirstReading('compass')
  }

  useEffect(() => {
    mountedRef.current = true
    const stopWhenHidden = () => {
      if (!document.hidden || !runningRef.current) return
      stopSensor()
      setPhase('ready')
      setMessage('The game stopped when you left the page. Start again to play.')
    }
    const stopOnPageHide = () => {
      if (!runningRef.current) return
      stopSensor()
      setPhase('ready')
      setMessage('The game stopped when you left the page. Start again to play.')
    }
    document.addEventListener('visibilitychange', stopWhenHidden)
    window.addEventListener('pagehide', stopOnPageHide)
    return () => {
      mountedRef.current = false
      document.removeEventListener('visibilitychange', stopWhenHidden)
      window.removeEventListener('pagehide', stopOnPageHide)
      stopSensor()
    }
  }, [])

  useEffect(() => {
    if (phase !== 'playing') return
    const timer = window.setTimeout(() => setTimeLeft((value) => Math.max(0, value - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [phase, timeLeft])

  useEffect(() => {
    if (phase !== 'playing' || timeLeft > 0) return
    stopSensor()
    setPhase('done')
    setMessage(pings
      ? `Time's up. You got ${pings} ${pings === 1 ? 'ping' : 'pings'}.`
      : "Time's up. Move the magnet slowly near the phone and try again.")
  }, [phase, timeLeft, pings])

  function startOrStop(preferredMode?: MetalDetectorMode) {
    if (runningRef.current) {
      stopSensor()
      setPhase('ready')
      setMessage('Game stopped. Start again when you are ready.')
      return
    }

    if (!window.isSecureContext) {
      setError('Sensor access needs a secure connection, such as HTTPS or localhost.')
      setPhase('error')
      return
    }
    const Magnetometer = getNativeSensorConstructor('Magnetometer')
    const canUseCompass = hasMotionEvent('DeviceOrientationEvent')
    const selectedMode = preferredMode ?? (Magnetometer ? 'magnetometer' : canUseCompass ? 'compass' : null)
    if (!selectedMode || (selectedMode === 'magnetometer' && !Magnetometer) || (selectedMode === 'compass' && !canUseCompass)) {
      setError('This browser does not expose the selected sensor reading.')
      setPhase('error')
      return
    }

    setError('')
    setPhase('starting')
    setMode(selectedMode)
    setTimeLeft(METAL_DETECTOR_SECONDS)
    setPings(0)
    setSignalChange(0)
    setPeakChange(0)
    setMessage(selectedMode === 'magnetometer' ? 'Hold still while the sensor settles.' : 'Allow compass access if asked. Keep the phone level and still.')
    fieldBaselineRef.current = null
    compassBaselineRef.current = null
    calibrationSamplesRef.current = []
    signalThresholdRef.current = MAGNETOMETER_MIN_THRESHOLD
    wasHotRef.current = false
    lastPingAtRef.current = Number.NEGATIVE_INFINITY
    runningRef.current = true

    if (selectedMode === 'magnetometer') startMagnetometer()
    else void startCompassMode()
  }

  const active = phase === 'starting' || phase === 'playing'
  const displayMode = mode ?? initialMode
  const measurementName = displayMode === 'compass' ? 'Compass heading' : 'Magnetic field'
  const unit = displayMode === 'compass' ? '°' : ' µT'
  const maxChange = displayMode === 'compass' ? 180 : 36
  const formatSignal = (value: number) => `${value.toFixed(1)}${unit}`
  const signalWidth = Math.min(100, signalChange / maxChange * 100)

  return (
    <section className="arcade-game metal-detector-game" aria-labelledby="metal-detector-title">
      <button className="arcade-back" type="button" onClick={onBack}><ArrowLeft size={17} /> All games</button>
      <header className="arcade-game-heading">
        <span className="arcade-game-mark"><Magnet size={20} /></span>
        <div><span className="home-kicker">30-SECOND GAME</span><h2 id="metal-detector-title">Metal Detector</h2><p>Hold your phone still and move a small magnet nearby.</p></div>
      </header>

      {compassAvailable && (displayMode === 'compass' || (phase === 'error' && mode !== 'compass' && window.isSecureContext)) && <p className="metal-detector-fallback-note">Compass mode shows heading changes in degrees, not field strength. Turning the phone also changes the reading.</p>}
      {!sensorAvailable && <p className="metal-detector-unavailable">This browser does not expose magnetometer or compass readings for this game. Try a browser with sensor support over HTTPS.</p>}

      <div className="arcade-game-actions">
        <button className={`button ${active ? 'button-outline' : 'button-primary'} button-large`} type="button" onClick={() => startOrStop()} disabled={!sensorAvailable && !active}>
          <Magnet size={17} />{phase === 'playing' ? 'Stop game' : phase === 'starting' ? 'Cancel' : phase === 'done' ? 'Play again' : phase === 'error' ? 'Try again' : 'Start game'}
        </button>
      </div>
      <p className="arcade-live-message" role="status">{message}</p>
      {error && <p className="metal-detector-error" role="alert">{error}</p>}
      {phase === 'error' && compassAvailable && window.isSecureContext && <div className="arcade-game-actions metal-detector-fallback-actions"><button className="button button-outline button-large" type="button" onClick={() => startOrStop('compass')}>Try compass mode <ArrowRight size={17} /></button></div>}

      <div className="metal-detector-board">
        <div className={`metal-detector-radar ${active ? 'is-active' : ''}`} role="img" aria-label={active ? `${measurementName} change ${formatSignal(signalChange)}` : `${measurementName} game is off`}>
          <i style={{ transform: `translate(-50%, -50%) scale(${0.7 + Math.min(0.6, signalChange / maxChange)})` }} />
          <span>{displayMode === 'compass' ? 'COMPASS' : 'FIELD'}</span>
        </div>
        <div className="metal-detector-stats">
          <div><span>TIME</span><strong>{timeLeft}s</strong></div>
          <div><span>PINGS</span><strong>{pings}</strong></div>
          <div><span>LARGEST CHANGE</span><strong>{formatSignal(peakChange)}</strong></div>
        </div>
      </div>

      <div className="metal-detector-meter">
        <div className="metal-detector-meter-label"><span>{measurementName} change from start</span><strong>{active ? formatSignal(signalChange) : '—'}</strong></div>
        <div className="metal-detector-meter-track" role="meter" aria-label={`${measurementName} change from the starting reading`} aria-valuemin={0} aria-valuemax={maxChange} aria-valuenow={Math.min(maxChange, signalChange)}>
          <i style={{ width: `${signalWidth}%` }} />
        </div>
      </div>

      <p className="metal-detector-limit">This is a sensor game, not a reliable metal detector. It cannot locate metal or objects. Phone movement and nearby magnets can affect the reading. Do not use it to check for utilities or choose where to drill.</p>
    </section>
  )
}

function StarCatchGame({ onBack }: { onBack: () => void }) {
  const [phase, setPhase] = useState<TapPhase>('ready')
  const [timeLeft, setTimeLeft] = useState(TARGET_SECONDS)
  const [score, setScore] = useState(0)
  const [target, setTarget] = useState(4)
  const [message, setMessage] = useState('Tap the star when it pops up.')

  useEffect(() => {
    if (phase !== 'playing') return
    const timer = window.setInterval(() => setTimeLeft((remaining) => Math.max(0, remaining - 1)), 1000)
    return () => window.clearInterval(timer)
  }, [phase])

  useEffect(() => {
    if (phase === 'playing' && timeLeft === 0) {
      setPhase('done')
      setMessage('Round over. Want another go?')
    }
  }, [phase, timeLeft])

  useEffect(() => {
    const pauseWhenHidden = () => {
      if (document.hidden) setPhase((current) => current === 'playing' ? 'paused' : current)
    }
    document.addEventListener('visibilitychange', pauseWhenHidden)
    return () => document.removeEventListener('visibilitychange', pauseWhenHidden)
  }, [])

  const start = () => {
    setScore(0)
    setTimeLeft(TARGET_SECONDS)
    setTarget(Math.floor(Math.random() * GRID_CELLS.length))
    setMessage('Go! Catch the star.')
    setPhase('playing')
  }

  const catchTarget = (cell: number) => {
    if (phase !== 'playing') return
    if (cell === target) {
      setScore((value) => value + 1)
      setTarget((value) => nextCell(value))
      setMessage('Nice catch! Find the next star.')
    } else {
      setMessage('Missed it. Keep looking!')
    }
  }

  return (
    <section className="arcade-game" aria-labelledby="star-catch-title">
      <button className="arcade-back" type="button" onClick={onBack}><ArrowLeft size={17} /> All games</button>
      <header className="arcade-game-heading">
        <span className="arcade-game-mark"><Star size={20} /></span>
        <div><span className="home-kicker">20-SECOND GAME</span><h2 id="star-catch-title">Star Catch</h2><p>Tap the moving star. Catch as many as you can in 20 seconds.</p></div>
      </header>
      <div className="arcade-scoreboard" aria-label="Round score">
        <span><small>Stars</small><strong>{score}</strong></span>
        <span><small>Time</small><strong>{String(timeLeft).padStart(2, '0')}s</strong></span>
      </div>
      <div className="star-catch-grid" aria-label="Star catch game board">
        {GRID_CELLS.map((cell) => {
          const hasTarget = phase === 'playing' && target === cell
          return <button key={cell} type="button" className={`star-catch-cell ${hasTarget ? 'has-star' : ''}`} aria-label={hasTarget ? 'Catch the star' : `Empty spot ${cell + 1}`} disabled={phase !== 'playing'} onClick={() => catchTarget(cell)}>
            {hasTarget && <Star size={34} fill="currentColor" aria-hidden="true" />}
          </button>
        })}
      </div>
      <p className="arcade-live-message" role="status">{message}</p>
      <div className="arcade-game-actions">
        {phase === 'ready' || phase === 'done' ? <button className="button button-primary button-large" type="button" onClick={start}>{phase === 'done' ? 'Play again' : 'Start round'} <ArrowRight size={18} /></button> : null}
        {phase === 'paused' && <><p className="arcade-paused-note">Paused while you were away.</p><button className="button button-primary button-large" type="button" onClick={() => setPhase('playing')}>Resume <ArrowRight size={18} /></button></>}
        {phase === 'playing' && <button className="button button-ghost" type="button" onClick={() => { setPhase('done'); setMessage('Round ended. Want another go?') }}>End round</button>}
      </div>
    </section>
  )
}

function PatternMemoryGame({ onBack }: { onBack: () => void }) {
  const [phase, setPhase] = useState<MemoryPhase>('ready')
  const [sequence, setSequence] = useState<number[]>([])
  const [inputIndex, setInputIndex] = useState(0)
  const [litTile, setLitTile] = useState<number | null>(null)
  const [message, setMessage] = useState('Watch the colors, then tap them in order.')
  const pausedFrom = useRef<'showing' | 'input'>('showing')

  useEffect(() => {
    if (phase !== 'showing' || sequence.length === 0) return
    const timers: number[] = []
    setLitTile(null)
    sequence.forEach((tile, index) => {
      const startAt = 250 + index * 760
      timers.push(window.setTimeout(() => setLitTile(tile), startAt))
      timers.push(window.setTimeout(() => setLitTile(null), startAt + 430))
    })
    timers.push(window.setTimeout(() => {
      setLitTile(null)
      setInputIndex(0)
      setMessage('Your turn. Repeat the colors in order.')
      setPhase('input')
    }, 250 + sequence.length * 760))
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [phase, sequence])

  useEffect(() => {
    const pauseWhenHidden = () => {
      if (!document.hidden) return
      if (phase === 'showing' || phase === 'input') {
        pausedFrom.current = phase
        setLitTile(null)
        setPhase('paused')
        setMessage('Round paused while you were away.')
      }
    }
    document.addEventListener('visibilitychange', pauseWhenHidden)
    return () => document.removeEventListener('visibilitychange', pauseWhenHidden)
  }, [phase])

  const start = () => {
    setSequence([Math.floor(Math.random() * MEMORY_TILES.length), Math.floor(Math.random() * MEMORY_TILES.length), Math.floor(Math.random() * MEMORY_TILES.length)])
    setInputIndex(0)
    setLitTile(null)
    setMessage('Watch closely…')
    setPhase('showing')
  }

  const chooseTile = (tile: number) => {
    if (phase !== 'input') return
    if (sequence[inputIndex] !== tile) {
      setMessage('Not quite. The pattern got away!')
      setPhase('over')
      return
    }
    const nextIndex = inputIndex + 1
    if (nextIndex < sequence.length) {
      setInputIndex(nextIndex)
      return
    }
    if (sequence.length >= 6) {
      setMessage('Perfect recall. You reached the final round!')
      setPhase('won')
      return
    }
    const nextSequence = [...sequence, Math.floor(Math.random() * MEMORY_TILES.length)]
    setSequence(nextSequence)
    setMessage('Great! Watch the longer pattern…')
    setPhase('showing')
  }

  const resume = () => {
    if (pausedFrom.current === 'showing') {
      setPhase('showing')
      setMessage('Watch again from the start…')
    } else {
      setPhase('input')
      setMessage('Your turn. Keep going from where you left off.')
    }
  }

  return (
    <section className="arcade-game" aria-labelledby="pattern-memory-title">
      <button className="arcade-back" type="button" onClick={onBack}><ArrowLeft size={17} /> All games</button>
      <header className="arcade-game-heading">
        <span className="arcade-game-mark"><WandSparkles size={20} /></span>
        <div><span className="home-kicker">MEMORY GAME</span><h2 id="pattern-memory-title">Color Memory</h2><p>Watch the colors, then repeat them in order. Each round adds one.</p></div>
      </header>
      <div className="memory-round-label" role="status">{phase === 'won' ? 'FINAL ROUND' : `ROUND ${Math.max(1, sequence.length - 2)} / 6`}</div>
      <div className="memory-board" aria-label="Color memory game board">
        {MEMORY_TILES.map((tile, index) => <button key={tile.name} type="button" className={`memory-tile ${tile.className} ${litTile === index ? 'is-lit' : ''}`} aria-label={`${tile.name} tile`} disabled={phase !== 'input'} onClick={() => chooseTile(index)} />)}
      </div>
      <p className="arcade-live-message" role="status">{message}</p>
      <div className="arcade-game-actions">
        {phase === 'ready' && <button className="button button-primary button-large" type="button" onClick={start}>Start pattern <ArrowRight size={18} /></button>}
        {(phase === 'over' || phase === 'won') && <button className="button button-primary button-large" type="button" onClick={start}><RotateCcw size={17} /> Play again</button>}
        {phase === 'paused' && <button className="button button-primary button-large" type="button" onClick={resume}>Resume round <ArrowRight size={18} /></button>}
        {phase === 'showing' && <span className="arcade-turn-hint"><Sparkles size={16} /> Watch the pattern</span>}
        {phase === 'input' && <span className="arcade-turn-hint"><Sparkles size={16} /> Your turn · {sequence.length - inputIndex} to go</span>}
      </div>
    </section>
  )
}

function ArcadePocketTools() {
  return (
    <section className="arcade-pocket-tools" id="pocket-tools" aria-labelledby="arcade-pocket-tools-title">
      <div className="arcade-pocket-tools-heading">
        <span className="home-kicker">OPTIONAL / POCKET LAB</span>
        <h2 id="arcade-pocket-tools-title">Pocket Lab tools</h2>
        <p>Choose a tool to open it. Nothing starts until you press Start.</p>
      </div>
      <div className="arcade-pocket-tool-list">
        <Link className="arcade-pocket-tool-card" aria-label="Open sound meter" to="/pocket-lab?tool=sound">
          <AudioLines size={18} />
          <span><strong>Sound meter</strong><small>Live mic level. Audio isn't recorded.</small></span>
          <ArrowRight size={16} />
        </Link>
        <Link className="arcade-pocket-tool-card" aria-label="Open sensor readings" to="/pocket-lab?tool=sensors">
          <Activity size={18} />
          <span><strong>Sensor readings</strong><small>Available sensors vary by phone.</small></span>
          <ArrowRight size={16} />
        </Link>
        <Link className="arcade-pocket-tool-card" aria-label="Open field explorer" to="/pocket-lab?tool=level">
          <Magnet size={18} />
          <span><strong>Field explorer</strong><small>Shows field changes. It can't locate objects.</small></span>
          <ArrowRight size={16} />
        </Link>
      </div>
      <Link className="arcade-pocket-all-link" to="/pocket-lab">Open Pocket Lab <ArrowRight size={15} /></Link>
    </section>
  )
}

export function ArcadePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedGame = searchParams.get('game')

  function openGame(game: GameId) {
    const next = new URLSearchParams(searchParams)
    next.set('game', game)
    setSearchParams(next)
  }

  function backToGames() {
    const next = new URLSearchParams(searchParams)
    next.delete('game')
    setSearchParams(next)
  }

  if (selectedGame === 'metal-detector' || selectedGame === 'treasure') return <div className="page-stack arcade-page"><MetalDetectorGame onBack={backToGames} /></div>
  if (selectedGame === 'star-catch') return <div className="page-stack arcade-page"><StarCatchGame onBack={backToGames} /></div>
  if (selectedGame === 'pattern-memory') return <div className="page-stack arcade-page"><PatternMemoryGame onBack={backToGames} /></div>
  if (selectedGame === 'dino-dash') return (
    <div className="page-stack arcade-page">
      <section className="arcade-game arcade-dino-detail" aria-labelledby="dino-dash-title">
        <button className="arcade-back" type="button" onClick={backToGames}><ArrowLeft size={17} /> All games</button>
        <header className="arcade-game-heading">
          <span className="arcade-game-mark"><Gamepad2 size={20} /></span>
          <div><span className="home-kicker">OPTIONAL / QUICK GAME</span><h2 id="dino-dash-title">Dino Dash</h2><p>Time each jump as the cactus approaches. This arcade game does not test device hardware.</p></div>
        </header>
        <DinoDashGame />
      </section>
    </div>
  )

  return (
    <div className="page-stack arcade-page">
      <header className="home-welcome arcade-welcome">
        <span className="home-kicker">PLAY / QUICK GAMES</span>
        <h1>Choose a game</h1>
        <p>Short games for a quick break. Scores aren't saved.</p>
      </header>

      <section className="arcade-game-list" aria-label="Games and optional Pocket Lab tools">
        <button className="arcade-game-card arcade-game-card-metal-detector" type="button" onClick={() => openGame('metal-detector')}>
          <span className="arcade-card-art"><Magnet size={28} /></span>
          <span className="arcade-card-copy"><small>FEATURED GAME</small><strong>Metal Detector</strong><small>Move near a magnet to see the field reading change. It isn't a reliable way to find metal.</small></span>
          <span className="arcade-card-go"><Clock3 size={14} /> 30 sec <ArrowRight size={17} /></span>
        </button>
        <div className="arcade-star-tools-column">
          <button className="arcade-game-card arcade-game-card-star" type="button" onClick={() => openGame('star-catch')}>
            <span className="arcade-card-art"><Star size={28} fill="currentColor" /></span>
            <span className="arcade-card-copy"><strong>Star Catch</strong><small>Tap the star as it moves. Catch as many as you can in 20 seconds.</small></span>
            <span className="arcade-card-go"><Clock3 size={14} /> 20 sec <ArrowRight size={17} /></span>
          </button>
          <ArcadePocketTools />
        </div>
        <button className="arcade-game-card arcade-game-card-memory" type="button" onClick={() => openGame('pattern-memory')}>
          <span className="arcade-card-art"><WandSparkles size={27} /></span>
          <span className="arcade-card-copy"><strong>Color Memory</strong><small>Watch the colors, then repeat them in order.</small></span>
          <span className="arcade-card-go"><Gamepad2 size={14} /> 1–2 min <ArrowRight size={17} /></span>
        </button>
        <button className="arcade-game-card arcade-game-card-dino" type="button" onClick={() => openGame('dino-dash')}>
          <span className="arcade-card-art"><Gamepad2 size={27} /></span>
          <span className="arcade-card-copy"><strong>Dino Dash</strong><small>Time your jumps to clear the cactus. A quick arcade extra, not a device check.</small></span>
          <span className="arcade-card-go"><ArrowRight size={17} /></span>
        </button>
      </section>
    </div>
  )
}
