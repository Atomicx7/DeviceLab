import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Clock3,
  Contrast,
  Expand,
  Eye,
  Grid2X2,
  Grid3X3,
  Info,
  MoveHorizontal,
  Minimize,
  Palette,
  Pause,
  Play,
  ScanLine,
  ShieldCheck,
  Sun,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { createReport, createResult } from '../../core/report'
import { saveReport } from '../../core/storage'
import { DISPLAY_TESTS, DISPLAY_SLIDES, GUIDED_SLIDES, PatternView, patternName, slidesForTest, type DisplaySlide } from './patterns'

const iconMap = {
  colors: Palette,
  gray: Contrast,
  gradient: MoveHorizontal,
  contrast: Grid2X2,
  grid: Grid3X3,
  motion: ScanLine,
}

function PageIntro({ kicker, title, description, right }: { kicker: string; title: string; description: string; right?: ReactNode }) {
  return (
    <div className="page-intro">
      <div>
        <div className="eyebrow">{kicker}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {right && <div className="page-intro-aside">{right}</div>}
    </div>
  )
}

export function DisplayLabPage() {
  const navigate = useNavigate()
  const [expanded, setExpanded] = useState<string | null>(null)

  return (
    <div className="page-stack">
      <PageIntro
        kicker="DISPLAY TESTS"
        title="Display checks"
        description="Full-screen patterns help you look for marks, uneven color, and visible banding."
        right={<div className="duration-chip"><Clock3 size={17} /><span>About 3 minutes</span></div>}
      />

      <section className="guided-banner" aria-labelledby="guided-heading">
        <div className="guided-banner-copy">
          <div className="eyebrow eyebrow-light">GUIDED CHECK</div>
          <h2 id="guided-heading">Look across the whole screen.</h2>
          <p>Move through each pattern at your own pace. Skip or repeat any screen.</p>
        </div>
        <div className="guided-art" aria-hidden="true">
          <div className="guided-art-colors"><i /><i /><i /><i /><i /></div>
          <div className="guided-art-gray"><i /><i /><i /><i /><i /><i /><i /><i /></div>
          <div className="guided-art-grid" />
        </div>
        <button className="guided-button" type="button" onClick={() => navigate('/tests/display/start?mode=guided')}>
          Start check <ArrowRight size={18} />
        </button>
      </section>

      <div className="section-heading-row">
        <div>
          <div className="eyebrow">INDIVIDUAL PATTERNS</div>
          <h2>Choose one pattern</h2>
        </div>
      </div>

      <div className="test-card-grid">
        {DISPLAY_TESTS.map((test) => {
          const Icon = iconMap[test.icon]
          const isExpanded = expanded === test.id
          return (
            <article className={`test-card ${isExpanded ? 'is-expanded' : ''}`} key={test.id}>
              <div className="test-card-topline">
                <div className={`test-card-icon test-card-icon-${test.icon}`}><Icon size={19} strokeWidth={1.7} /></div>
              </div>
              <div className="eyebrow test-card-eyebrow">{test.eyebrow}</div>
              <h3>{test.title}</h3>
              <p className="test-card-description">{test.description}</p>
              {isExpanded && (
                <div className="test-card-limitation">
                  <Info size={14} /><span>{test.limitation}</span>
                </div>
              )}
              <div className="test-card-footer">
                <button className="text-button" type="button" onClick={() => setExpanded(isExpanded ? null : test.id)} aria-expanded={isExpanded}>
                  {isExpanded ? 'Hide detail' : 'What it can’t show'} <CircleHelp size={16} />
                </button>
                <span className="test-card-duration"><Clock3 size={15} /> {test.duration}</span>
                <button className="icon-button icon-button-accent" type="button" aria-label={`Run ${test.title}`} onClick={() => navigate(`/tests/display/start?pattern=${test.id}`)}>
                  <ArrowUpRight size={18} />
                </button>
              </div>
            </article>
          )
        })}
      </div>

      <div className="notice-strip">
        <div className="notice-icon"><Eye size={17} /></div>
        <p><strong>Visual checks, not a diagnosis.</strong> Your browser can’t inspect the physical panel or confirm a dead pixel.</p>
        <button className="text-button notice-link" onClick={() => navigate('/device')}>Device details <ArrowUpRight size={14} /></button>
      </div>
    </div>
  )
}

