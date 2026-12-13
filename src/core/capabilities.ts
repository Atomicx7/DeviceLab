import type { CapabilityResult, DeviceSnapshot } from './types'

function browserName(userAgent: string): string {
  if (/Edg\//.test(userAgent)) return 'Microsoft Edge'
  if (/OPR\//.test(userAgent)) return 'Opera'
  if (/Firefox\//.test(userAgent)) return 'Firefox'
  if (/CriOS\//.test(userAgent)) return 'Chrome for iOS'
  if (/FxiOS\//.test(userAgent)) return 'Firefox for iOS'
  if (/Chrome\//.test(userAgent)) return 'Chrome'
  if (/Safari\//.test(userAgent)) return 'Safari'
  return 'Browser not identified'
}

function platformName(userAgent: string, platform: string): string {
  if (/Android/i.test(userAgent)) return 'Android'
  if (/iPhone|iPad|iPod/i.test(userAgent)) return 'iOS'
  if (/Windows/i.test(userAgent) || /Win/i.test(platform)) return 'Windows'
  if (/Mac/i.test(userAgent) || /Mac/i.test(platform)) return 'macOS'
  if (/Linux/i.test(userAgent) || /Linux/i.test(platform)) return 'Linux'
  return platform || 'Not reported'
}

export function detectDevice(): DeviceSnapshot {
  const userAgent = navigator.userAgent || 'Not reported'
  const screenWidth = window.screen?.width ?? 0
  const screenHeight = window.screen?.height ?? 0
  const colorGamut = window.matchMedia?.('(color-gamut: p3)').matches
    ? 'P3 reported'
    : window.matchMedia?.('(color-gamut: srgb)').matches
      ? 'sRGB reported'
      : 'Not reported'

  return {
    browser: browserName(userAgent),
    platform: platformName(userAgent, navigator.platform || ''),
    userAgent,
    language: navigator.language || 'Not reported',
    screenWidth,
    screenHeight,
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    pixelRatio: window.devicePixelRatio || 1,
    colorDepth: window.screen?.colorDepth ?? 0,
    orientation: window.screen?.orientation?.type || (window.innerWidth > window.innerHeight ? 'landscape' : 'portrait'),
    maxTouchPoints: navigator.maxTouchPoints || 0,
    hasPointerEvents: 'PointerEvent' in window,
    hasFullscreen: Boolean(document.documentElement.requestFullscreen),
    hasWakeLock: 'wakeLock' in navigator,
    isSecureContext: Boolean(window.isSecureContext),
    colorGamut,
  }
}

export function getCapabilities(snapshot = detectDevice()): CapabilityResult[] {
  return [
    { label: 'Pointer Events', value: snapshot.hasPointerEvents ? 'Available' : 'Unavailable', available: snapshot.hasPointerEvents },
    { label: 'Touch input', value: snapshot.maxTouchPoints > 0 ? `${snapshot.maxTouchPoints} reported` : 'Not reported', available: snapshot.maxTouchPoints > 0 },
    { label: 'Fullscreen', value: snapshot.hasFullscreen ? 'Available' : 'Inline mode', available: snapshot.hasFullscreen },
    { label: 'Screen Wake Lock', value: snapshot.hasWakeLock ? 'Available' : 'Not available', available: snapshot.hasWakeLock },
    { label: 'Secure context', value: snapshot.isSecureContext ? 'Yes' : 'No', available: snapshot.isSecureContext },
  ]
}
