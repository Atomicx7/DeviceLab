import { useEffect, useRef, useState } from 'react'
import { Info, Mic, MicOff, ShieldCheck, Waves } from 'lucide-react'
import { clamp, dbfsFromRms, soundSignalCue } from './measurements'

interface AudioRuntime {
  stream: MediaStream
  context: AudioContext
  analyser: AnalyserNode
  frameId: number
}

function microphoneErrorMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'Microphone access was denied or blocked. Check this site’s browser permission and try again.'
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') return 'No microphone is available to this browser.'
  if (name === 'NotReadableError' || name === 'TrackStartError') return 'The microphone is busy or could not be opened.'
  if (error instanceof Error && error.message) return error.message
  return 'The microphone could not be started in this browser.'
}

function formatDbfs(value: number): string {
  return `${value.toFixed(0).replace('-', '−')} dBFS`
}

export function SoundMeterPanel() {
  const [status, setStatus] = useState<'idle' | 'starting' | 'running' | 'error'>('idle')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [dbfs, setDbfs] = useState(-100)
  const [history, setHistory] = useState<number[]>([])
  const runtimeRef = useRef<AudioRuntime | null>(null)
  const pendingStreamRef = useRef<MediaStream | null>(null)
  const pendingContextRef = useRef<AudioContext | null>(null)
  const generationRef = useRef(0)
  const captureActiveRef = useRef(false)
  const mountedRef = useRef(false)

  function closeAudioContext(context: AudioContext | null) {
    if (context && context.state !== 'closed') void context.close().catch(() => undefined)
  }

  function stopRuntime() {
    const runtime = runtimeRef.current
    runtimeRef.current = null
    if (!runtime) return
    window.cancelAnimationFrame(runtime.frameId)
    runtime.stream.getTracks().forEach((track) => track.stop())
    closeAudioContext(runtime.context)
  }

  function cancelPendingStart() {
    generationRef.current += 1
    const stream = pendingStreamRef.current
    pendingStreamRef.current = null
    stream?.getTracks().forEach((track) => track.stop())
    const context = pendingContextRef.current
    pendingContextRef.current = null
    closeAudioContext(context)
  }

  function stopMicrophone(hidden = false) {
    captureActiveRef.current = false
    cancelPendingStart()
    stopRuntime()
    setStatus('idle')
    setError('')
    setDbfs(-100)
    setHistory([])
    setNotice(hidden ? 'Mic stopped when the page was hidden.' : '')
  }

  useEffect(() => {
    mountedRef.current = true
    const stopCapture = () => {
      if (!captureActiveRef.current) return
      captureActiveRef.current = false
      cancelPendingStart()
      stopRuntime()
      setStatus('idle')
      setDbfs(-100)
      setHistory([])
      setNotice('Mic stopped when the page was hidden.')
    }
    const stopWhenHidden = () => { if (document.hidden) stopCapture() }
    document.addEventListener('visibilitychange', stopWhenHidden)
    window.addEventListener('pagehide', stopCapture)
    return () => {
      mountedRef.current = false
      document.removeEventListener('visibilitychange', stopWhenHidden)
      window.removeEventListener('pagehide', stopCapture)
      captureActiveRef.current = false
      cancelPendingStart()
      stopRuntime()
    }
  }, [])

  async function startMicrophone() {
    const attempt = ++generationRef.current
    captureActiveRef.current = true
    setError('')
    setNotice('')
    setDbfs(-100)
    setHistory([])
    setStatus('starting')

    if (!window.isSecureContext) {
      captureActiveRef.current = false
      setStatus('error')
      setError('Microphone access requires a secure page (HTTPS or localhost).')
      return
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext) {
      captureActiveRef.current = false
      setStatus('error')
      setError('Live microphone analysis is not available in this browser.')
      return
    }

    let stream: MediaStream | null = null
    let context: AudioContext | null = null
    const isCurrent = () => mountedRef.current && generationRef.current === attempt && !document.hidden
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      if (!isCurrent()) {
        stream.getTracks().forEach((track) => track.stop())
        if (pendingStreamRef.current === stream) pendingStreamRef.current = null
        if (mountedRef.current && generationRef.current === attempt) {
          captureActiveRef.current = false
          setStatus('idle')
          setNotice('Microphone was not started because this page is hidden.')
        }
        return
      }
      pendingStreamRef.current = stream
      context = new window.AudioContext()
      pendingContextRef.current = context
      await context.resume()
      if (!isCurrent()) {
        stream.getTracks().forEach((track) => track.stop())
        if (pendingStreamRef.current === stream) pendingStreamRef.current = null
        if (pendingContextRef.current === context) pendingContextRef.current = null
        closeAudioContext(context)
        if (mountedRef.current && generationRef.current === attempt) {
          captureActiveRef.current = false
          setStatus('idle')
          setNotice('Microphone was not started because this page is hidden.')
        }
        return
      }

      const source = context.createMediaStreamSource(stream)
      const analyser = context.createAnalyser()
      analyser.fftSize = 2048
      analyser.smoothingTimeConstant = 0.35
      source.connect(analyser)
      const runtime: AudioRuntime = { stream, context, analyser, frameId: 0 }
      runtimeRef.current = runtime
      pendingStreamRef.current = null
      pendingContextRef.current = null
      stream = null
      context = null
      setStatus('running')
      setNotice('')

      const samples = new Float32Array(analyser.fftSize)
      let lastUiUpdate = 0
      const update = (timestamp: number) => {
        if (runtimeRef.current?.analyser !== analyser) return
        analyser.getFloatTimeDomainData(samples)
        let squareSum = 0
        for (const sample of samples) squareSum += sample * sample
        const level = dbfsFromRms(Math.sqrt(squareSum / samples.length))
        if (timestamp - lastUiUpdate >= 110) {
          lastUiUpdate = timestamp
          setDbfs(level)
          setHistory((previous) => [...previous.slice(-35), clamp((level + 72) / 55, 0, 1)])
        }
        runtime.frameId = window.requestAnimationFrame(update)
      }
      runtime.frameId = window.requestAnimationFrame(update)
    } catch (caught) {
      stream?.getTracks().forEach((track) => track.stop())
      if (pendingStreamRef.current === stream) pendingStreamRef.current = null
      if (pendingContextRef.current === context) pendingContextRef.current = null
      closeAudioContext(context)
      if (!mountedRef.current || generationRef.current !== attempt) return
      captureActiveRef.current = false
      setStatus('error')
      setError(microphoneErrorMessage(caught))
    }
  }

  const isRunning = status === 'running'
  const cue = soundSignalCue(dbfs)

  return (
    <section className="pocket-panel sound-panel" aria-labelledby="sound-panel-title">
      <div className="pocket-panel-heading sound-panel-heading">
        <div>
          <span className="eyebrow">SOUND</span>
          <h2 id="sound-panel-title">Live sound meter</h2>
          <p>Speak softly, then louder. Watch the level move.</p>
        </div>
        <div className="pocket-panel-action">
          {isRunning ? (
            <button className="button button-outline" type="button" onClick={() => stopMicrophone()}><MicOff size={17} /> Stop mic</button>
          ) : status === 'starting' ? (
            <button className="button button-outline" type="button" onClick={() => stopMicrophone()}><MicOff size={17} /> Cancel request</button>
          ) : (
            <button className="button button-primary" type="button" onClick={() => void startMicrophone()}><Mic size={17} /> Start sound meter</button>
          )}
          {isRunning && <span className="pocket-status is-live">MIC LIVE</span>}
          {status === 'starting' && <span className="pocket-status">STARTING</span>}
          {status === 'error' && <span className="pocket-status is-error">UNAVAILABLE</span>}
        </div>
      </div>

      {error && <p className="pocket-inline-error" role="alert">{error}</p>}
      {notice && <p className="pocket-inline-note" role="status"><ShieldCheck size={15} />{notice}</p>}

      <article className="pocket-metric-card sound-meter-card sound-meter-main">
        <div className="sound-meter-reading-row">
          <span className="pocket-card-kicker"><Waves size={17} /> LIVE INPUT LEVEL</span>
          <output className="sound-meter-readout" aria-label="Microphone level">
            <strong>{isRunning ? formatDbfs(dbfs) : '— dBFS'}</strong>
            {isRunning && <span>{cue}</span>}
          </output>
        </div>
        <div className={`sound-meter-bars ${isRunning ? 'is-active' : ''}`} role="img" aria-label={isRunning ? `Live microphone input: ${formatDbfs(dbfs)}, ${cue}` : 'Microphone meter is off'}>
          {(history.length ? history : Array.from({ length: 36 }, () => 0)).map((value, index) => (
            <i key={index} style={{ height: `${Math.max(4, value * 100)}%` }} />
          ))}
        </div>
        <div className="sound-meter-scale"><span>QUIETER INPUT</span><span>STRONGER INPUT</span></div>
      </article>

      <div className="sound-meter-explainer">
        <p><Info size={16} /><span><strong>Relative signal only.</strong> dBFS is not calibrated dB SPL or perceived loudness.</span></p>
        <p><ShieldCheck size={16} /><span>Audio is analyzed live, not recorded. Stop ends capture.</span></p>
      </div>
    </section>
  )
}
