// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { App } from '../../app/App'
import { createInspectionSession } from '../../core/inspectionSessions'
import { getReport } from '../../core/storage'

vi.mock('../pocket/sensorApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../pocket/sensorApi')>()
  return { ...actual, hasMotionEvent: () => false }
})

const REPORTS_KEY = 'testmydevice.reports.v1'

describe('browser-assisted device checks', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn()
    window.history.pushState({}, '', '/')
    window.localStorage.clear()
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('does not request microphone or camera access on entry to device tests', async () => {
    const mediaDevicesDescriptor = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')
    const getUserMedia = vi.fn()
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } })
    try {
      window.history.pushState({}, '', '/tests/device/speaker')
      render(<App />)
      expect(await screen.findByRole('heading', { name: 'Speaker output' })).toBeTruthy()
      expect(getUserMedia).not.toHaveBeenCalled()
      expect(screen.getByRole('button', { name: 'Play speaker test' })).toBeTruthy()
    } finally {
      if (mediaDevicesDescriptor) Object.defineProperty(navigator, 'mediaDevices', mediaDevicesDescriptor)
      else Reflect.deleteProperty(navigator, 'mediaDevices')
    }
  })

  it('generates a short tone sequence only after the user starts the speaker test', async () => {
    const audioContextDescriptor = Object.getOwnPropertyDescriptor(window, 'AudioContext')
    const oscillators: Array<{ frequency: { setValueAtTime: ReturnType<typeof vi.fn> }; start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }> = []
    const param = () => ({
      setValueAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    })
    class FakeAudioContext {
      state = 'running'
      currentTime = 1
      destination = {}
      resume = vi.fn().mockResolvedValue(undefined)
      close = vi.fn().mockResolvedValue(undefined)
      createOscillator = vi.fn(() => {
        const oscillator = { frequency: { setValueAtTime: vi.fn() }, start: vi.fn(), stop: vi.fn(), connect: vi.fn(), type: 'sine' }
        oscillators.push(oscillator)
        return oscillator
      })
      createGain = vi.fn(() => ({ gain: param(), connect: vi.fn() }))
    }
    Object.defineProperty(window, 'AudioContext', { configurable: true, value: FakeAudioContext })

    try {
      window.history.pushState({}, '', '/tests/device/speaker')
      render(<App />)
      await screen.findByRole('heading', { name: 'Speaker output' })
      vi.useFakeTimers()
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Play speaker test' }))
        await Promise.resolve()
      })
      expect(oscillators).toHaveLength(3)
      expect(oscillators.map((oscillator) => oscillator.frequency.setValueAtTime.mock.calls[0]?.[0])).toEqual([220, 440, 880])
      expect(screen.queryByRole('heading', { name: 'What did you notice?' })).toBeNull()

      await act(async () => { vi.advanceTimersByTime(1650) })
      vi.useRealTimers()
      expect(screen.getByRole('heading', { name: 'What did you notice?' })).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: 'Worked as expected' }))
      fireEvent.click(screen.getByRole('button', { name: 'Save result' }))
      expect(await screen.findByRole('heading', { level: 1, name: 'Speaker output' })).toBeTruthy()
      const saved = JSON.parse(window.localStorage.getItem(REPORTS_KEY) ?? '[]') as Array<{ results: Array<{ testId: string; status: string; evidenceSummary?: string }> }>
      expect(saved[0]?.results[0]?.testId).toBe('device.speaker')
      expect(saved[0]?.results[0]?.status).toBe('passed')
      expect(saved[0]?.results[0]?.evidenceSummary).toContain('generated three brief sine-wave tones')
    } finally {
      if (audioContextDescriptor) Object.defineProperty(window, 'AudioContext', audioContextDescriptor)
      else Reflect.deleteProperty(window, 'AudioContext')
    }
  })

  it('adds a user-confirmed vibration result to an in-progress inspection', async () => {
    const vibrationDescriptor = Object.getOwnPropertyDescriptor(navigator, 'vibrate')
    const vibrate = vi.fn().mockReturnValue(true)
    const session = await createInspectionSession('Pre-purchase check', 'Testing speaker and haptics')
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: vibrate })

    try {
      window.history.pushState({}, '', `/tests/device/vibration?session=${encodeURIComponent(session.id)}`)
      render(<App />)
      expect(await screen.findByRole('heading', { name: 'Vibration / haptics' })).toBeTruthy()
      expect(vibrate).not.toHaveBeenCalled()
      fireEvent.click(screen.getByRole('button', { name: 'Single pulse' }))
      expect(vibrate).toHaveBeenCalledWith([90])
      fireEvent.click(screen.getByRole('button', { name: 'Worked as expected' }))
      fireEvent.click(screen.getByRole('button', { name: 'Save result' }))
      expect(await screen.findByRole('heading', { name: 'Device tests' })).toBeTruthy()
      await waitFor(() => expect(screen.getByText(/1 result saved/)).toBeTruthy())
      const saved = await getReport(session.id)
      expect(saved?.results).toHaveLength(1)
      expect(saved?.results[0]?.testId).toBe('device.vibration')
      expect(saved?.results[0]?.status).toBe('passed')
      expect(saved?.results[0]?.measurements?.patternAccepted).toBe(true)
      expect(saved?.results[0]?.limitations.some((item) => item.includes('cannot verify'))).toBe(true)
    } finally {
      if (vibrationDescriptor) Object.defineProperty(navigator, 'vibrate', vibrationDescriptor)
      else Reflect.deleteProperty(navigator, 'vibrate')
    }
  })

  it('saves the live microphone level separately from the user impression, never raw audio', async () => {
    const mediaDevicesDescriptor = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    const audioContextDescriptor = Object.getOwnPropertyDescriptor(window, 'AudioContext')
    const requestAnimationFrameDescriptor = Object.getOwnPropertyDescriptor(window, 'requestAnimationFrame')
    const cancelAnimationFrameDescriptor = Object.getOwnPropertyDescriptor(window, 'cancelAnimationFrame')
    let frameCallback: FrameRequestCallback | undefined
    const requestAnimationFrame = vi.fn((callback: FrameRequestCallback) => { frameCallback = callback; return 42 })
    const cancelAnimationFrame = vi.fn()
    const track = { stop: vi.fn() }
    const stream = { getTracks: () => [track] } as unknown as MediaStream
    const getUserMedia = vi.fn().mockResolvedValue(stream)
    const analyser = {
      fftSize: 2048,
      smoothingTimeConstant: 0,
      getFloatTimeDomainData: vi.fn((samples: Float32Array) => samples.fill(0.25)),
    }
    class FakeAudioContext {
      state: AudioContextState = 'running'
      resume = vi.fn().mockResolvedValue(undefined)
      close = vi.fn(async () => { this.state = 'closed' })
      createMediaStreamSource = vi.fn(() => ({ connect: vi.fn() }))
      createAnalyser = vi.fn(() => analyser)
    }
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
    Object.defineProperty(window, 'AudioContext', { configurable: true, value: FakeAudioContext })
    Object.defineProperty(window, 'requestAnimationFrame', { configurable: true, value: requestAnimationFrame })
    Object.defineProperty(window, 'cancelAnimationFrame', { configurable: true, value: cancelAnimationFrame })

    try {
      window.history.pushState({}, '', '/tests/device/microphone')
      render(<App />)
      expect(await screen.findByRole('heading', { name: 'Microphone input' })).toBeTruthy()
      expect(getUserMedia).not.toHaveBeenCalled()
      fireEvent.click(screen.getByRole('button', { name: 'Start microphone check' }))
      expect(await screen.findByText('MIC LIVE')).toBeTruthy()
      expect(getUserMedia).toHaveBeenCalledWith({ audio: true, video: false })
      act(() => { frameCallback?.(1000) })
      fireEvent.click(screen.getByRole('button', { name: /stop & review/i }))
      expect(await screen.findByRole('heading', { name: 'What did you notice?' })).toBeTruthy()
      expect(track.stop).toHaveBeenCalledTimes(1)
      fireEvent.click(screen.getByRole('button', { name: 'Worked as expected' }))
      fireEvent.click(screen.getByRole('button', { name: 'Save result' }))
      await screen.findByRole('heading', { name: 'Microphone input' })
      const saved = JSON.parse(window.localStorage.getItem(REPORTS_KEY) ?? '[]') as Array<{ results: Array<{ testId: string; status: string; evidenceSummary?: string; measurements?: Record<string, unknown>; observations: Array<{ source: string; text: string }> }> }>
      expect(saved[0]?.results[0]?.testId).toBe('device.microphone')
      expect(saved[0]?.results[0]?.status).toBe('passed')
      expect(saved[0]?.results[0]?.evidenceSummary).toContain('peak relative input')
      expect(saved[0]?.results[0]?.measurements?.peakInputDbfs).toBe(-12)
      expect(saved[0]?.results[0]?.observations.some((observation) => observation.source === 'browser' && observation.text.includes('No audio samples or recording were saved'))).toBe(true)
      expect(saved[0]?.results[0]?.observations.some((observation) => observation.source === 'user' && observation.text.includes('worked as expected'))).toBe(true)
      expect(JSON.stringify(saved[0]?.results[0])).not.toContain('0.25')
    } finally {
      if (mediaDevicesDescriptor) Object.defineProperty(navigator, 'mediaDevices', mediaDevicesDescriptor)
      else Reflect.deleteProperty(navigator, 'mediaDevices')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
      if (audioContextDescriptor) Object.defineProperty(window, 'AudioContext', audioContextDescriptor)
      else Reflect.deleteProperty(window, 'AudioContext')
      if (requestAnimationFrameDescriptor) Object.defineProperty(window, 'requestAnimationFrame', requestAnimationFrameDescriptor)
      else Reflect.deleteProperty(window, 'requestAnimationFrame')
      if (cancelAnimationFrameDescriptor) Object.defineProperty(window, 'cancelAnimationFrame', cancelAnimationFrameDescriptor)
      else Reflect.deleteProperty(window, 'cancelAnimationFrame')
    }
  })

  it('records a denied microphone request as permission-denied without recording audio', async () => {
    const mediaDevicesDescriptor = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    const audioContextDescriptor = Object.getOwnPropertyDescriptor(window, 'AudioContext')
    const getUserMedia = vi.fn().mockRejectedValue(new DOMException('Permission denied', 'NotAllowedError'))
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
    Object.defineProperty(window, 'AudioContext', { configurable: true, value: class FakeAudioContext {} })

    try {
      window.history.pushState({}, '', '/tests/device/microphone')
      render(<App />)
      expect(await screen.findByRole('heading', { name: 'Microphone input' })).toBeTruthy()
      expect(getUserMedia).not.toHaveBeenCalled()
      fireEvent.click(screen.getByRole('button', { name: 'Start microphone check' }))
      expect((await screen.findByRole('alert')).textContent).toMatch(/microphone permission was denied/i)
      fireEvent.click(screen.getByRole('button', { name: 'Save permission-denied result' }))
      await screen.findByRole('heading', { name: 'Microphone input' })
      const saved = JSON.parse(window.localStorage.getItem(REPORTS_KEY) ?? '[]') as Array<{ results: Array<{ testId: string; status: string; evidenceStatus?: string; measurements?: Record<string, unknown>; observations: Array<{ source: string; text: string }> }> }>
      expect(saved[0]?.results[0]?.testId).toBe('device.microphone')
      expect(saved[0]?.results[0]?.status).toBe('permission_denied')
      expect(saved[0]?.results[0]?.evidenceStatus).toBe('permission_denied')
      expect(saved[0]?.results[0]?.measurements).toBeUndefined()
      expect(saved[0]?.results[0]?.observations.every((observation) => observation.source === 'browser')).toBe(true)
    } finally {
      if (mediaDevicesDescriptor) Object.defineProperty(navigator, 'mediaDevices', mediaDevicesDescriptor)
      else Reflect.deleteProperty(navigator, 'mediaDevices')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
      if (audioContextDescriptor) Object.defineProperty(window, 'AudioContext', audioContextDescriptor)
      else Reflect.deleteProperty(window, 'AudioContext')
    }
  })

  it('saves an unsupported sensor check as unsupported, not as a device failure', async () => {
    const originalSensorDescriptors = ['PressureSensor', 'Magnetometer', 'AmbientLightSensor'].map((name) => ({
      name,
      descriptor: Object.getOwnPropertyDescriptor(window, name),
    }))
    for (const { name } of originalSensorDescriptors) Reflect.deleteProperty(window, name)

    try {
      window.history.pushState({}, '', '/tests/device/sensors')
      render(<App />)
      expect(await screen.findByRole('heading', { name: 'Motion & sensor readings' })).toBeTruthy()
      fireEvent.click(await screen.findByRole('button', { name: 'Save unsupported result' }))
      expect(await screen.findByRole('heading', { level: 1, name: 'Motion & sensor readings' })).toBeTruthy()
      const saved = JSON.parse(window.localStorage.getItem(REPORTS_KEY) ?? '[]') as Array<{ results: Array<{ status: string; evidenceStatus?: string; observations: Array<{ source: string; text: string }> }> }>
      expect(saved[0]?.results[0]?.status).toBe('unsupported')
      expect(saved[0]?.results[0]?.evidenceStatus).toBe('not_applicable')
      expect(saved[0]?.results[0]?.observations.some((observation) => observation.source === 'browser' && observation.text.includes('No supported sensor API'))).toBe(true)
      expect(saved[0]?.results[0]?.observations.every((observation) => observation.source === 'browser')).toBe(true)
    } finally {
      for (const { name, descriptor } of originalSensorDescriptors) {
        if (descriptor) Object.defineProperty(window, name, descriptor)
        else Reflect.deleteProperty(window, name)
      }
    }
  })

  it('records only browser-reported sensor values and the user impression in an inspection', async () => {
    const sensorDescriptor = Object.getOwnPropertyDescriptor(window, 'Magnetometer')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    let sensor: EventTarget & { x: number; y: number; z: number; start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> } | undefined
    class FakeMagnetometer extends EventTarget {
      x = 3
      y = 4
      z = 0
      start = vi.fn()
      stop = vi.fn()
      constructor() {
        super()
        sensor = this
      }
    }
    Object.defineProperty(window, 'Magnetometer', { configurable: true, value: FakeMagnetometer })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
    const session = await createInspectionSession('Sensor check', '')

    try {
      window.history.pushState({}, '', `/tests/device/sensors?session=${encodeURIComponent(session.id)}`)
      render(<App />)
      expect(await screen.findByRole('heading', { name: 'Motion & sensor readings' })).toBeTruthy()
      expect(screen.getByRole('button', { name: 'Start sensor check' })).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: 'Start sensor check' }))
      expect(sensor?.start).toHaveBeenCalledTimes(1)
      act(() => { sensor?.dispatchEvent(new Event('reading')) })
      expect(screen.getByText('5.0 µT')).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: 'Stop & review sensors' }))
      expect(await screen.findByRole('heading', { name: 'What did you notice?' })).toBeTruthy()
      expect(sensor?.stop).toHaveBeenCalledTimes(1)
      fireEvent.click(screen.getByRole('button', { name: 'Something seemed off' }))
      fireEvent.click(screen.getByRole('button', { name: 'Save result' }))
      expect(await screen.findByRole('heading', { name: 'Device tests' })).toBeTruthy()
      const saved = await getReport(session.id)
      expect(saved?.results[0]?.testId).toBe('device.sensors')
      expect(saved?.results[0]?.status).toBe('attention')
      expect(saved?.results[0]?.evidenceStatus).toBe('complete')
      expect(saved?.results[0]?.observations.some((observation) => observation.source === 'browser' && observation.text.includes('magnetic field magnitude: 5.0 µT'))).toBe(true)
      expect(saved?.results[0]?.observations.some((observation) => observation.source === 'user' && observation.text.includes('something seemed off'))).toBe(true)
    } finally {
      if (sensorDescriptor) Object.defineProperty(window, 'Magnetometer', sensorDescriptor)
      else Reflect.deleteProperty(window, 'Magnetometer')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
    }
  })

  it('opens and locally stops a camera preview after an explicit tap', async () => {
    const mediaDevicesDescriptor = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    const track = {
      readyState: 'live',
      stop: vi.fn(),
      getSettings: () => ({ facingMode: 'environment', width: 640, height: 480, frameRate: 30 }),
    }
    const stream = { getTracks: () => [track], getVideoTracks: () => [track] } as unknown as MediaStream
    const getUserMedia = vi.fn().mockResolvedValue(stream)
    const playSpy = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
    const pauseSpy = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined)
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })

    try {
      window.history.pushState({}, '', '/tests/device/camera')
      render(<App />)
      expect(await screen.findByRole('heading', { name: 'Camera preview' })).toBeTruthy()
      expect(getUserMedia).not.toHaveBeenCalled()
      fireEvent.click(screen.getByRole('button', { name: 'Start camera preview' }))
      expect(await screen.findByLabelText('Live camera preview')).toBeTruthy()
      expect(getUserMedia).toHaveBeenCalledWith({ audio: false, video: { facingMode: { ideal: 'environment' } } })
      expect(playSpy).toHaveBeenCalledTimes(1)
      fireEvent.click(screen.getByRole('button', { name: 'Stop preview' }))
      expect(track.stop).toHaveBeenCalled()
      fireEvent.click(screen.getByRole('button', { name: 'Worked as expected' }))
      fireEvent.click(screen.getByRole('button', { name: 'Save result' }))
      await screen.findByRole('heading', { name: 'Camera preview' })
      const saved = JSON.parse(window.localStorage.getItem(REPORTS_KEY) ?? '[]') as Array<{ results: Array<{ testId: string; status: string; measurements?: Record<string, unknown>; observations: Array<{ source: string; text: string }> }> }>
      expect(saved[0]?.results[0]?.testId).toBe('device.camera')
      expect(saved[0]?.results[0]?.status).toBe('passed')
      expect(saved[0]?.results[0]?.measurements?.videoWidth).toBe(640)
      expect(saved[0]?.results[0]?.measurements?.videoHeight).toBe(480)
      expect(saved[0]?.results[0]?.observations.some((observation) => observation.source === 'browser' && observation.text.includes('No image or video was recorded'))).toBe(true)
    } finally {
      playSpy.mockRestore()
      pauseSpy.mockRestore()
      if (mediaDevicesDescriptor) Object.defineProperty(navigator, 'mediaDevices', mediaDevicesDescriptor)
      else Reflect.deleteProperty(navigator, 'mediaDevices')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
    }
  })

  it('records camera permission denial distinctly and never as a hardware failure', async () => {
    const mediaDevicesDescriptor = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    const getUserMedia = vi.fn().mockRejectedValue(new DOMException('Permission denied', 'NotAllowedError'))
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })

    try {
      window.history.pushState({}, '', '/tests/device/camera')
      render(<App />)
      expect(await screen.findByRole('heading', { name: 'Camera preview' })).toBeTruthy()
      expect(getUserMedia).not.toHaveBeenCalled()
      fireEvent.click(screen.getByRole('button', { name: 'Start camera preview' }))
      expect((await screen.findByRole('alert')).textContent).toMatch(/permission was denied/i)
      expect(getUserMedia).toHaveBeenCalledWith({ audio: false, video: { facingMode: { ideal: 'environment' } } })
      fireEvent.click(screen.getByRole('button', { name: 'Save permission-denied result' }))
      expect(await screen.findByRole('heading', { name: 'Camera preview' })).toBeTruthy()
      const saved = JSON.parse(window.localStorage.getItem(REPORTS_KEY) ?? '[]') as Array<{ results: Array<{ status: string; evidenceStatus?: string; observations: Array<{ source: string; text: string }> }> }>
      expect(saved[0]?.results[0]?.status).toBe('permission_denied')
      expect(saved[0]?.results[0]?.evidenceStatus).toBe('permission_denied')
      expect(saved[0]?.results[0]?.observations.some((observation) => observation.source === 'browser' && observation.text.includes('permission was denied'))).toBe(true)
      expect(saved[0]?.results[0]?.observations.every((observation) => observation.source === 'browser')).toBe(true)
    } finally {
      if (mediaDevicesDescriptor) Object.defineProperty(navigator, 'mediaDevices', mediaDevicesDescriptor)
      else Reflect.deleteProperty(navigator, 'mediaDevices')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
    }
  })
})
