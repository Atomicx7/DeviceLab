// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { App } from './App'
import {
  playCrtPowerOff,
  playCrtPowerOn,
  playDinoCrash,
  playDinoJump,
  playDinoScore,
  playDinoStart,
  playMechanicalClick,
} from '../core/uiSounds'

vi.mock('../core/uiSounds', () => ({
  playCrtPowerOff: vi.fn(),
  playCrtPowerOn: vi.fn(),
  playDinoCrash: vi.fn(),
  playDinoJump: vi.fn(),
  playDinoScore: vi.fn(),
  playDinoStart: vi.fn(),
  playMechanicalClick: vi.fn(),
}))
import { getRegisteredTests } from '../core/registry'
import { createReport, createResult } from '../core/report'
import { getReport } from '../core/storage'

describe('application routes', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn()
    window.history.pushState({}, '', '/')
    window.localStorage.clear()
    vi.mocked(playCrtPowerOff).mockClear()
    vi.mocked(playCrtPowerOn).mockClear()
    vi.mocked(playDinoCrash).mockClear()
    vi.mocked(playDinoJump).mockClear()
    vi.mocked(playDinoScore).mockClear()
    vi.mocked(playDinoStart).mockClear()
    vi.mocked(playMechanicalClick).mockClear()
  })

  afterEach(() => cleanup())

  it('keeps the homepage focused on tests, phone inspection, reports and more tools', async () => {
    render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Test your device.' })).toBeTruthy()
    expect(screen.getByText('DEVICE TESTING TOOLKIT')).toBeTruthy()
    expect(screen.getByText('Check your display, touchscreen, speakers, camera and sensors directly from your browser.')).toBeTruthy()
    expect(screen.getByRole('link', { name: /start diagnostics/i }).getAttribute('href')).toBe('/tests/full')
    expect(screen.getByRole('link', { name: /browse all tests/i }).getAttribute('href')).toBe('/tests')
    expect(document.querySelector('.home-product-trust')?.textContent).toBe('No app required · Free to use')

    expect(screen.getByRole('heading', { name: 'Tests' })).toBeTruthy()
    const categoryLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('.home-lab-card'))
    expect(categoryLinks.map((link) => link.getAttribute('href'))).toEqual([
      '/tests/display', '/tests/touch', '/tests/device/speaker', '/tests/device/camera', '/tests/device/sensors', '/device',
    ])
    expect(screen.getByRole('heading', { name: 'Buying a used phone?' })).toBeTruthy()
    expect(screen.getByRole('link', { name: /phone inspection/i }).getAttribute('href')).toBe('/tests/inspection/phone')
    expect(screen.getByRole('link', { name: /view saved reports/i }).getAttribute('href')).toBe('/reports')
    expect(screen.getByRole('link', { name: /games and experiments/i }).getAttribute('href')).toBe('/play')
    expect(screen.getByText('Some tests require manual inspection. Results depend on browser support.')).toBeTruthy()
    expect(screen.queryByRole('region', { name: /interactive crt and dino dash game/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /start dino dash game/i })).toBeNull()
  })

  it('opens the destination for each homepage testing category', async () => {
    render(<App />)
    const destinations = [
      [/^Open Display:/, 'Display tests'],
      [/^Open Touchscreen:/, 'Touchscreen tests'],
      [/^Open Audio:/, 'Speaker output'],
      [/^Open Camera:/, 'Camera preview'],
      [/^Open Sensors:/, 'Motion & sensor readings'],
      [/^Open Device information:/, 'What this browser reports'],
    ] as const

    for (const [linkName, headingName] of destinations) {
      fireEvent.click(screen.getByRole('link', { name: linkName }))
      expect(await screen.findByRole('heading', { name: headingName })).toBeTruthy()
      fireEvent.click(screen.getByRole('link', { name: 'TestMyDevice overview' }))
      expect(await screen.findByRole('heading', { level: 1, name: 'Test your device.' })).toBeTruthy()
    }
  })

  it('opens the dedicated pre-purchase phone inspection and starts its resumable smart check', async () => {
    render(<App />)
    fireEvent.click(screen.getByRole('link', { name: /^phone inspection$/i }))
    expect(await screen.findByRole('heading', { name: 'Second-hand phone inspection' })).toBeTruthy()
    expect(screen.getByText('Buyer’s hands-on checklist')).toBeTruthy()
    expect(screen.getByText(/do not enter IMEI, serial numbers/i)).toBeTruthy()
    expect((screen.getByLabelText('Inspection label') as HTMLInputElement).value).toBe('Pre-purchase phone inspection')
    expect((screen.getByLabelText('Optional context') as HTMLTextAreaElement).value).toBe('Checking a second-hand phone before purchase')

    fireEvent.click(screen.getByRole('button', { name: /start phone inspection/i }))
    expect(await screen.findByRole('heading', { name: 'Pre-purchase phone inspection' })).toBeTruthy()
    expect(screen.getByText(/0 \/ 7 steps recorded/i)).toBeTruthy()
    const smartCheck = screen.getByRole('link', { name: /start smart check/i })
    expect(smartCheck.getAttribute('href')).toMatch(/^\/tests\/full\?report=[^&]+&return=phone$/)
    fireEvent.click(smartCheck)
    expect(await screen.findByRole('heading', { name: 'Smart checks for this phone' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Display patterns' })).toBeTruthy()
    expect(screen.getByRole('link', { name: /back to phone inspection/i })).toBeTruthy()
  })

  it('keeps reports and curiosity tools reachable from the homepage without putting games in the hero', async () => {
    render(<App />)
    fireEvent.click(screen.getByRole('link', { name: /view saved reports/i }))
    expect(await screen.findByRole('heading', { name: 'Reports' })).toBeTruthy()

    fireEvent.click(screen.getByRole('link', { name: 'TestMyDevice overview' }))
    fireEvent.click(await screen.findByRole('link', { name: /games and experiments/i }))
    expect(await screen.findByRole('heading', { name: 'Choose a game' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /dino dash/i }))
    expect(await screen.findByRole('heading', { name: 'Dino Dash' })).toBeTruthy()
    expect(screen.getByRole('region', { name: /interactive crt and dino dash game/i })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'All games' }))
    expect(await screen.findByRole('heading', { name: 'Choose a game' })).toBeTruthy()

    fireEvent.click(screen.getByRole('link', { name: 'TestMyDevice overview' }))
    fireEvent.click(screen.getByRole('link', { name: /^Pocket lab$/i }))
    expect(await screen.findByRole('heading', { name: 'Pocket Lab' })).toBeTruthy()
  })

  it('plays CRT power and Dino Dash sounds through the shared sound preference on the Play route', async () => {
    window.history.pushState({}, '', '/play?game=dino-dash')
    render(<App />)
    await screen.findByRole('heading', { name: 'Dino Dash' })
    const crt = screen.getByRole('region', { name: /interactive crt and dino dash game/i })
    fireEvent.click(within(crt).getByRole('button', { name: /power off crt demo/i }))
    fireEvent.click(within(crt).getByRole('button', { name: /power on crt demo/i }))
    expect(playCrtPowerOff).toHaveBeenCalledTimes(1)
    expect(playCrtPowerOn).toHaveBeenCalledTimes(1)

    fireEvent.click(within(crt).getByRole('button', { name: /start dino dash game/i }))
    fireEvent.click(within(crt).getByRole('button', { name: /jump over the cactus/i }))
    expect(playDinoStart).toHaveBeenCalledTimes(1)
    expect(playDinoJump).toHaveBeenCalledTimes(1)
    expect(playMechanicalClick).not.toHaveBeenCalled()
  })

  it('honors the sound-off preference for CRT and Dino Dash effects in Play', async () => {
    window.history.pushState({}, '', '/play?game=dino-dash')
    render(<App />)
    await screen.findByRole('heading', { name: 'Dino Dash' })
    fireEvent.click(screen.getByRole('button', { name: /appearance: system/i }))
    fireEvent.click(screen.getByRole('menuitemcheckbox', { name: /website and home demo sounds/i }))

    const crt = screen.getByRole('region', { name: /interactive crt and dino dash game/i })
    fireEvent.click(within(crt).getByRole('button', { name: /power off crt demo/i }))
    fireEvent.click(within(crt).getByRole('button', { name: /power on crt demo/i }))
    fireEvent.click(within(crt).getByRole('button', { name: /start dino dash game/i }))
    fireEvent.click(within(crt).getByRole('button', { name: /jump over the cactus/i }))

    expect(playCrtPowerOff).not.toHaveBeenCalled()
    expect(playCrtPowerOn).not.toHaveBeenCalled()
    expect(playDinoStart).not.toHaveBeenCalled()
    expect(playDinoJump).not.toHaveBeenCalled()
  })

  it('awards a Dino Dash point for a timed jump and ends the run after a missed cactus', async () => {
    window.history.pushState({}, '', '/play?game=dino-dash')
    render(<App />)
    await screen.findByRole('heading', { name: 'Dino Dash' })
    vi.useFakeTimers()
    try {
      const crt = screen.getByRole('region', { name: /interactive crt and dino dash game/i })
      fireEvent.click(within(crt).getByRole('button', { name: /start dino dash game/i }))
      act(() => { vi.advanceTimersByTime(1235) })
      fireEvent.click(within(crt).getByRole('button', { name: /jump over the cactus/i }))
      act(() => { vi.advanceTimersByTime(600) })
      expect(within(crt).getByRole('status').textContent).toContain('RUNNING · SCORE 1')
      expect(playDinoScore).toHaveBeenCalledTimes(1)

      act(() => { vi.advanceTimersByTime(2350) })
      expect(within(crt).getByRole('status').textContent).toContain('GAME OVER · SCORE 1')
      expect(playDinoCrash).toHaveBeenCalledTimes(1)
    } finally {
      vi.useRealTimers()
    }
  })

  it('lets keyboard-accessible appearance controls change the active theme', async () => {
    render(<App />)
    await screen.findByRole('heading', { level: 1, name: 'Test your device.' })
    fireEvent.click(screen.getByRole('button', { name: /appearance: system/i }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: /dark/i }))
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('plays a local button sound on website controls and remembers the sound toggle', async () => {
    const rendered = render(<App />)
    await screen.findByRole('heading', { level: 1, name: 'Test your device.' })
    const appearance = screen.getByRole('button', { name: /appearance: system/i })
    fireEvent.click(appearance)
    expect(playMechanicalClick).toHaveBeenCalledTimes(1)

    const soundToggle = screen.getByRole('menuitemcheckbox', { name: /website and home demo sounds/i })
    expect(screen.getByText('Not a phone speaker or button test.')).toBeTruthy()
    expect(soundToggle.getAttribute('aria-checked')).toBe('true')
    fireEvent.click(soundToggle)
    expect(playMechanicalClick).toHaveBeenCalledTimes(2)
    expect(soundToggle.getAttribute('aria-checked')).toBe('false')
    expect(window.localStorage.getItem('testmydevice.ui-sounds.v1')).toBe('off')

    rendered.unmount()
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /appearance: system/i }))
    expect(screen.getByRole('menuitemcheckbox', { name: /website and home demo sounds/i }).getAttribute('aria-checked')).toBe('false')
    expect(playMechanicalClick).toHaveBeenCalledTimes(2)
  })

  it('keeps website click sounds out of diagnostic test routes', async () => {
    window.history.pushState({}, '', '/tests/full')
    render(<App />)
    await screen.findByRole('heading', { name: 'Smart device health check' })
    fireEvent.click(screen.getByRole('button', { name: /start guided check/i }))
    expect(playMechanicalClick).not.toHaveBeenCalled()
  })

  it('keeps website click sounds out of Pocket Lab capture screens', async () => {
    window.history.pushState({}, '', '/pocket-lab?tool=sound')
    render(<App />)
    await screen.findByRole('heading', { name: 'Live sound meter' })
    fireEvent.click(screen.getByRole('button', { name: /appearance: system/i }))
    expect(playMechanicalClick).not.toHaveBeenCalled()
  })

  it('suppresses generic click sounds throughout arcade games', async () => {
    window.history.pushState({}, '', '/play?game=metal-detector')
    render(<App />)
    await screen.findByRole('heading', { name: 'Metal Detector' })
    fireEvent.click(screen.getByRole('button', { name: /appearance: system/i }))
    expect(playMechanicalClick).not.toHaveBeenCalled()
  })

  it('keeps mobile navigation available, including the More destination', async () => {
    render(<App />)
    await screen.findByRole('heading', { level: 1, name: 'Test your device.' })
    const mobileNav = screen.getByRole('navigation', { name: /mobile navigation/i })
    expect(within(mobileNav).getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(['/', '/tests', '/play', '/reports', '/more'])
    expect(document.querySelector('.bottom-blur')).toBeNull()
  })

  it('explains when copying browser-reported device details fails', async () => {
    const clipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error('clipboard blocked')) },
    })
    try {
      window.history.pushState({}, '', '/device')
      render(<App />)
      await screen.findByRole('heading', { name: 'What this browser reports' })
      fireEvent.click(screen.getByRole('button', { name: 'Copy summary' }))
      expect((await screen.findByRole('alert')).textContent).toMatch(/Clipboard access was blocked.*select and copy the values/i)
    } finally {
      cleanup()
      if (clipboardDescriptor) Object.defineProperty(navigator, 'clipboard', clipboardDescriptor)
      else Reflect.deleteProperty(navigator, 'clipboard')
    }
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

  it('offers compact test groups with direct links to every display, touchscreen and device check', async () => {
    render(<App />)
    fireEvent.click(screen.getByRole('link', { name: /browse all tests/i }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Device tests' })).toBeTruthy()
    expect(screen.getByText('Select a test to get started.')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Full device check' })).toBeTruthy()
    expect(screen.getByText('Run through the available tests and save your results in one report.')).toBeTruthy()
    expect(screen.getByRole('link', { name: /start check/i }).getAttribute('href')).toBe('/tests/full')
    expect(screen.getByRole('heading', { name: 'Display' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Touchscreen' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Audio, camera & sensors' })).toBeTruthy()

    const routes: Array<[RegExp, string]> = [
      [/solid colors/i, '/tests/display/start?pattern=solid-colors'],
      [/grayscale/i, '/tests/display/start?pattern=grayscale'],
      [/color gradient/i, '/tests/display/start?pattern=gradient'],
      [/contrast pattern/i, '/tests/display/start?pattern=checkerboard'],
      [/fine grid/i, '/tests/display/start?pattern=pixel-grid'],
      [/motion test/i, '/tests/display/start?pattern=motion'],
      [/drawing test/i, '/tests/touch/drawing'],
      [/touch the grid/i, '/tests/touch/grid'],
      [/edge test/i, '/tests/touch/edges'],
      [/multi-touch/i, '/tests/touch/multitouch'],
      [/speaker test/i, '/tests/device/speaker'],
      [/microphone test/i, '/tests/device/microphone'],
      [/vibration test/i, '/tests/device/vibration'],
      [/camera test/i, '/tests/device/camera'],
      [/motion & sensors/i, '/tests/device/sensors'],
    ]
    for (const [label, href] of routes) {
      expect(screen.getByRole('link', { name: label }).getAttribute('href')).toBe(href)
    }
    expect(screen.queryByRole('navigation', { name: /test categories/i })).toBeNull()
    expect(screen.getAllByText(/browser support|own inspection/i)).toHaveLength(1)
  })

  it('explains all seven steps before the Smart Device Health Check starts', async () => {
    render(<App />)
    fireEvent.click(screen.getByRole('link', { name: 'Start diagnostics' }))
    expect(await screen.findByRole('heading', { name: 'Smart device health check' })).toBeTruthy()
    expect(screen.getByText(/microphone, camera, vibration, and sensor actions remain optional/i)).toBeTruthy()
    const overview = screen.getByRole('list', { name: 'Smart device check steps' })
    expect(overview.classList.contains('full-check-steps')).toBe(true)
    expect(within(overview).getAllByRole('listitem')).toHaveLength(7)
    expect(within(overview).getByText('Display patterns')).toBeTruthy()
    expect(within(overview).getByText('Touch coverage')).toBeTruthy()
    expect(within(overview).getByText('Speaker output')).toBeTruthy()
    expect(within(overview).getByText('Microphone input')).toBeTruthy()
    expect(within(overview).getByText('Vibration request')).toBeTruthy()
    expect(within(overview).getByText('Camera preview')).toBeTruthy()
    expect(within(overview).getByText('Available sensors')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /start guided check/i }))
    expect(await screen.findByRole('heading', { name: 'Display patterns' })).toBeTruthy()
    expect(screen.getByRole('progressbar', { name: 'Smart check steps recorded' }).getAttribute('aria-valuenow')).toBe('0')
    expect(screen.getByRole('link', { name: /start this step/i })).toBeTruthy()
  })

  it('merges guided display and touch evidence into one resumable local report', async () => {
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Test your device.' })).toBeTruthy()
    fireEvent.click(screen.getByRole('link', { name: 'Start diagnostics' }))
    fireEvent.click(await screen.findByRole('button', { name: /start guided check/i }))
    expect(await screen.findByRole('heading', { name: 'Display patterns' })).toBeTruthy()
    const reportId = new URL(window.location.href).searchParams.get('report')
    expect(reportId).toBeTruthy()

    fireEvent.click(await screen.findByRole('link', { name: /start this step/i }))
    fireEvent.click(await screen.findByRole('button', { name: /start screen step/i }))
    const progress = await screen.findByRole('progressbar', { name: /pattern sequence/i })
    const slideCount = Number(progress.getAttribute('aria-valuemax'))
    expect(slideCount).toBe(11)
    for (let index = 1; index < slideCount; index += 1) {
      fireEvent.click(screen.getByRole('button', { name: /next pattern/i }))
    }
    fireEvent.click(screen.getByRole('button', { name: /finish check/i }))
    fireEvent.click(screen.getByRole('button', { name: /no issue noticed/i }))
    fireEvent.click(screen.getByRole('button', { name: /save result/i }))

    expect(await screen.findByRole('heading', { name: 'Touch coverage' })).toBeTruthy()
    fireEvent.click(screen.getByRole('link', { name: /start this step/i }))
    expect(await screen.findByRole('heading', { name: 'Touch the grid' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /start touch step/i }))
    fireEvent.click(await screen.findByRole('button', { name: 'Finish' }))
    fireEvent.click(screen.getByRole('button', { name: /not sure/i }))
    fireEvent.click(screen.getByRole('button', { name: /save result/i }))

    expect(await screen.findByRole('heading', { name: 'Speaker output' })).toBeTruthy()
    expect(screen.getByRole('progressbar', { name: 'Smart check steps recorded' }).getAttribute('aria-valuenow')).toBe('2')
    const report = await getReport(reportId!)
    expect(report?.sessionType).toBe('full_check')
    expect(report?.sessionStatus).toBe('in_progress')
    expect(report?.results.map((result) => result.testId)).toEqual(['display.guided', 'touch.grid'])
    expect(report?.results.map((result) => result.observations.map((observation) => observation.source))).toEqual([
      ['browser', 'user'], ['browser', 'browser', 'browser', 'user'],
    ])
    expect(report?.results[0]?.status).toBe('passed')
    expect(report?.results[1]?.status).toBe('inconclusive')
  })

  it('groups manual results and context into one resumable local inspection report', async () => {
    render(<App />)
    await screen.findByRole('heading', { level: 1, name: 'Test your device.' })
    fireEvent.click(screen.getByRole('link', { name: /browse all tests/i }))
    fireEvent.click(await screen.findByText('Create a report for selected tests'))
    fireEvent.change(screen.getByLabelText('Report name'), { target: { value: 'Buyer check' } })
    fireEvent.change(screen.getByLabelText('Optional context'), { target: { value: 'Before purchase' } })
    fireEvent.click(screen.getByRole('button', { name: /start report/i }))
    expect(await screen.findByRole('heading', { name: 'Buyer check' })).toBeTruthy()

    fireEvent.click(screen.getByRole('link', { name: /touch the grid/i }))
    fireEvent.click(await screen.findByRole('button', { name: 'Start touch test' }))
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }))
    fireEvent.click(screen.getByRole('button', { name: /not sure/i }))
    fireEvent.click(screen.getByRole('button', { name: /save result/i }))
    expect(await screen.findByText(/1 result saved/i)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /finish report/i }))

    expect(await screen.findByRole('heading', { name: 'Result' })).toBeTruthy()
    expect(await screen.findByRole('heading', { name: 'Buyer check' })).toBeTruthy()
    expect(screen.getByText('Before purchase')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Touch the grid' })).toBeTruthy()
  })

  it('features Metal Detector and places Pocket Lab tools directly under Star Catch', async () => {
    render(<App />)
    const mobileNav = screen.getByRole('navigation', { name: /mobile navigation/i })
    fireEvent.click(within(mobileNav).getByRole('link', { name: 'Play' }))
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

  it('runs the Metal Detector game from Play using magnetometer input only after Start', async () => {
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
      window.history.pushState({}, '', '/play')
      render(<App />)
      fireEvent.click(screen.getByRole('button', { name: /metal detector/i }))
      expect(await screen.findByRole('heading', { name: 'Metal Detector' })).toBeTruthy()
      expect(screen.getByText('Hold your phone still, then move a small magnet near it.')).toBeTruthy()
      expect(screen.getByText(/cannot locate metal or objects/i)).toBeTruthy()
      expect(instances).toHaveLength(0)

      fireEvent.click(screen.getByRole('button', { name: /start game/i }))
      expect(instances).toHaveLength(1)
      expect(instances[0]?.start).toHaveBeenCalledTimes(1)
      act(() => {
        for (let sample = 0; sample < 5; sample += 1) instances[0]?.dispatchEvent(new Event('reading'))
      })
      act(() => {
        if (instances[0]) instances[0].x = 16
        instances[0]?.dispatchEvent(new Event('reading'))
      })
      expect(screen.getByRole('meter', { name: /magnetic field change from the starting reading/i }).getAttribute('aria-valuenow')).toBe('16')
      expect(screen.getByRole('status').textContent).toMatch(/magnetic field changed/i)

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

  it('uses a clearly labeled compass fallback when direct magnetometer readings are unavailable', async () => {
    const magnetometerDescriptor = Object.getOwnPropertyDescriptor(window, 'Magnetometer')
    const orientationDescriptor = Object.getOwnPropertyDescriptor(window, 'DeviceOrientationEvent')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    const requestPermission = vi.fn(() => Promise.resolve('granted'))
    class FakeDeviceOrientationEvent {
      static requestPermission = requestPermission
    }
    Object.defineProperty(window, 'Magnetometer', { configurable: true, value: undefined })
    Object.defineProperty(window, 'DeviceOrientationEvent', { configurable: true, value: FakeDeviceOrientationEvent })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })

    try {
      window.history.pushState({}, '', '/play')
      render(<App />)
      fireEvent.click(screen.getByRole('button', { name: /metal detector/i }))
      expect(await screen.findByRole('heading', { name: 'Metal Detector' })).toBeTruthy()
      expect(screen.getByText(/compass mode shows heading changes in degrees/i)).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: /start game/i }))
      await waitFor(() => expect(requestPermission).toHaveBeenCalledWith(true))
      await act(async () => { await Promise.resolve() })

      const dispatchHeading = (heading: number) => {
        const event = new Event('deviceorientation')
        Object.defineProperties(event, {
          alpha: { configurable: true, value: heading },
          absolute: { configurable: true, value: true },
        })
        act(() => { window.dispatchEvent(event) })
      }
      dispatchHeading(350)
      dispatchHeading(10)
      expect(screen.getByRole('meter', { name: /compass heading change from the starting reading/i }).getAttribute('aria-valuenow')).toBe('20')
      expect(screen.getByRole('status').textContent).toMatch(/compass heading changed/i)

      fireEvent.click(screen.getByRole('button', { name: /stop game/i }))
    } finally {
      if (magnetometerDescriptor) Object.defineProperty(window, 'Magnetometer', magnetometerDescriptor)
      else Reflect.deleteProperty(window, 'Magnetometer')
      if (orientationDescriptor) Object.defineProperty(window, 'DeviceOrientationEvent', orientationDescriptor)
      else Reflect.deleteProperty(window, 'DeviceOrientationEvent')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
    }
  })

  it('offers compass mode after a magnetometer fails to start', async () => {
    const magnetometerDescriptor = Object.getOwnPropertyDescriptor(window, 'Magnetometer')
    const orientationDescriptor = Object.getOwnPropertyDescriptor(window, 'DeviceOrientationEvent')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    const requestPermission = vi.fn(() => Promise.resolve('granted'))
    class FakeMagnetometer extends EventTarget {
      x = 0
      y = 0
      z = 50
      start() {
        const event = new Event('error')
        Object.defineProperty(event, 'error', { configurable: true, value: new DOMException('Blocked', 'NotAllowedError') })
        this.dispatchEvent(event)
      }
      stop = vi.fn()
    }
    class FakeDeviceOrientationEvent {
      static requestPermission = requestPermission
    }
    Object.defineProperty(window, 'Magnetometer', { configurable: true, value: FakeMagnetometer })
    Object.defineProperty(window, 'DeviceOrientationEvent', { configurable: true, value: FakeDeviceOrientationEvent })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })

    try {
      window.history.pushState({}, '', '/play')
      render(<App />)
      fireEvent.click(screen.getByRole('button', { name: /metal detector/i }))
      expect(await screen.findByRole('heading', { name: 'Metal Detector' })).toBeTruthy()
      expect(screen.queryByText(/compass mode shows heading changes/i)).toBeNull()

      fireEvent.click(screen.getByRole('button', { name: /start game/i }))
      expect(await screen.findByRole('alert')).toBeTruthy()
      expect(screen.getByRole('button', { name: /try compass mode/i })).toBeTruthy()
      expect(screen.getByText(/compass mode shows heading changes in degrees/i)).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: /try compass mode/i }))
      await waitFor(() => expect(requestPermission).toHaveBeenCalledWith(true))
      await act(async () => { await Promise.resolve() })

      const dispatchHeading = (heading: number) => {
        const event = new Event('deviceorientation')
        Object.defineProperties(event, {
          alpha: { configurable: true, value: heading },
          absolute: { configurable: true, value: true },
        })
        act(() => { window.dispatchEvent(event) })
      }
      dispatchHeading(20)
      dispatchHeading(30)
      expect(screen.getByRole('meter', { name: /compass heading change from the starting reading/i }).getAttribute('aria-valuenow')).toBe('10')
    } finally {
      if (magnetometerDescriptor) Object.defineProperty(window, 'Magnetometer', magnetometerDescriptor)
      else Reflect.deleteProperty(window, 'Magnetometer')
      if (orientationDescriptor) Object.defineProperty(window, 'DeviceOrientationEvent', orientationDescriptor)
      else Reflect.deleteProperty(window, 'DeviceOrientationEvent')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
    }
  })

  it('keeps the display pattern catalog available from the new home screen', async () => {
    render(<App />)
    fireEvent.click(screen.getAllByRole('link', { name: /^display$/i })[0]!)
    expect(await screen.findByRole('heading', { name: 'Display tests' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /start check/i }))
    expect(await screen.findByRole('heading', { name: 'Display check' })).toBeTruthy()
    const startCheck = screen.getByRole('button', { name: /start check/i })
    expect(startCheck.compareDocumentPosition(screen.getByRole('heading', { name: 'Before you start' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.getByText(/visual check.*cannot measure panel condition/i)).toBeTruthy()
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

  it('registers display, touch, and browser-assisted device checks', () => {
    expect(getRegisteredTests('display')).toHaveLength(6)
    expect(getRegisteredTests('touch')).toHaveLength(4)
    expect(getRegisteredTests('device')).toHaveLength(5)
    expect(getRegisteredTests('device').map((test) => test.id)).toContain('device.speaker')
    expect(getRegisteredTests('device').every((test) => test.category === 'device')).toBe(true)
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
        fireEvent.click(await screen.findByRole('button', { name: /start touch test/i }))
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

  it('keeps touch checks immersive and usable when native fullscreen is unavailable', async () => {
    const pointerEventDescriptor = Object.getOwnPropertyDescriptor(window, 'PointerEvent')
    const fullscreenDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'requestFullscreen')
    Object.defineProperty(window, 'PointerEvent', { configurable: true, value: class MockPointerEvent {} })
    Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', { configurable: true, value: undefined })

    try {
      window.history.pushState({}, '', '/tests/touch/grid')
      const rendered = render(<App />)
      fireEvent.click(await screen.findByRole('button', { name: /start touch test/i }))
      expect((await screen.findByRole('status')).textContent).toContain('Native fullscreen is unavailable')
      expect(document.body.classList.contains('touch-mode')).toBe(true)
      expect(screen.getByRole('button', { name: /enter fullscreen/i })).toBeTruthy()
      expect(screen.getByRole('group', { name: 'Touch the grid touch input test surface' })).toBeTruthy()
      rendered.unmount()
      expect(document.body.classList.contains('touch-mode')).toBe(false)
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

  it('shows both gradient orientations in the individual gradient check', async () => {
    window.history.pushState({}, '', '/tests/display/start?pattern=gradient')
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: /start check/i }))
    expect(await screen.findByRole('img', { name: 'Horizontal smooth color gradient' })).toBeTruthy()
    expect(screen.getByRole('progressbar', { name: /pattern sequence/i }).getAttribute('aria-valuemax')).toBe('2')
    fireEvent.click(screen.getByRole('button', { name: /next pattern/i }))
    expect(screen.getByRole('img', { name: 'Vertical smooth color gradient' })).toBeTruthy()
  })

  it('starts browser motion paused for reduced-motion users and allows a measured speed setting', async () => {
    const matchMediaDescriptor = Object.getOwnPropertyDescriptor(window, 'matchMedia')
    const mediaQuery = { matches: true, media: '(prefers-reduced-motion: reduce)', addEventListener: vi.fn(), removeEventListener: vi.fn() } as unknown as MediaQueryList
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: vi.fn(() => mediaQuery) })

    try {
      window.history.pushState({}, '', '/tests/display/start?pattern=motion')
      render(<App />)
      fireEvent.click(await screen.findByRole('button', { name: /start check/i }))
      expect(await screen.findByRole('button', { name: 'Resume motion' })).toBeTruthy()
      const speed = screen.getByRole('combobox', { name: 'Motion sweep speed' }) as HTMLSelectElement
      expect(speed.value).toBe('1')
      fireEvent.change(speed, { target: { value: '0' } })
      expect(document.querySelector('.pattern-motion')?.getAttribute('style')).toContain('--motion-duration: 3900ms')
      fireEvent.click(screen.getByRole('button', { name: 'Resume motion' }))
      expect(screen.getByRole('button', { name: 'Pause motion' })).toBeTruthy()
      expect(document.querySelector('.pattern-motion')?.classList.contains('is-paused')).toBe(false)
    } finally {
      if (matchMediaDescriptor) Object.defineProperty(window, 'matchMedia', matchMediaDescriptor)
      else Reflect.deleteProperty(window, 'matchMedia')
    }
  })

  it('opens an inline display player if fullscreen is unavailable', async () => {
    render(<App />)
    fireEvent.click(screen.getAllByRole('link', { name: /^display$/i })[0]!)
    fireEvent.click(await screen.findByRole('button', { name: /start check/i }))
    fireEvent.click(await screen.findByRole('button', { name: /start check/i }))
    expect(await screen.findByText('Black', { exact: true })).toBeTruthy()
    expect(screen.getByRole('button', { name: /exit display test/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /enter fullscreen/i })).toBeTruthy()
    expect(screen.getByRole('status').textContent).toMatch(/running inline/i)
  })
})
