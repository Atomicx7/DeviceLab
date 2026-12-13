export interface NativeSensor extends EventTarget {
  start(): void
  stop(): void
  x?: number | null
  y?: number | null
  z?: number | null
  pressure?: number | null
  illuminance?: number | null
}

export type NativeSensorConstructor = new (options?: { frequency?: number }) => NativeSensor

export function getNativeSensorConstructor(name: string): NativeSensorConstructor | null {
  const candidate = (window as unknown as Record<string, unknown>)[name]
  return typeof candidate === 'function' ? candidate as NativeSensorConstructor : null
}

export function hasMotionEvent(name: 'DeviceMotionEvent' | 'DeviceOrientationEvent'): boolean {
  const candidate = (window as unknown as Record<string, unknown>)[name]
  const eventName = name === 'DeviceMotionEvent' ? 'ondevicemotion' : 'ondeviceorientation'
  return typeof candidate !== 'undefined' || eventName in window
}

export function hasAmbientLightEvent(): boolean {
  const constructor = (window as unknown as Record<string, unknown>).DeviceLightEvent
  return 'ondevicelight' in window || typeof constructor === 'function'
}

export function ambientLightValueFromEvent(event: Event): number | null {
  const reading = event as Event & { value?: unknown; illuminance?: unknown }
  const value = typeof reading.value === 'number' ? reading.value : reading.illuminance
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
}

export function compassHeadingFromEvent(event: Event): number | null {
  const orientation = event as DeviceOrientationEvent & { webkitCompassHeading?: number }
  const heading = typeof orientation.webkitCompassHeading === 'number' && Number.isFinite(orientation.webkitCompassHeading)
    ? orientation.webkitCompassHeading
    : orientation.absolute && typeof orientation.alpha === 'number' && Number.isFinite(orientation.alpha)
      ? orientation.alpha
      : null
  return heading === null ? null : ((heading % 360) + 360) % 360
}

/** Invoke this directly from the user's click handler to preserve browser user activation. */
export function requestEventPermission(name: 'DeviceMotionEvent' | 'DeviceOrientationEvent', absolute = false): Promise<boolean> {
  const candidate = (window as unknown as Record<string, unknown>)[name] as { requestPermission?: (absolute?: boolean) => Promise<string> | string } | undefined
  if (!candidate) return Promise.resolve(hasMotionEvent(name))
  if (typeof candidate.requestPermission !== 'function') return Promise.resolve(true)
  try {
    const permission = absolute ? candidate.requestPermission(true) : candidate.requestPermission()
    return Promise.resolve(permission).then((result) => result === 'granted').catch(() => false)
  } catch {
    return Promise.resolve(false)
  }
}

export function sensorErrorMessage(event: Event): string {
  const error = (event as Event & { error?: DOMException }).error
  if (error?.name === 'NotAllowedError' || error?.name === 'SecurityError') return 'Permission or browser policy blocked this sensor.'
  if (error?.name === 'NotReadableError') return 'The sensor could not be read right now.'
  return error?.message || 'The sensor stopped unexpectedly.'
}
