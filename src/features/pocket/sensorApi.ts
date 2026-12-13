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
