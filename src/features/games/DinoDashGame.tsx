import { useEffect, useRef, useState } from 'react'
import { Power } from 'lucide-react'
import { useUiSounds } from '../../app/UiSoundProvider'
import { playCrtPowerOff, playCrtPowerOn, playDinoCrash, playDinoJump, playDinoScore, playDinoStart } from '../../core/uiSounds'

type DinoPhase = 'ready' | 'playing' | 'over'

const DINO_CYCLE_MS = 2350
const DINO_COLLISION_MS = 1835
const DINO_JUMP_WINDOW_MS = 600
const DINO_JUMP_DURATION_MS = 680

export function DinoDashGame() {
  const { enabled: soundsEnabled } = useUiSounds()
  const soundEnabledRef = useRef(soundsEnabled)
  soundEnabledRef.current = soundsEnabled

  const [powered, setPowered] = useState(true)
  const [gamePhase, setGamePhase] = useState<DinoPhase>('ready')
  const [score, setScore] = useState(0)
  const [jumping, setJumping] = useState(false)
  const jumpWindowOpenRef = useRef(false)
  const jumpQualifiedRef = useRef(false)
  const jumpTimeoutRef = useRef<number | null>(null)

  function clearJumpTimeout() {
    if (jumpTimeoutRef.current !== null) window.clearTimeout(jumpTimeoutRef.current)
    jumpTimeoutRef.current = null
  }

  function startGame() {
    if (!powered) return
    clearJumpTimeout()
    jumpWindowOpenRef.current = false
    jumpQualifiedRef.current = false
    setJumping(false)
    setScore(0)
    setGamePhase('playing')
    if (soundEnabledRef.current) playDinoStart()
  }

  function takeAction() {
    if (!powered) return
    if (gamePhase !== 'playing') {
      startGame()
      return
    }
    if (jumping) return

    if (jumpWindowOpenRef.current) jumpQualifiedRef.current = true
    setJumping(true)
    clearJumpTimeout()
    jumpTimeoutRef.current = window.setTimeout(() => {
      jumpTimeoutRef.current = null
      setJumping(false)
    }, DINO_JUMP_DURATION_MS)
    if (soundEnabledRef.current) playDinoJump()
  }

  function togglePower() {
    const nextPowered = !powered
    if (soundEnabledRef.current) {
      if (nextPowered) playCrtPowerOn()
      else playCrtPowerOff()
    }
    clearJumpTimeout()
    jumpWindowOpenRef.current = false
    jumpQualifiedRef.current = false
    setJumping(false)
    setScore(0)
    setGamePhase('ready')
    setPowered(nextPowered)
  }

  useEffect(() => {
    if (!powered || gamePhase !== 'playing') return
    let active = true
    let jumpWindowTimer = 0
    let collisionTimer = 0

    const scheduleObstacle = (collisionDelay: number) => {
      jumpWindowTimer = window.setTimeout(() => {
        if (active) jumpWindowOpenRef.current = true
      }, Math.max(0, collisionDelay - DINO_JUMP_WINDOW_MS))
      collisionTimer = window.setTimeout(() => {
        if (!active) return
        jumpWindowOpenRef.current = false
        if (jumpQualifiedRef.current) {
          jumpQualifiedRef.current = false
          setScore((current) => current + 1)
          if (soundEnabledRef.current) playDinoScore()
          scheduleObstacle(DINO_CYCLE_MS)
          return
        }

        clearJumpTimeout()
        setJumping(false)
        setGamePhase('over')
        if (soundEnabledRef.current) playDinoCrash()
      }, collisionDelay)
    }

    scheduleObstacle(DINO_COLLISION_MS)
    return () => {
      active = false
      window.clearTimeout(jumpWindowTimer)
      window.clearTimeout(collisionTimer)
      jumpWindowOpenRef.current = false
    }
  }, [powered, gamePhase])

  useEffect(() => () => clearJumpTimeout(), [])

  const scoreLabel = String(score).padStart(2, '0')
  const gameStatus = !powered
    ? 'STANDBY'
    : gamePhase === 'playing'
      ? `RUNNING · SCORE ${score}`
      : gamePhase === 'over'
        ? `GAME OVER · SCORE ${score}`
        : 'DINO DASH READY'
  const actionLabel = gamePhase === 'ready' ? 'START' : gamePhase === 'playing' ? 'JUMP' : 'RETRY'
  const actionDescription = gamePhase === 'ready'
    ? 'Start Dino Dash game'
    : gamePhase === 'playing'
      ? 'Jump over the cactus'
      : 'Retry Dino Dash'
  const gameImageLabel = gamePhase === 'playing'
    ? `Dino Dash in progress. Score ${score}. Press the Jump button as the cactus approaches.`
    : gamePhase === 'over'
      ? `Dino Dash game over. Final score ${score}.`
      : 'Dino Dash ready. A pixel dinosaur and cactus are on the CRT screen.'

  return (
    <section className="home-crt" aria-label="Interactive CRT and Dino Dash game" data-ui-sounds="off">
      <div className="home-crt-header">
        <span>CRT / PICTURE TUBE</span>
        <span className="home-crt-demo-label">DINO DASH</span>
      </div>
      <div className="home-crt-cabinet">
        <div className="home-crt-bezel">
          <div
            className={`home-crt-screen${powered ? ' is-on' : ' is-off'}`}
            role="img"
            aria-label={powered ? gameImageLabel : 'CRT screen powered off'}
          >
            {powered ? (
              <div className="home-crt-screen-content">
                <div className="home-crt-screen-topline"><span><i aria-hidden="true" /> DINO DASH</span><span>SCORE {scoreLabel}</span></div>
                <div className={`home-dino-world is-${gamePhase}`} aria-hidden="true">
                  <span className="home-dino-cloud home-dino-cloud-one" />
                  <span className="home-dino-cloud home-dino-cloud-two" />
                  <div className={`home-dino-player${jumping ? ' is-jumping' : ''}`}>
                    <svg viewBox="0 0 40 40" focusable="false" aria-hidden="true" shapeRendering="crispEdges">
                      <g fill="#D8F14F">
                        <rect x="21" y="2" width="13" height="7" />
                        <rect x="17" y="8" width="18" height="10" />
                        <rect x="11" y="16" width="23" height="14" />
                        <rect x="4" y="19" width="9" height="5" />
                        <rect x="19" y="20" width="10" height="4" />
                        <rect x="12" y="29" width="6" height="8" />
                        <rect x="27" y="29" width="6" height="7" />
                        <rect x="9" y="35" width="9" height="3" />
                        <rect x="25" y="34" width="10" height="3" />
                      </g>
                      <rect x="29" y="8" width="2" height="2" fill="#211637" />
                    </svg>
                  </div>
                  <div className="home-dino-obstacle"><span className="home-dino-cactus" /></div>
                  <span className="home-dino-ground" />
                  {gamePhase === 'ready' && <span className="home-dino-message">PRESS START</span>}
                  {gamePhase === 'over' && <span className="home-dino-message is-over">GAME OVER</span>}
                </div>
                <div className="home-crt-screen-foot"><span>NO LIVE DATA</span><span>{gamePhase === 'playing' ? 'SPACE / JUMP' : 'READY PLAYER 1'}</span></div>
              </div>
            ) : (
              <div className="home-crt-off-message"><strong>STANDBY</strong><span>PRESS POWER TO WAKE</span></div>
            )}
          </div>
        </div>
        <div className="home-crt-console">
          <span className="home-crt-model"><strong>TM / 01</strong><small>LOCAL DISPLAY</small></span>
          <span className="home-crt-speaker" aria-hidden="true" />
          <div className="home-crt-power-row">
            <span className={`home-crt-led${powered ? ' is-on' : ''}`} aria-hidden="true" />
            <button
              className="home-crt-power"
              type="button"
              aria-label={powered ? 'Power off CRT demo' : 'Power on CRT demo'}
              aria-pressed={powered}
              onClick={togglePower}
            >
              <Power size={16} />
              <span>POWER</span>
            </button>
          </div>
          {powered && (
            <button className="home-dino-action" type="button" aria-label={actionDescription} onClick={takeAction}>
              {actionLabel}
            </button>
          )}
        </div>
      </div>
      <div className="home-crt-footer">
        <span role="status" aria-live="polite">{gameStatus}</span>
        <span>NO DEVICE DATA</span>
      </div>
      <p className="home-dino-instructions">Tap START, then time JUMPs to clear each cactus. Keyboard: Tab to the game button and press Space.</p>
    </section>
  )
}
