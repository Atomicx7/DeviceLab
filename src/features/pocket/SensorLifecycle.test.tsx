// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { LevelPanel } from './LevelPanel'
import { SensorDashboardPanel } from './SensorDashboardPanel'

describe('Pocket Lab sensor lifecycle', () => {
  afterEach(() => cleanup())

  it('presents magnetic exploration as a playful field-change cue, not a detector', () => {
    render(<LevelPanel />)
    expect(screen.getByRole('heading', { name: /tilt \+ field explorer/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /start field explorer/i })).toBeTruthy()
    expect(screen.getByRole('img', { name: /field explorer waiting/i })).toBeTruthy()
    expect(screen.getByText(/this reading shows field changes\. it does not detect or locate metal/i)).toBeTruthy()
    expect(screen.queryByText(/bubble level/i)).toBeNull()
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
      const cadenceCard = screen.getByText('STEP CADENCE').closest('article')
      expect(cadenceCard?.textContent).toContain('UNSUPPORTED')
      expect(cadenceCard?.textContent).not.toContain('BLOCKED')
      expect(screen.getByText('Steps observed this session').parentElement?.textContent).toContain('—')
    } finally {
      if (pressureDescriptor) Object.defineProperty(window, 'PressureSensor', pressureDescriptor)
      else Reflect.deleteProperty(window, 'PressureSensor')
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
})