export function DisplayPreflight() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const isGuided = searchParams.get('mode') === 'guided'
  const isFullCheck = searchParams.get('flow') === 'full'
  const patternId = searchParams.get('pattern') || 'solid-colors'
  const selectedTest = DISPLAY_TESTS.find((test) => test.id === patternId)
  const title = isFullCheck ? 'Full check · screen step' : isGuided ? 'Display check' : selectedTest?.title ?? patternName(patternId)
  const duration = isFullCheck ? 'Step 1 of 2 · about 3 min' : isGuided ? 'About 3 minutes' : (selectedTest?.duration ?? 'About 30 seconds')

  const begin = async () => {
    let inlineFallback = false
    try {
      const requestFullscreen = document.documentElement.requestFullscreen
      if (requestFullscreen) await requestFullscreen.call(document.documentElement)
      else inlineFallback = true
    } catch {
      inlineFallback = true
    }
    const query = new URLSearchParams({ mode: isGuided ? 'guided' : 'single', test: patternId })
    if (isFullCheck) query.set('flow', 'full')
    if (inlineFallback) query.set('fullscreen', 'inline')
    navigate(`/tests/display/player?${query.toString()}`)
  }

  return (
    <div className="page-stack preflight-page">
      <button className="back-link" onClick={() => navigate(isFullCheck ? '/tests/full' : '/tests/display')}><ArrowLeft size={15} /> {isFullCheck ? 'Back to full check' : 'Back to Display Lab'}</button>
      <div className="preflight-card">
        <div className="preflight-visual" aria-hidden="true">
          <div className="preflight-screen">
            {isGuided ? <><i /><i /><i /><i /><i /><b /></> : <PatternView slide={slidesForTest(patternId)[0] ?? DISPLAY_SLIDES[0]!} />}
          </div>
          <span className="preflight-visual-label">Pattern preview</span>
        </div>
        <div className="preflight-content">
          <div className="eyebrow">{isFullCheck ? 'FULL CHECK · STEP 1 OF 2' : 'DISPLAY CHECK'}</div>
          <h1>{title}</h1>
          <p className="preflight-lede">{isGuided
            ? 'Move through the patterns at your own pace. Skip or repeat any screen.'
            : selectedTest?.description ?? 'Look at the pattern and note anything you notice.'}</p>

          <div className="preflight-facts">
            <div><Clock3 size={17} /><span>{duration}</span></div>
            <div><Expand size={17} /><span>Fullscreen when available</span></div>
          </div>

          <div className="preflight-instructions">
            <h2>A few tips</h2>
            <ol>
              <li>Set brightness on your device. The browser can’t change it.</li>
              <li>Look over the whole screen, including the edges.</li>
              <li>Use the controls to move on or leave whenever you like.</li>
            </ol>
          </div>

          <div className="preflight-note"><Info size={16} /><span>{isGuided ? 'Browser rendering is not a calibrated measurement of panel condition.' : selectedTest?.limitation ?? 'Browser rendering is not a calibrated measurement of panel condition.'} Fullscreen is requested when you start; if it is denied or unavailable, the check continues inline. Browser or system controls may remain visible in fullscreen.</span></div>
          <div className="button-row preflight-actions">
            <button className="button button-primary button-large" onClick={begin}>{isFullCheck ? 'Start screen step' : 'Start check'} <ArrowRight size={18} /></button>
            <button className="button button-ghost" onClick={() => navigate('/tests/display')}>Back</button>
          </div>
        </div>
      </div>
    </div>
  )
}

