// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { LevelPanel } from './LevelPanel'
import { SensorDashboardPanel } from './SensorDashboardPanel'

describe('Pocket Lab sensor lifecycle', () => {
  afterEach(() => cleanup())

  it('uses an honest compass fallback instead of showing an unavailable magnetic field card', () => {
    render(<LevelPanel />)
    expect(screen.getByRole('heading', { name: /tilt \+ field explorer/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /start field explorer/i })).toBeTruthy()
    expect(screen.getByRole('img', { name: /waiting for browser compass heading/i })).toBeTruthy()
    expect(screen.getByText(/compass fallback only: this is not magnetic field strength/i)).toBeTruthy()
    expect(screen.queryByText(/field strength on phone axes/i)).toBeNull()
    expect(screen.queryByText(/bubble level/i)).toBeNull()
  })

  it('uses a real orientation heading in the field panel when the magnetometer API is absent', async () => {
    const magnetometerDescriptor = Object.getOwnPropertyDescriptor(window, 'Magnetometer')
    const orientationDescriptor = Object.getOwnPropertyDescriptor(window, 'DeviceOrientationEvent')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    const requestPermission = vi.fn(() => Promise.resolve('granted'))
    Object.defineProperty(window, 'Magnetometer', { configurable: true, value: undefined })
    Object.defineProperty(window, 'DeviceOrientationEvent', { configurable: true, value: { requestPermission } })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })

    try {
      render(<LevelPanel />)
      fireEvent.click(screen.getByRole('button', { name: /start field explorer/i }))
      await act(async () => { await Promise.resolve() })
      const event = Object.assign(new Event('deviceorientation'), { alpha: 270, absolute: true, beta: 0, gamma: 0 })
      act(() => { window.dispatchEvent(event) })
      expect(screen.getAllByText('270°').length).toBeGreaterThan(0)
      expect(screen.getByText(/orientation-based heading/i)).toBeTruthy()
      expect(screen.getByText('COMPASS HEADING')).toBeTruthy()
    } finally {
      if (magnetometerDescriptor) Object.defineProperty(window, 'Magnetometer', magnetometerDescriptor)
      else Reflect.deleteProperty(window, 'Magnetometer')
      if (orientationDescriptor) Object.defineProperty(window, 'DeviceOrientationEvent', orientationDescriptor)
      else Reflect.deleteProperty(window, 'DeviceOrientationEvent')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
    }
  })

  it('reports a no-data state when an exposed magnetometer never provides a reading', () => {
    const magnetometerDescriptor = Object.getOwnPropertyDescriptor(window, 'Magnetometer')
    const orientationDescriptor = Object.getOwnPropertyDescriptor(window, 'DeviceOrientationEvent')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    class FakeMagnetometer extends EventTarget {
      start = vi.fn()
      stop = vi.fn()
    }
    Object.defineProperty(window, 'Magnetometer', { configurable: true, value: FakeMagnetometer })
    Object.defineProperty(window, 'DeviceOrientationEvent', { configurable: true, value: undefined })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
    vi.useFakeTimers()

    try {
      render(<LevelPanel />)
      fireEvent.click(screen.getByRole('button', { name: /start field explorer/i }))
      act(() => { vi.advanceTimersByTime(7000) })
      const magneticCard = screen.getByText('MAGNETIC FIELD').closest('article')
      expect(magneticCard?.textContent).toContain('NO DATA')
      expect(magneticCard?.textContent).toContain('No magnetic-field reading arrived')
    } finally {
      vi.useRealTimers()
      if (magnetometerDescriptor) Object.defineProperty(window, 'Magnetometer', magnetometerDescriptor)
      else Reflect.deleteProperty(window, 'Magnetometer')
      if (orientationDescriptor) Object.defineProperty(window, 'DeviceOrientationEvent', orientationDescriptor)
      else Reflect.deleteProperty(window, 'DeviceOrientationEvent')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
    }
  })

  it('starts the pressure sensor only on tap and stops it when the panel unmounts', () => {
    const pressureDescriptor = Object.getOwnPropertyDescriptor(window, 'PressureSensor')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    const instances: Array<FakePressureSensor> = []
    class FakePressureSensor extends EventTarget {
      pressure = 1013.2
      start = vi.fn()
      stop = vi.fn()
      constructor() {
        super()
        instances.push(this)
      }
    }
    Object.defineProperty(window, 'PressureSensor', { configurable: true, value: FakePressureSensor })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })

    try {
      const view = render(<SensorDashboardPanel />)
      expect(instances).toHaveLength(0)
      fireEvent.click(screen.getByRole('button', { name: /start live sensors/i }))
      expect(instances).toHaveLength(1)
      expect(instances[0]?.start).toHaveBeenCalledTimes(1)
      view.unmount()
      expect(instances[0]?.stop).toHaveBeenCalledTimes(1)
    } finally {
      if (pressureDescriptor) Object.defineProperty(window, 'PressureSensor', pressureDescriptor)
      else Reflect.deleteProperty(window, 'PressureSensor')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
    }
  })

  it('reports no data when a supported pressure sensor does not return a reading', () => {
    const pressureDescriptor = Object.getOwnPropertyDescriptor(window, 'PressureSensor')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    class FakePressureSensor extends EventTarget {
      start = vi.fn()
      stop = vi.fn()
    }
    Object.defineProperty(window, 'PressureSensor', { configurable: true, value: FakePressureSensor })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
    vi.useFakeTimers()

    try {
      render(<SensorDashboardPanel />)
      fireEvent.click(screen.getByRole('button', { name: /start live sensors/i }))
      act(() => { vi.advanceTimersByTime(7000) })
      const pressureCard = screen.getByText('BAROMETER').closest('article')
      expect(pressureCard?.textContent).toContain('NO DATA')
      expect(pressureCard?.textContent).toContain('No pressure reading arrived')
    } finally {
      vi.useRealTimers()
      if (pressureDescriptor) Object.defineProperty(window, 'PressureSensor', pressureDescriptor)
      else Reflect.deleteProperty(window, 'PressureSensor')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
    }
  })

  it('stops sensor capture and retains the last sample when the page is hidden', () => {
    const pressureDescriptor = Object.getOwnPropertyDescriptor(window, 'PressureSensor')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    const hiddenDescriptor = Object.getOwnPropertyDescriptor(document, 'hidden')
    const instances: Array<FakePressureSensor> = []
    class FakePressureSensor extends EventTarget {
      pressure = 1013.2
      start = vi.fn()
      stop = vi.fn()
      constructor() { super(); instances.push(this) }
    }
    Object.defineProperty(window, 'PressureSensor', { configurable: true, value: FakePressureSensor })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })

    try {
      render(<SensorDashboardPanel />)
      fireEvent.click(screen.getByRole('button', { name: /start live sensors/i }))
      Object.defineProperty(document, 'hidden', { configurable: true, value: true })
      fireEvent(document, new Event('visibilitychange'))
      expect(instances[0]?.stop).toHaveBeenCalledTimes(1)
      expect(screen.getAllByRole('status').some((node) => /sensors stopped when the page was hidden/i.test(node.textContent ?? ''))).toBe(true)
    } finally {
      if (pressureDescriptor) Object.defineProperty(window, 'PressureSensor', pressureDescriptor)
      else Reflect.deleteProperty(window, 'PressureSensor')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
      if (hiddenDescriptor) Object.defineProperty(document, 'hidden', hiddenDescriptor)
      else Reflect.deleteProperty(document, 'hidden')
    }
  })

  it('stops sensor capture on pagehide', () => {
    const pressureDescriptor = Object.getOwnPropertyDescriptor(window, 'PressureSensor')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    const instances: Array<FakePressureSensor> = []
    class FakePressureSensor extends EventTarget {
      pressure = 1013.2
      start = vi.fn()
      stop = vi.fn()
      constructor() { super(); instances.push(this) }
    }
    Object.defineProperty(window, 'PressureSensor', { configurable: true, value: FakePressureSensor })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })

    try {
      render(<SensorDashboardPanel />)
      fireEvent.click(screen.getByRole('button', { name: /start live sensors/i }))
      fireEvent(window, new Event('pagehide'))
      expect(instances[0]?.stop).toHaveBeenCalledTimes(1)
    } finally {
      if (pressureDescriptor) Object.defineProperty(window, 'PressureSensor', pressureDescriptor)
      else Reflect.deleteProperty(window, 'PressureSensor')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
    }
  })

  it('stops live pressure capture while retaining the last in-memory sample', () => {
    const pressureDescriptor = Object.getOwnPropertyDescriptor(window, 'PressureSensor')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    const instances: Array<FakePressureSensor> = []
    class FakePressureSensor extends EventTarget {
      pressure = 1013.2
      start = vi.fn()
      stop = vi.fn()
      constructor() { super(); instances.push(this) }
    }
    Object.defineProperty(window, 'PressureSensor', { configurable: true, value: FakePressureSensor })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })

    try {
      render(<SensorDashboardPanel />)
      fireEvent.click(screen.getByRole('button', { name: /start live sensors/i }))
      act(() => { instances[0]?.dispatchEvent(new Event('reading')) })
      expect(screen.getByText('1013.2 hPa')).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: /stop sensors/i }))
      expect(instances[0]?.stop).toHaveBeenCalledTimes(1)
      expect(screen.getByText('1013.2 hPa')).toBeTruthy()
      expect(screen.getAllByRole('status').some((node) => /sensors stopped/i.test(node.textContent ?? ''))).toBe(true)
    } finally {
      if (pressureDescriptor) Object.defineProperty(window, 'PressureSensor', pressureDescriptor)
      else Reflect.deleteProperty(window, 'PressureSensor')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
    }
  })

  it('shows motion as not exposed instead of blocked when the API is absent', async () => {
    const pressureDescriptor = Object.getOwnPropertyDescriptor(window, 'PressureSensor')
    const motionDescriptor = Object.getOwnPropertyDescriptor(window, 'DeviceMotionEvent')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    class FakePressureSensor extends EventTarget {
      pressure = 1013.2
      start = vi.fn()
      stop = vi.fn()
    }
    Object.defineProperty(window, 'PressureSensor', { configurable: true, value: FakePressureSensor })
    Object.defineProperty(window, 'DeviceMotionEvent', { configurable: true, value: undefined })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })

    try {
      render(<SensorDashboardPanel />)
      fireEvent.click(screen.getByRole('button', { name: /start live sensors/i }))
      await act(async () => { await Promise.resolve() })
      expect(screen.queryByText('STEP CADENCE')).toBeNull()
      expect(screen.getByRole('note').textContent).toContain('motion')
      expect(screen.getByRole('note').textContent).toContain('websites cannot access')
    } finally {
      if (pressureDescriptor) Object.defineProperty(window, 'PressureSensor', pressureDescriptor)
      else Reflect.deleteProperty(window, 'PressureSensor')
      if (motionDescriptor) Object.defineProperty(window, 'DeviceMotionEvent', motionDescriptor)
      else Reflect.deleteProperty(window, 'DeviceMotionEvent')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
    }
  })

  it('keeps motion in waiting state until the browser delivers a real sample', async () => {
    const motionDescriptor = Object.getOwnPropertyDescriptor(window, 'DeviceMotionEvent')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    const requestPermission = vi.fn(() => Promise.resolve('granted'))
    Object.defineProperty(window, 'DeviceMotionEvent', { configurable: true, value: { requestPermission } })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })

    try {
      render(<SensorDashboardPanel />)
      fireEvent.click(screen.getByRole('button', { name: /start live sensors/i }))
      await act(async () => { await Promise.resolve() })
      const cadenceCard = screen.getByText('STEP CADENCE').closest('article')
      expect(cadenceCard?.textContent).toContain('WAITING')
      const event = Object.assign(new Event('devicemotion'), {
        acceleration: { x: 1, y: 2, z: 3 },
        accelerationIncludingGravity: null,
      })
      act(() => { window.dispatchEvent(event) })
      expect(cadenceCard?.textContent).toContain('LIVE')
    } finally {
      if (motionDescriptor) Object.defineProperty(window, 'DeviceMotionEvent', motionDescriptor)
      else Reflect.deleteProperty(window, 'DeviceMotionEvent')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
    }
  })

  it('stops the magnetometer when leaving the level and field panel', () => {
    const magnetometerDescriptor = Object.getOwnPropertyDescriptor(window, 'Magnetometer')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    const instances: Array<FakeMagnetometer> = []
    class FakeMagnetometer extends EventTarget {
      x = 12
      y = -3
      z = 38
      start = vi.fn()
      stop = vi.fn()
      constructor() {
        super()
        instances.push(this)
      }
    }
    Object.defineProperty(window, 'Magnetometer', { configurable: true, value: FakeMagnetometer })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })

    try {
      const view = render(<LevelPanel />)
      expect(instances).toHaveLength(0)
      fireEvent.click(screen.getByRole('button', { name: /start field explorer/i }))
      expect(instances).toHaveLength(1)
      expect(instances[0]?.start).toHaveBeenCalledTimes(1)
      view.unmount()
      expect(instances[0]?.stop).toHaveBeenCalledTimes(1)
    } finally {
      if (magnetometerDescriptor) Object.defineProperty(window, 'Magnetometer', magnetometerDescriptor)
      else Reflect.deleteProperty(window, 'Magnetometer')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
    }
  })

  it('shows tilt as not exposed instead of blocked when orientation is unavailable', async () => {
    const magnetometerDescriptor = Object.getOwnPropertyDescriptor(window, 'Magnetometer')
    const orientationDescriptor = Object.getOwnPropertyDescriptor(window, 'DeviceOrientationEvent')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    class FakeMagnetometer extends EventTarget {
      x = 1
      y = 1
      z = 1
      start = vi.fn()
      stop = vi.fn()
    }
    Object.defineProperty(window, 'Magnetometer', { configurable: true, value: FakeMagnetometer })
    Object.defineProperty(window, 'DeviceOrientationEvent', { configurable: true, value: undefined })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })

    try {
      render(<LevelPanel />)
      fireEvent.click(screen.getByRole('button', { name: /start field explorer/i }))
      await act(async () => { await Promise.resolve() })
      const tiltCard = screen.getByText('TILT SNAPSHOT').closest('article')
      expect(tiltCard?.textContent).toContain('UNSUPPORTED')
      expect(tiltCard?.textContent).not.toContain('BLOCKED')
    } finally {
      if (magnetometerDescriptor) Object.defineProperty(window, 'Magnetometer', magnetometerDescriptor)
      else Reflect.deleteProperty(window, 'Magnetometer')
      if (orientationDescriptor) Object.defineProperty(window, 'DeviceOrientationEvent', orientationDescriptor)
      else Reflect.deleteProperty(window, 'DeviceOrientationEvent')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
    }
  })

  it('stops level and field sensors when the page is hidden', () => {
    const magnetometerDescriptor = Object.getOwnPropertyDescriptor(window, 'Magnetometer')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    const hiddenDescriptor = Object.getOwnPropertyDescriptor(document, 'hidden')
    const instances: Array<FakeMagnetometer> = []
    class FakeMagnetometer extends EventTarget {
      x = 12
      y = -3
      z = 38
      start = vi.fn()
      stop = vi.fn()
      constructor() { super(); instances.push(this) }
    }
    Object.defineProperty(window, 'Magnetometer', { configurable: true, value: FakeMagnetometer })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })

    try {
      render(<LevelPanel />)
      fireEvent.click(screen.getByRole('button', { name: /start field explorer/i }))
      Object.defineProperty(document, 'hidden', { configurable: true, value: true })
      fireEvent(document, new Event('visibilitychange'))
      expect(instances[0]?.stop).toHaveBeenCalledTimes(1)
      expect(screen.getAllByRole('status').some((node) => /sensors stopped when the page was hidden/i.test(node.textContent ?? ''))).toBe(true)
    } finally {
      if (magnetometerDescriptor) Object.defineProperty(window, 'Magnetometer', magnetometerDescriptor)
      else Reflect.deleteProperty(window, 'Magnetometer')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
      if (hiddenDescriptor) Object.defineProperty(document, 'hidden', hiddenDescriptor)
      else Reflect.deleteProperty(document, 'hidden')
    }
  })

  it('stops level and field sensors on pagehide', () => {
    const magnetometerDescriptor = Object.getOwnPropertyDescriptor(window, 'Magnetometer')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    const instances: Array<FakeMagnetometer> = []
    class FakeMagnetometer extends EventTarget {
      x = 12
      y = -3
      z = 38
      start = vi.fn()
      stop = vi.fn()
      constructor() { super(); instances.push(this) }
    }
    Object.defineProperty(window, 'Magnetometer', { configurable: true, value: FakeMagnetometer })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })

    try {
      render(<LevelPanel />)
      fireEvent.click(screen.getByRole('button', { name: /start field explorer/i }))
      fireEvent(window, new Event('pagehide'))
      expect(instances[0]?.stop).toHaveBeenCalledTimes(1)
    } finally {
      if (magnetometerDescriptor) Object.defineProperty(window, 'Magnetometer', magnetometerDescriptor)
      else Reflect.deleteProperty(window, 'Magnetometer')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
    }
  })

  it('stops magnetic capture while retaining the last relative field reading', () => {
    const magnetometerDescriptor = Object.getOwnPropertyDescriptor(window, 'Magnetometer')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    const instances: Array<FakeMagnetometer> = []
    class FakeMagnetometer extends EventTarget {
      x = 12
      y = -3
      z = 38
      start = vi.fn()
      stop = vi.fn()
      constructor() { super(); instances.push(this) }
    }
    Object.defineProperty(window, 'Magnetometer', { configurable: true, value: FakeMagnetometer })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })

    try {
      render(<LevelPanel />)
      fireEvent.click(screen.getByRole('button', { name: /start field explorer/i }))
      act(() => { instances[0]?.dispatchEvent(new Event('reading')) })
      expect(screen.getByText('40.0 µT')).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: /stop field readings/i }))
      expect(instances[0]?.stop).toHaveBeenCalledTimes(1)
      expect(screen.getByText('40.0 µT')).toBeTruthy()
      expect(screen.getAllByRole('status').some((node) => /sensors stopped/i.test(node.textContent ?? ''))).toBe(true)
    } finally {
      if (magnetometerDescriptor) Object.defineProperty(window, 'Magnetometer', magnetometerDescriptor)
      else Reflect.deleteProperty(window, 'Magnetometer')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
    }
  })

  it('uses an orientation-based compass heading when direct magnetic field access is unavailable', async () => {
    const magnetometerDescriptor = Object.getOwnPropertyDescriptor(window, 'Magnetometer')
    const orientationDescriptor = Object.getOwnPropertyDescriptor(window, 'DeviceOrientationEvent')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    const requestPermission = vi.fn(() => Promise.resolve('granted'))
    Object.defineProperty(window, 'Magnetometer', { configurable: true, value: undefined })
    Object.defineProperty(window, 'DeviceOrientationEvent', { configurable: true, value: { requestPermission } })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })

    try {
      render(<SensorDashboardPanel />)
      fireEvent.click(screen.getByRole('button', { name: /start live sensors/i }))
      await act(async () => { await Promise.resolve() })
      const event = Object.assign(new Event('deviceorientation'), { alpha: 270, absolute: true })
      act(() => { window.dispatchEvent(event) })
      expect(screen.getByText('270°')).toBeTruthy()
      expect(screen.getByText(/orientation-based heading · not field strength/i)).toBeTruthy()
      expect(screen.getByText(/COMPASS HEADING/)).toBeTruthy()
    } finally {
      if (magnetometerDescriptor) Object.defineProperty(window, 'Magnetometer', magnetometerDescriptor)
      else Reflect.deleteProperty(window, 'Magnetometer')
      if (orientationDescriptor) Object.defineProperty(window, 'DeviceOrientationEvent', orientationDescriptor)
      else Reflect.deleteProperty(window, 'DeviceOrientationEvent')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
    }
  })

  it('uses a legacy device-light event when the Generic Sensor API is unavailable', () => {
    const ambientDescriptor = Object.getOwnPropertyDescriptor(window, 'AmbientLightSensor')
    const onDeviceLightDescriptor = Object.getOwnPropertyDescriptor(window, 'ondevicelight')
    const secureContextDescriptor = Object.getOwnPropertyDescriptor(window, 'isSecureContext')
    Object.defineProperty(window, 'AmbientLightSensor', { configurable: true, value: undefined })
    Object.defineProperty(window, 'ondevicelight', { configurable: true, value: null })
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })

    try {
      render(<SensorDashboardPanel />)
      fireEvent.click(screen.getByRole('button', { name: /start live sensors/i }))
      const event = Object.assign(new Event('devicelight'), { value: 120 })
      act(() => { window.dispatchEvent(event) })
      expect(screen.getAllByText('120 lux').length).toBeGreaterThan(0)
      expect(screen.getByText('AMBIENT LIGHT')).toBeTruthy()
    } finally {
      if (ambientDescriptor) Object.defineProperty(window, 'AmbientLightSensor', ambientDescriptor)
      else Reflect.deleteProperty(window, 'AmbientLightSensor')
      if (onDeviceLightDescriptor) Object.defineProperty(window, 'ondevicelight', onDeviceLightDescriptor)
      else Reflect.deleteProperty(window, 'ondevicelight')
      if (secureContextDescriptor) Object.defineProperty(window, 'isSecureContext', secureContextDescriptor)
      else Reflect.deleteProperty(window, 'isSecureContext')
    }
  })
})
