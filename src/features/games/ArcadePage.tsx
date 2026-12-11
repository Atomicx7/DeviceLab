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
import { getNativeSensorConstructor, sensorErrorMessage, type NativeSensor } from '../pocket/sensorApi'

const TARGET_SECONDS = 20
const METAL_DETECTOR_SECONDS = 30
const METAL_DETECTOR_SIGNAL_THRESHOLD = 12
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
type GameId = 'metal-detector' | 'star-catch' | 'pattern-memory'
type FieldVector = { x: number; y: number; z: number }

interface MagnetometerLease {
  sensor: NativeSensor
  onReading: EventListener
  onError: EventListener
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
  if (error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'SecurityError')) return 'Magnetometer access was blocked.'
  if (error instanceof Error && error.message) return error.message
  return 'The magnetometer could not be started.'
}

function MetalDetectorGame({ onBack }: { onBack: () => void }) {
  const magnetometerAvailable = Boolean(getNativeSensorConstructor('Magnetometer'))
  const [phase, setPhase] = useState<MetalDetectorPhase>('ready')
  const [timeLeft, setTimeLeft] = useState(METAL_DETECTOR_SECONDS)
  const [pings, setPings] = useState(0)
  const [fieldChange, setFieldChange] = useState(0)
  const [peakChange, setPeakChange] = useState(0)
  const [message, setMessage] = useState('Start the game, then move your phone near a small magnet.')
  const [error, setError] = useState('')
  const leaseRef = useRef<MagnetometerLease | null>(null)
  const baselineRef = useRef<FieldVector | null>(null)
  const wasHotRef = useRef(false)
  const lastPingAtRef = useRef(0)
  const runningRef = useRef(false)
  const mountedRef = useRef(false)

  function stopSensor() {
    runningRef.current = false
    const lease = leaseRef.current
    leaseRef.current = null
    if (!lease) return
    lease.sensor.removeEventListener('reading', lease.onReading)
    lease.sensor.removeEventListener('error', lease.onError)
    try { lease.sensor.stop() } catch { /* The sensor may already be stopped. */ }
  }

  useEffect(() => {
    mountedRef.current = true
    const stopWhenHidden = () => {
      if (!document.hidden || !runningRef.current) return
      stopSensor()
      setPhase('ready')
      setMessage('Metal Detector stopped when the page was hidden. Start again to play.')
    }
    const stopOnPageHide = () => {
      if (!runningRef.current) return
      stopSensor()
      setPhase('ready')
      setMessage('Metal Detector stopped when you left the page.')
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
    setMessage(pings ? `Time's up. You got ${pings} ${pings === 1 ? 'ping' : 'pings'}.` : "Time's up. Move the phone slowly near a magnet and try again.")
  }, [phase, timeLeft, pings])

  function startOrStop() {
    if (runningRef.current) {
      stopSensor()
      setPhase('ready')
      setMessage('Metal Detector stopped. Start again when you are ready.')
      return
    }

    const Magnetometer = getNativeSensorConstructor('Magnetometer')
    if (!window.isSecureContext) {
      setError('Sensor access needs a secure connection (HTTPS).')
      setPhase('error')
      return
    }
    if (!Magnetometer) {
      setError('This browser does not expose a magnetometer.')
      setPhase('error')
      return
    }

    setError('')
    setPhase('starting')
    setTimeLeft(METAL_DETECTOR_SECONDS)
    setPings(0)
    setFieldChange(0)
    setPeakChange(0)
    setMessage('Hold still for a moment.')
    baselineRef.current = null
    wasHotRef.current = false
    lastPingAtRef.current = Number.NEGATIVE_INFINITY
    runningRef.current = true

    try {
      const sensor = new Magnetometer({ frequency: 10 })
      const onReading: EventListener = () => {
        if (!runningRef.current) return
        const x = fieldAxis(sensor, 'x')
        const y = fieldAxis(sensor, 'y')
        const z = fieldAxis(sensor, 'z')
        if (x === null || y === null || z === null) return
        const sample = { x, y, z }
        const baseline = baselineRef.current
        if (!baseline) {
          baselineRef.current = sample
          setFieldChange(0)
          setPhase('playing')
          setMessage('Ready. Move the phone near the magnet.')
          return
        }

        const change = Math.hypot(x - baseline.x, y - baseline.y, z - baseline.z)
        setFieldChange(change)
        setPeakChange((peak) => Math.max(peak, change))
        if (change < METAL_DETECTOR_SIGNAL_THRESHOLD * 0.6) wasHotRef.current = false
        else if (change >= METAL_DETECTOR_SIGNAL_THRESHOLD && !wasHotRef.current) {
          wasHotRef.current = true
          const now = performance.now()
          if (now - lastPingAtRef.current >= 900) {
            lastPingAtRef.current = now
            setPings((count) => count + 1)
            setMessage('Field change detected. Keep moving the phone.')
          }
        }
      }
      const onError: EventListener = (event) => {
        if (!mountedRef.current) return
        stopSensor()
        setError(sensorErrorMessage(event))
        setPhase('error')
        setMessage('Sensor stopped. Check browser access and try again.')
      }
      const lease = { sensor, onReading, onError }
      leaseRef.current = lease
      sensor.addEventListener('reading', onReading)
      sensor.addEventListener('error', onError)
      sensor.start()
    } catch (caught) {
      stopSensor()
      setError(magnetometerStartError(caught))
      setPhase('error')
      setMessage('Sensor could not start. Try again or choose another game.')
    }
  }

  const active = phase === 'starting' || phase === 'playing'
  const signalWidth = Math.min(100, fieldChange / 36 * 100)

  return (
    <section className="arcade-game metal-detector-game" aria-labelledby="metal-detector-title">
      <button className="arcade-back" type="button" onClick={onBack}><ArrowLeft size={17} /> All games</button>
      <header className="arcade-game-heading">
        <span className="arcade-game-mark"><Magnet size={20} /></span>
        <div><span className="home-kicker">30-SECOND GAME</span><h2 id="metal-detector-title">Metal Detector</h2><p>Move your phone near a magnet to see the field reading change.</p></div>
      </header>

      <div className="metal-detector-board">
        <div className={`metal-detector-radar ${active ? 'is-active' : ''}`} role="img" aria-label={active ? `Relative magnetic-field change ${fieldChange.toFixed(1)} microteslas` : 'Magnetic-field game is off'}>
          <i style={{ transform: `translate(-50%, -50%) scale(${0.7 + Math.min(0.6, fieldChange / 40)})` }} />
          <span>FIELD</span>
        </div>
        <div className="metal-detector-stats">
          <div><span>TIME</span><strong>{timeLeft}s</strong></div>
          <div><span>FIELD PINGS</span><strong>{pings}</strong></div>
          <div><span>LARGEST CHANGE</span><strong>{peakChange.toFixed(1)} µT</strong></div>
        </div>
      </div>

      <div className="metal-detector-meter">
        <div className="metal-detector-meter-label"><span>Change from start</span><strong>{active ? `${fieldChange.toFixed(1)} µT` : '—'}</strong></div>
        <div className="metal-detector-meter-track" role="meter" aria-label="Magnetic-field change from the starting reading" aria-valuemin={0} aria-valuemax={36} aria-valuenow={Math.min(36, fieldChange)}>
          <i style={{ width: `${signalWidth}%` }} />
        </div>
      </div>

      <p className="arcade-live-message" role="status">{message}</p>
      {error && <p className="metal-detector-error" role="alert">{error}</p>}
      {!magnetometerAvailable && <p className="metal-detector-unavailable">The magnetic-field sensor isn't available on this phone or browser.</p>}

      <div className="arcade-game-actions">
        <button className={`button ${active ? 'button-outline' : 'button-primary'} button-large`} type="button" onClick={startOrStop} disabled={!magnetometerAvailable && !active}>
          <Magnet size={17} />{phase === 'playing' ? 'Stop game' : phase === 'starting' ? 'Cancel' : phase === 'done' ? 'Play again' : 'Start game'}
        </button>
      </div>

      <p className="metal-detector-limit">This game shows relative magnetic-field changes. It cannot detect or locate metal. Do not use it to check for utilities or choose where to drill.</p>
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
      </section>
    </div>
  )
}