function PlayerObservation({ onSave, onCancel, saving, error }: { onSave: (choice: 'clear' | 'issue' | 'unsure', note: string) => void; onCancel: () => void; saving: boolean; error: string }) {
  const [choice, setChoice] = useState<'clear' | 'issue' | 'unsure' | null>(null)
  const [note, setNote] = useState('')
  return (
    <div className="player-modal-scrim">
      <section className="player-observation" role="dialog" aria-modal="true" aria-labelledby="observation-title">
        <div className="observation-mark"><Eye size={19} /></div>
        <div className="eyebrow">YOUR OBSERVATION</div>
        <h2 id="observation-title">What did you notice?</h2>
        <p>This is your note. The browser did not inspect the display.</p>
        <div className="observation-choices">
          <button className={`observation-choice ${choice === 'clear' ? 'is-selected' : ''}`} onClick={() => setChoice('clear')}>
            <span className="choice-symbol choice-symbol-clear">✓</span><span>No issue noticed</span>
          </button>
          <button className={`observation-choice ${choice === 'issue' ? 'is-selected' : ''}`} onClick={() => setChoice('issue')}>
            <span className="choice-symbol choice-symbol-issue">!</span><span>I noticed something</span>
          </button>
          <button className={`observation-choice ${choice === 'unsure' ? 'is-selected' : ''}`} onClick={() => setChoice('unsure')}>
            <span className="choice-symbol choice-symbol-unsure">?</span><span>Not sure</span>
          </button>
        </div>
        {choice === 'issue' && (
          <label className="field-label observation-note-label">
            Add a note <span className="optional-label">Optional</span>
            <textarea maxLength={500} rows={3} value={note} onChange={(event) => setNote(event.target.value)} placeholder="What did you see? Keep it brief." />
          </label>
        )}
        {error && <div className="inline-error" role="alert">{error}</div>}
        <div className="button-row observation-actions">
          <button className="button button-primary" disabled={!choice || saving} onClick={() => choice && onSave(choice, note)}>{saving ? 'Saving locally…' : 'Save result'} <ArrowRight size={16} /></button>
          <button className="button button-ghost" onClick={onCancel}>Keep testing</button>
        </div>
        <span className="observation-local"><ShieldCheck size={13} /> Saved only on this device</span>
      </section>
    </div>
  )
}

