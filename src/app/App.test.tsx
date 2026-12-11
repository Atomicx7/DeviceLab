// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { App } from './App'
import { playMechanicalClick } from '../core/uiSounds'

vi.mock('../core/uiSounds', () => ({ playMechanicalClick: vi.fn() }))
import { getRegisteredTests } from '../core/registry'
import { createReport, createResult } from '../core/report'

describe('application routes', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn()
    window.history.pushState({}, '', '/')
    window.localStorage.clear()
    vi.mocked(playMechanicalClick).mockClear()
  })

  afterEach(() => cleanup())

  it('opens with clear choices for a full check, an individual test, or a game', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: /what would you like to do/i })).toBeTruthy()
    expect(screen.getByRole('link', { name: /run a full check/i }).getAttribute('href')).toBe('/tests/full')
    expect(screen.getByRole('link', { name: /choose a test/i }).getAttribute('href')).toBe('/tests')
    expect(screen.getByRole('link', { name: /try a game/i }).getAttribute('href')).toBe('/play')
    expect(screen.queryByRole('region', { name: /display pattern sampler/i })).toBeNull()
    expect(screen.queryByRole('img', { name: /test pattern/i })).toBeNull()
    expect(screen.getByRole('link', { name: /device information/i })).toBeTruthy()
    expect(screen.getByRole('heading', { name: /explore your phone/i })).toBeTruthy()
    expect(screen.getByRole('link', { name: /metal detector/i }).getAttribute('href')).toBe('/play?game=metal-detector')
    expect(screen.getByRole('link', { name: /all tools/i }).getAttribute('href')).toBe('/pocket-lab')
    expect(screen.queryByRole('link', { name: 'Open sound meter' })).toBeNull()
  })

  it('lets keyboard-accessible appearance controls change the active theme', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /appearance: system/i }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: /dark/i }))
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('plays a local button sound on website controls and remembers the sound toggle', () => {
    const rendered = render(<App />)
    const appearance = screen.getByRole('button', { name: /appearance: system/i })
    fireEvent.click(appearance)
    expect(playMechanicalClick).toHaveBeenCalledTimes(1)

    const soundToggle = screen.getByRole('menuitemcheckbox', { name: /button sounds/i })
    expect(soundToggle.getAttribute('aria-checked')).toBe('true')
    fireEvent.click(soundToggle)
    expect(playMechanicalClick).toHaveBeenCalledTimes(2)
    expect(soundToggle.getAttribute('aria-checked')).toBe('false')
    expect(window.localStorage.getItem('testmydevice.ui-sounds.v1')).toBe('off')

    rendered.unmount()
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /appearance: system/i }))
    expect(screen.getByRole('menuitemcheckbox', { name: /button sounds/i }).getAttribute('aria-checked')).toBe('false')
    expect(playMechanicalClick).toHaveBeenCalledTimes(2)
  })

  it('keeps website click sounds out of diagnostic test routes', () => {
    window.history.pushState({}, '', '/tests/full')
    render(<App />)
    fireEvent.click(screen.getByRole('link', { name: /start full check/i }))
    expect(playMechanicalClick).not.toHaveBeenCalled()
  })

  it('keeps website click sounds out of Pocket Lab capture screens', () => {
    window.history.pushState({}, '', '/pocket-lab?tool=sound')
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /appearance: system/i }))
    expect(playMechanicalClick).not.toHaveBeenCalled()
  })

  it('suppresses click sounds during the Metal Detector magnetic-field game', () => {
    window.history.pushState({}, '', '/play?game=metal-detector')
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /appearance: system/i }))
    expect(playMechanicalClick).not.toHaveBeenCalled()
  })

  it('keeps the flat mobile navigation available without the old progressive blur', () => {
    render(<App />)
    const mobileNav = screen.getByRole('navigation', { name: /mobile navigation/i })
    expect(within(mobileNav).getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(['/', '/tests', '/play', '/reports'])
    expect(document.querySelector('.bottom-blur')).toBeNull()
  })

  it('opens Pocket Lab tools without requesting microphone or motion access on entry', async () => {
    const mediaDevicesDescriptor = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')
    const motionDescriptor = Object.getOwnPropertyDescriptor(window, 'DeviceMotionEvent')
    const orientationDescriptor = Object.getOwnPropertyDescriptor(window, 'DeviceOrientationEvent')
    const pressureDescriptor = Object.getOwnPropertyDescriptor(window, 'PressureSensor')
    const magnetometerDescriptor = Object.getOwnPropertyDescriptor(window, 'Magnetometer')
    const lightDescriptor = Object.getOwnPropertyDescriptor(window, 'AmbientLightSensor')
    const getUserMedia = vi.fn()
    const requestMotionPermission = vi.fn(() => Promise.resolve('granted'))
    const requestOrientationPermission = vi.fn(() => Promise.resolve('granted'))
    const sensorStart = vi.fn()
    class FakeSensor extends EventTarget {
      start = sensorStart
      stop = vi.fn()
    }
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } })
    Object.defineProperty(window, 'DeviceMotionEvent', { configurable: true, value: { requestPermission: requestMotionPermission } })
    Object.defineProperty(window, 'DeviceOrientationEvent', { configurable: true, value: { requestPermission: requestOrientationPermission } })
    Object.defineProperty(window, 'PressureSensor', { configurable: true, value: FakeSensor })
    Object.defineProperty(window, 'Magnetometer', { configurable: true, value: FakeSensor })
    Object.defineProperty(window, 'AmbientLightSensor', { configurable: true, value: FakeSensor })

    try {
      window.history.pushState({}, '', '/pocket-lab?tool=sound')
      render(<App />)
      expect(await screen.findByRole('heading', { name: 'Live sound meter' })).toBeTruthy()
      expect(getUserMedia).not.toHaveBeenCalled()
      expect(requestMotionPermission).not.toHaveBeenCalled()
      expect(requestOrientationPermission).not.toHaveBeenCalled()
      expect(sensorStart).not.toHaveBeenCalled()
      fireEvent.click(screen.getByRole('button', { name: /sensor readings/i }))
      expect(await screen.findByRole('heading', { name: 'Sensor readings' })).toBeTruthy()
      expect(getUserMedia).not.toHaveBeenCalled()
      expect(requestMotionPermission).not.toHaveBeenCalled()
      expect(requestOrientationPermission).not.toHaveBeenCalled()
      expect(sensorStart).not.toHaveBeenCalled()
      fireEvent.click(screen.getByRole('button', { name: /field explorer/i }))
      expect(await screen.findByRole('heading', { name: /tilt.*field explorer/i })).toBeTruthy()
      expect(getUserMedia).not.toHaveBeenCalled()
      expect(requestMotionPermission).not.toHaveBeenCalled()
      expect(requestOrientationPermission).not.toHaveBeenCalled()
      expect(sensorStart).not.toHaveBeenCalled()
    } finally {
      if (mediaDevicesDescriptor) Object.defineProperty(navigator, 'mediaDevices', mediaDevicesDescriptor)
      else Reflect.deleteProperty(navigator, 'mediaDevices')
      if (motionDescriptor) Object.defineProperty(window, 'DeviceMotionEvent', motionDescriptor)
      else Reflect.deleteProperty(window, 'DeviceMotionEvent')
      if (orientationDescriptor) Object.defineProperty(window, 'DeviceOrientationEvent', orientationDescriptor)
      else Reflect.deleteProperty(window, 'DeviceOrientationEvent')
      if (pressureDescriptor) Object.defineProperty(window, 'PressureSensor', pressureDescriptor)
      else Reflect.deleteProperty(window, 'PressureSensor')
      if (magnetometerDescriptor) Object.defineProperty(window, 'Magnetometer', magnetometerDescriptor)
      else Reflect.deleteProperty(window, 'Magnetometer')
      if (lightDescriptor) Object.defineProperty(window, 'AmbientLightSensor', lightDescriptor)
      else Reflect.deleteProperty(window, 'AmbientLightSensor')
    }
  })

  it('offers specific display and touch exercises in the test picker', async () => {
    render(<App />)
    fireEvent.click(screen.getByRole('link', { name: /choose a test/i }))
    expect(await screen.findByRole('heading', { name: 'Choose a test' })).toBeTruthy()
    expect(screen.getByText('Choose a screen or touch test. Most take about a minute.')).toBeTruthy()
    expect(screen.getByRole('link', { name: /solid colors/i }).getAttribute('href')).toBe('/tests/display/start?pattern=solid-colors')
    expect(screen.getByRole('link', { name: /touch the grid/i }).getAttribute('href')).toBe('/tests/touch/grid')
  })

  it('explains the two steps before a full check starts', async () => {
    render(<App />)
    fireEvent.click(screen.getByRole('link', { name: /run a full check/i }))
    expect(await screen.findByRole('heading', { name: /screen \+ touch/i })).toBeTruthy()
    expect(screen.getByText(/look at screen patterns/i)).toBeTruthy()
    expect(screen.getByText(/reach every touch cell/i)).toBeTruthy()
    expect(screen.getByRole('link', { name: /start full check/i }).getAttribute('href')).toBe('/tests/display/start?mode=guided&flow=full')
    fireEvent.click(screen.getByRole('link', { name: /start full check/i }))
    expect(await screen.findByRole('heading', { name: /full check · screen step/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /start screen step/i })).toBeTruthy()
  })

  it('merges the guided screen and touch steps into one local report', async () => {
    render(<App />)
    fireEvent.click(screen.getByRole('link', { name: /run a full check/i }))
    fireEvent.click(await screen.findByRole('link', { name: /start full check/i }))
    fireEvent.click(await screen.findByRole('button', { name: /start screen step/i }))

    const progress = await screen.findByRole('progressbar', { name: /pattern sequence/i })
    const slideCount = Number(progress.getAttribute('aria-valuemax'))
    for (let index = 1; index < slideCount; index += 1) {
      fireEvent.click(screen.getByRole('button', { name: /next pattern/i }))
    }
    fireEvent.click(screen.getByRole('button', { name: /finish check/i }))
    fireEvent.click(screen.getByRole('button', { name: /no issue noticed/i }))
    fireEvent.click(screen.getByRole('button', { name: /save result/i }))

    expect(await screen.findByRole('heading', { name: 'Touch the grid' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /start touch step/i }))
    fireEvent.click(await screen.findByRole('button', { name: 'Finish' }))
    fireEvent.click(screen.getByRole('button', { name: /not sure/i }))
    fireEvent.click(screen.getByRole('button', { name: /save result/i }))

    expect(await screen.findByRole('heading', { name: 'Full check' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Results' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Display check' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Touch the grid' })).toBeTruthy()
  })

  it('features Metal Detector and places Pocket Lab tools directly under Star Catch', async () => {
    render(<App />)
    fireEvent.click(screen.getByRole('link', { name: /try a game/i }))
    expect(await screen.findByRole('heading', { name: 'Choose a game' })).toBeTruthy()
    expect(screen.getByText("Short games for a quick break. Scores aren't saved.")).toBeTruthy()
    expect(screen.getByRole('button', { name: /metal detector/i })).toBeTruthy()
    const starCatch = screen.getByRole('button', { name: /star catch/i })
    expect(starCatch.parentElement?.querySelector('#pocket-tools')).not.toBeNull()
    expect(screen.getByRole('heading', { name: 'Pocket Lab tools' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /color memory/i })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Open sound meter' }).getAttribute('href')).toBe('/pocket-lab?tool=sound')
    expect(screen.getByRole('link', { name: 'Open sensor readings' }).getAttribute('href')).toBe('/pocket-lab?tool=sensors')
    expect(screen.getByRole('link', { name: 'Open field explorer' }).getAttribute('href')).toBe('/pocket-lab?tool=level')
    expect(screen.getByRole('link', { name: /open pocket lab/i }).getAttribute('href')).toBe('/pocket-lab')
    expect(screen.getByText(/scores aren't saved/i)).toBeTruthy()
    fireEvent.click(starCatch)
    expect(await screen.findByRole('heading', { name: 'Star Catch' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /start round/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Catch the star' }))
    expect(screen.getByText(/nice catch/i)).toBeTruthy()
  })

  it('runs the featured Metal Detector game from Home using magnetometer input only after Start', async () => {
    const magnetometerDescriptor = Object.getOwnPropertyDescriptor(window, 'Magnetometer')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    const instances: Array<FakeMetalDetectorMagnetometer> = []
    class FakeMetalDetectorMagnetometer extends EventTarget {
      x = 0
      y = 0
      z = 30
      start = vi.fn()
      stop = vi.fn()
      constructor() { super(); instances.push(this) }
    }
    Object.defineProperty(window, 'Magnetometer', { configurable: true, value: FakeMetalDetectorMagnetometer })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })

    try {
      render(<App />)
      fireEvent.click(screen.getByRole('link', { name: /metal detector/i }))
      expect(await screen.findByRole('heading', { name: 'Metal Detector' })).toBeTruthy()
      expect(screen.getByText('Move your phone near a magnet to see the field reading change.')).toBeTruthy()
      expect(screen.getByText(/cannot detect or locate metal/i)).toBeTruthy()
      expect(instances).toHaveLength(0)

      fireEvent.click(screen.getByRole('button', { name: /start game/i }))
      expect(instances).toHaveLength(1)
      expect(instances[0]?.start).toHaveBeenCalledTimes(1)
      act(() => { instances[0]?.dispatchEvent(new Event('reading')) })
      act(() => {
        if (instances[0]) instances[0].x = 16
        instances[0]?.dispatchEvent(new Event('reading'))
      })
      expect(screen.getByRole('meter', { name: /magnetic-field change from the starting reading/i }).getAttribute('aria-valuenow')).toBe('16')
      expect(screen.getByRole('status').textContent).toMatch(/field change detected/i)

      fireEvent.click(screen.getByRole('button', { name: /stop game/i }))
      expect(instances[0]?.stop).toHaveBeenCalledTimes(1)
      expect(window.localStorage.getItem('testmydevice.reports.v1')).toBeNull()
    } finally {
      if (magnetometerDescriptor) Object.defineProperty(window, 'Magnetometer', magnetometerDescriptor)
      else Reflect.deleteProperty(window, 'Magnetometer')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
    }
  })

  it('keeps the display pattern catalog available from the new home screen', async () => {
    render(<App />)
    fireEvent.click(screen.getAllByRole('link', { name: /display lab/i })[0]!)
    expect(await screen.findByRole('heading', { name: 'Display checks' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /start check/i }))
    expect(await screen.findByRole('heading', { name: 'Display check' })).toBeTruthy()
    expect(screen.getByText(/browser rendering is not a calibrated measurement of panel condition/i)).toBeTruthy()
  })

  it('saves an optional report label locally and uses it as the report title', async () => {
    const result = createResult({
      testId: 'display.red',
      title: 'Red',
      category: 'display',
      status: 'inconclusive',
      startedAt: new Date().toISOString(),
      observations: [{ source: 'user', text: 'Not sure', recordedAt: new Date().toISOString() }],
      limitations: ['Visual inspection only.'],
    })
    const report = createReport([result])
    window.localStorage.setItem('testmydevice.reports.v1', JSON.stringify([report]))
    window.history.pushState({}, '', `/reports/${report.id}`)
    render(<App />)
    const labelInput = await screen.findByRole('textbox', { name: /optional device label/i }) as HTMLInputElement
    fireEvent.change(labelInput, { target: { value: 'Phone being inspected' } })
    expect(labelInput.value).toBe('Phone being inspected')
    const saveButton = screen.getByRole('button', { name: /save label/i }) as HTMLButtonElement
    expect(saveButton.disabled).toBe(false)
    fireEvent.click(saveButton)
    expect((await screen.findByRole('status')).textContent).toContain('Label saved locally.')
    expect(await screen.findByRole('heading', { name: 'Phone being inspected' })).toBeTruthy()
    const saved = JSON.parse(window.localStorage.getItem('testmydevice.reports.v1') ?? '[]') as Array<{ id: string; label?: string }>
    expect(saved.find((item) => item.id === report.id)?.label).toBe('Phone being inspected')
  })

  it('registers the six display checks and four touch exercises', () => {
    expect(getRegisteredTests('display')).toHaveLength(6)
    expect(getRegisteredTests('touch')).toHaveLength(4)
  })

  it('requests fullscreen from the start gesture for each touch exercise', async () => {
    const pointerEventDescriptor = Object.getOwnPropertyDescriptor(window, 'PointerEvent')
    const fullscreenDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'requestFullscreen')
    let requestedTarget: HTMLElement | null = null
    const requestFullscreen = vi.fn(function (this: HTMLElement): Promise<void> {
      requestedTarget = this
      return Promise.resolve()
    })
    Object.defineProperty(window, 'PointerEvent', { configurable: true, value: class MockPointerEvent {} })
    Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', { configurable: true, value: requestFullscreen })

    try {
      for (const [index, exercise] of ['drawing', 'grid', 'edges', 'multitouch'].entries()) {
        window.history.pushState({}, '', `/tests/touch/${exercise}`)
        const rendered = render(<App />)
        fireEvent.click(await screen.findByRole('button', { name: /start exercise/i }))
        await waitFor(() => expect(requestFullscreen).toHaveBeenCalledTimes(index + 1))
        expect(requestedTarget).toBe(rendered.container.querySelector('.touch-session-page'))
        expect(screen.getByRole('button', { name: /leave fullscreen/i })).toBeTruthy()
        expect(screen.getByRole('button', { name: /^finish/i })).toBeTruthy()
        rendered.unmount()
      }
    } finally {
      if (pointerEventDescriptor) Object.defineProperty(window, 'PointerEvent', pointerEventDescriptor)
      else Reflect.deleteProperty(window, 'PointerEvent')
      if (fullscreenDescriptor) Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', fullscreenDescriptor)
      else Reflect.deleteProperty(HTMLElement.prototype, 'requestFullscreen')
    }
  })

  it('requests fullscreen for all six display checks and the guided run', async () => {
    const requestDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'requestFullscreen')
    const fullscreenDescriptor = Object.getOwnPropertyDescriptor(document, 'fullscreenElement')
    const exitDescriptor = Object.getOwnPropertyDescriptor(document, 'exitFullscreen')
    let activeElement: Element | null = null
    const requestFullscreen = vi.fn(function (this: HTMLElement): Promise<void> {
      activeElement = this
      document.dispatchEvent(new Event('fullscreenchange'))
      return Promise.resolve()
    })
    const exitFullscreen = vi.fn((): Promise<void> => {
      activeElement = null
      document.dispatchEvent(new Event('fullscreenchange'))
      return Promise.resolve()
    })
    Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', { configurable: true, value: requestFullscreen })
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => activeElement })
    Object.defineProperty(document, 'exitFullscreen', { configurable: true, value: exitFullscreen })

    try {
      const runs = ['solid-colors', 'grayscale', 'gradient', 'checkerboard', 'pixel-grid', 'motion', 'guided']
      for (const [index, pattern] of runs.entries()) {
        const query = pattern === 'guided' ? 'mode=guided' : `pattern=${pattern}`
        window.history.pushState({}, '', `/tests/display/start?${query}`)
        const rendered = render(<App />)
        fireEvent.click(await screen.findByRole('button', { name: /start check/i }))
        await waitFor(() => expect(requestFullscreen).toHaveBeenCalledTimes(index + 1))
        expect(requestFullscreen).toHaveBeenCalledWith()
        expect(activeElement).toBe(document.documentElement)
        expect(await screen.findByRole('button', { name: /exit fullscreen/i })).toBeTruthy()
        rendered.unmount()
        expect(activeElement).toBeNull()
      }
    } finally {
      if (requestDescriptor) Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', requestDescriptor)
      else Reflect.deleteProperty(HTMLElement.prototype, 'requestFullscreen')
      if (fullscreenDescriptor) Object.defineProperty(document, 'fullscreenElement', fullscreenDescriptor)
      else Reflect.deleteProperty(document, 'fullscreenElement')
      if (exitDescriptor) Object.defineProperty(document, 'exitFullscreen', exitDescriptor)
      else Reflect.deleteProperty(document, 'exitFullscreen')
    }
  })

  it('opens an inline display player if fullscreen is unavailable', async () => {
    render(<App />)
    fireEvent.click(screen.getAllByRole('link', { name: /display lab/i })[0]!)
    fireEvent.click(await screen.findByRole('button', { name: /start check/i }))
    fireEvent.click(await screen.findByRole('button', { name: /start check/i }))
    expect(await screen.findByText('Black', { exact: true })).toBeTruthy()
    expect(screen.getByRole('button', { name: /exit display test/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /enter fullscreen/i })).toBeTruthy()
    expect(screen.getByRole('status').textContent).toMatch(/running inline/i)
  })
})