export function DisplayPlayer() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const guided = searchParams.get('mode') === 'guided'
  const fullCheck = searchParams.get('flow') === 'full'
  const testId = searchParams.get('test') || 'solid-colors'
  const slides = useMemo(() => guided ? GUIDED_SLIDES : slidesForTest(testId), [guided, testId])
  const [index, setIndex] = useState(0)
  const [showControls, setShowControls] = useState(true)
  const [showHelp, setShowHelp] = useState(false)
  const [showObservation, setShowObservation] = useState(false)
  const [showExitConfirm, setShowExitConfirm] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement))
  const [inlineNotice, setInlineNotice] = useState(() => searchParams.get('fullscreen') === 'inline'
    ? 'Fullscreen was denied or is unavailable. This check is running inline; use the fullscreen control to try again.'
    : '')
  const [zoom, setZoom] = useState(1)
  const [paused, setPaused] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const playerRef = useRef<HTMLDivElement>(null)
  const startedAt = useRef(new Date().toISOString())
  const controlsTimer = useRef<number | undefined>(undefined)
  const lastWasFullscreen = useRef(Boolean(document.fullscreenElement))
  const activeSlide: DisplaySlide = slides[Math.min(index, Math.max(slides.length - 1, 0))] ?? DISPLAY_SLIDES[0]!
  const viewedSlides = useRef(new Set<string>())

  useEffect(() => {
    viewedSlides.current.add(activeSlide.id)
  }, [activeSlide.id])

  useEffect(() => {
    const onFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement)
      setIsFullscreen(active)
      if (!active && lastWasFullscreen.current) {
        setShowControls(true)
        setInlineNotice('Fullscreen ended. The check is still running inline; use the fullscreen control to return.')
      }
      lastWasFullscreen.current = active
    }
    document.addEventListener('fullscreenchange', onFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange)
  }, [])

  useEffect(() => {
    if (!showControls || showHelp || showObservation || showExitConfirm) return
    window.clearTimeout(controlsTimer.current)
    controlsTimer.current = window.setTimeout(() => setShowControls(false), 4200)
    return () => window.clearTimeout(controlsTimer.current)
  }, [showControls, showHelp, showObservation, showExitConfirm, index])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (showHelp) { setShowHelp(false); return }
        if (showObservation) return
        setShowExitConfirm(true)
      }
      if (event.key === 'ArrowRight') { setIndex((value) => Math.min(slides.length - 1, value + 1)); setShowControls(true) }
      if (event.key === 'ArrowLeft') { setIndex((value) => Math.max(0, value - 1)); setShowControls(true) }
      if (event.key === ' ' && activeSlide.kind === 'motion') { event.preventDefault(); setPaused((value) => !value) }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeSlide.kind, showHelp, showObservation, slides.length])

  useEffect(() => {
    let sentinel: { release: () => Promise<void> } | undefined
    let disposed = false
    const wakeLockNavigator = navigator as Navigator & { wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> } }
    const requestLock = async () => {
      if (!wakeLockNavigator.wakeLock || document.visibilityState !== 'visible' || sentinel) return
      try {
        const lock = await wakeLockNavigator.wakeLock.request('screen')
        if (disposed) await lock.release()
        else sentinel = lock
      } catch {
        // Wake Lock is an optional convenience; the test remains usable without it.
      }
    }
    const releaseLock = async () => {
      const lock = sentinel
      sentinel = undefined
      if (lock) await lock.release().catch(() => undefined)
    }
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') void requestLock()
      else void releaseLock()
    }
    const onPageHide = () => { void releaseLock() }
    const onPageShow = () => { if (document.visibilityState === 'visible') void requestLock() }
    void requestLock()
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('pagehide', onPageHide)
    window.addEventListener('pageshow', onPageShow)
    return () => {
      disposed = true
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('pagehide', onPageHide)
      window.removeEventListener('pageshow', onPageShow)
      void releaseLock()
    }
  }, [])

  useEffect(() => () => {
    if (document.fullscreenElement && document.exitFullscreen) void document.exitFullscreen().catch(() => undefined)
  }, [])

  const revealControls = () => {
    if (!showControls) setShowControls(true)
  }

  const requestPlayerFullscreen = async () => {
    const player = playerRef.current
    if (!player?.requestFullscreen) {
      setShowControls(true)
      setInlineNotice('Fullscreen is unavailable in this browser. The display check remains usable inline.')
      return
    }
    try {
      await player.requestFullscreen()
      setIsFullscreen(true)
      lastWasFullscreen.current = true
      setInlineNotice('')
      setShowControls(true)
    } catch {
      setIsFullscreen(false)
      setShowControls(true)
      setInlineNotice('Fullscreen was denied. The display check remains usable inline; you can try again from the fullscreen control.')
    }
  }

  const leavePlayerFullscreen = async (showNotice = true) => {
    if (!document.fullscreenElement || !document.exitFullscreen) {
      setIsFullscreen(false)
      lastWasFullscreen.current = false
      return
    }
    try {
      await document.exitFullscreen()
      setIsFullscreen(false)
      lastWasFullscreen.current = false
      setShowControls(true)
      if (showNotice) setInlineNotice('The display check continues inline. Use Enter fullscreen to return.')
    } catch {
      setInlineNotice('The browser could not leave fullscreen. Use Escape or the browser’s fullscreen control to return to the check.')
    }
  }

  const togglePlayerFullscreen = () => {
    if (isFullscreen) void leavePlayerFullscreen()
    else void requestPlayerFullscreen()
  }

  const moveSlide = (direction: -1 | 1) => {
    setIndex((value) => Math.max(0, Math.min(slides.length - 1, value + direction)))
    setShowControls(true)
  }

  const exitPlayer = async () => {
    await leavePlayerFullscreen(false)
    navigate(fullCheck ? '/tests/full' : '/tests/display')
  }

  const saveObservation = async (choice: 'clear' | 'issue' | 'unsure', note: string) => {
    setSaving(true)
    setSaveError('')
    const status = choice === 'clear' ? 'passed' : choice === 'issue' ? 'attention' : 'inconclusive'
    const observationText = choice === 'clear'
      ? 'User reported no visible issue.'
      : choice === 'issue'
        ? `User reported noticing something.${note.trim() ? ` Note: ${note.trim()}` : ''}`
        : 'User was not sure whether anything looked unusual.'
    const title = guided ? 'Display check' : patternName(testId)
    const recordedAt = new Date().toISOString()
    const renderedPatterns = slides.filter((slide) => viewedSlides.current.has(slide.id)).map((slide) => slide.label)
    const result = createResult({
      testId: guided ? 'display.guided' : `display.${testId}`,
      title,
      category: 'display',
      status,
      startedAt: startedAt.current,
      observations: [
        { source: 'browser', text: `Pattern output shown by the app in this session: ${renderedPatterns.join(', ') || activeSlide.label}. This confirms browser-rendered content only; the browser did not inspect the physical panel.`, recordedAt },
        { source: 'user', text: observationText, recordedAt },
      ],

      limitations: [activeSlide.limitation, 'Visual screen condition is reported by the user; the browser does not diagnose panel defects.'],
    })
    try {
      const report = createReport([result], fullCheck ? 'Full check · in progress' : undefined)
      await saveReport(report)
      await leavePlayerFullscreen(false)
      if (fullCheck) {
        navigate(`/tests/touch/grid?flow=full&report=${encodeURIComponent(report.id)}`)
        return
      }
      navigate(`/reports/${report.id}`)
    } catch {
      setSaving(false)
      setSaveError('The report could not be saved in this browser. You can retry or keep testing.')
    }
  }

  return (
    <div className="display-player" ref={playerRef} onClick={revealControls}>
      <div className="player-pattern-stage" key={activeSlide.id}>
        <PatternView slide={activeSlide} zoom={zoom} paused={paused} />
      </div>

      <div className={`player-top-controls ${showControls ? 'controls-visible' : 'controls-hidden'}`}>
        <div className="player-session-label">
          <div className="player-mark"><span /><span /><span /><span /></div>
          <div><span>TESTMYDEVICE</span><small>{fullCheck ? 'FULL CHECK · SCREEN' : guided ? 'GUIDED DISPLAY' : 'DISPLAY CHECK'}</small></div>
        </div>
        <div className="player-pattern-pill" aria-label={`Current pattern: ${activeSlide.label}`}><b>{activeSlide.label}</b></div>
        <button className="player-fullscreen" type="button" onClick={(event) => { event.stopPropagation(); togglePlayerFullscreen() }} aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'} title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}>{isFullscreen ? <Minimize size={17} /> : <Expand size={17} />}<span>{isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}</span></button>
        <button className="player-exit" onClick={(event) => { event.stopPropagation(); setShowExitConfirm(true) }} aria-label="Exit display test"><X size={17} /><span>Exit</span></button>
      </div>

      {inlineNotice && !isFullscreen && showControls && (
        <div className="inline-mode-notice" role="status"><Expand size={14} /><span>{inlineNotice}</span></div>
      )}

      <div className={`player-bottom-controls ${showControls ? 'controls-visible' : 'controls-hidden'}`} onClick={(event) => event.stopPropagation()}>
        <button className="player-tool" onClick={() => setShowHelp(true)}><CircleHelp size={16} /><span>Instructions</span></button>
        <div className="player-navigation">
          <button className="player-round-button" onClick={() => moveSlide(-1)} disabled={index === 0} aria-label="Previous pattern"><ChevronLeft size={19} /></button>
          <div className="player-progress" role="progressbar" aria-label="Pattern sequence" aria-valuemin={1} aria-valuemax={slides.length} aria-valuenow={index + 1}><div style={{ width: `${((index + 1) / slides.length) * 100}%` }} /></div>
          {(activeSlide.kind === 'pixel-grid' || activeSlide.kind === 'checkerboard') && <button className="player-round-button player-zoom" onClick={() => setZoom((value) => Math.max(0.6, value - 0.2))} aria-label="Zoom out"><ZoomOut size={16} /></button>}
          {(activeSlide.kind === 'pixel-grid' || activeSlide.kind === 'checkerboard') && <button className="player-round-button player-zoom" onClick={() => setZoom((value) => Math.min(2, value + 0.2))} aria-label="Zoom in"><ZoomIn size={16} /></button>}
          {activeSlide.kind === 'motion' && <button className="player-round-button" onClick={() => setPaused((value) => !value)} aria-label={paused ? 'Resume motion' : 'Pause motion'}>{paused ? <Play size={16} /> : <Pause size={16} />}</button>}
          {index < slides.length - 1 ? (
            <button className="player-round-button" onClick={() => moveSlide(1)} aria-label="Next pattern"><ChevronRight size={19} /></button>
          ) : (
            <button className="player-finish-button" onClick={() => { setShowObservation(true); setShowControls(true) }}>Finish check <Check size={16} /></button>
          )}
        </div>
        <button className="player-tool player-brightness" onClick={() => setShowHelp(true)}><Sun size={16} /><span>Adjust brightness manually</span></button>
      </div>

      {!showControls && <button className="player-show-controls" onClick={(event) => { event.stopPropagation(); setShowControls(true) }}>Tap for controls <span>↗</span></button>}

      {showHelp && (
        <div className="player-modal-scrim" onClick={(event) => { if (event.target === event.currentTarget) setShowHelp(false) }}>
          <section className="player-help-panel" role="dialog" aria-modal="true" aria-labelledby="player-help-title">
            <button className="modal-close" onClick={() => setShowHelp(false)} aria-label="Close instructions"><X size={18} /></button>
            <div className="eyebrow">DISPLAY CHECK</div>
            <h2 id="player-help-title">{activeSlide.label}</h2>
            <p>{activeSlide.limitation}</p>
            <div className="help-tip"><Sun size={16} /><span>Set brightness on the phone itself. Keep it comfortable; the browser can’t control your screen brightness.</span></div>
            <button className="button button-primary" onClick={() => setShowHelp(false)}>Back to pattern</button>
          </section>
        </div>
      )}

      {showExitConfirm && (
        <div className="player-modal-scrim">
          <section className="player-help-panel exit-panel" role="dialog" aria-modal="true" aria-labelledby="exit-title">
            <div className="exit-icon"><X size={18} /></div>
            <div className="eyebrow">END SESSION</div>
            <h2 id="exit-title">Leave this check?</h2>
            <p>Your current session hasn’t been saved. You can return to the lab or finish the patterns first.</p>
            <div className="button-row">
              <button className="button button-primary" onClick={() => void exitPlayer()}>Leave check</button>
              <button className="button button-ghost" onClick={() => setShowExitConfirm(false)}>Keep testing</button>
            </div>
          </section>
        </div>
      )}

      {showObservation && <PlayerObservation onSave={saveObservation} onCancel={() => setShowObservation(false)} saving={saving} error={saveError} />}
    </div>
  )
}
